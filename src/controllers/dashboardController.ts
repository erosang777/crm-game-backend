import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import pool from "../config/database";
import { RowDataPacket } from "mysql2/promise";

/**
 * Get agent dashboard statistics
 * GET /api/agent/dashboard/stats
 */
export const getAgentDashboardStats = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.user!.userId;
    const today = new Date().toISOString().split("T")[0];
    const firstDayOfMonth = new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      1
    )
      .toISOString()
      .split("T")[0];

    // Today's stats
    const [todayStats] = await pool.execute<RowDataPacket[]>(
      `SELECT 
        COUNT(DISTINCT member_id) as unique_id_today,
        COALESCE(SUM(amount), 0) as value_today
      FROM reports 
      WHERE agent_id = ? AND reported_date = ?`,
      [agentId, today]
    );

    // Monthly stats
    const [monthlyStats] = await pool.execute<RowDataPacket[]>(
      `SELECT 
        COUNT(DISTINCT CASE WHEN status = 'valid' THEN member_id END) as unique_id_valid,
        COALESCE(SUM(CASE WHEN status = 'valid' THEN amount ELSE 0 END), 0) as value_valid,
        COUNT(CASE WHEN status = 'error' THEN 1 END) as id_error,
        COALESCE(SUM(CASE WHEN status = 'error' THEN amount ELSE 0 END), 0) as value_error
      FROM reports 
      WHERE agent_id = ? AND transaction_date >= ?`,
      [agentId, firstDayOfMonth]
    );

    // Follow-up stats today
    const [followUpStats] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) as follow_up_today
      FROM follow_ups 
      WHERE agent_id = ? AND DATE(created_at) = ?`,
      [agentId, today]
    );

    // Active database members (assigned to this agent through follow-ups)
    const [dbStats] = await pool.execute<RowDataPacket[]>(
      `SELECT 
        COUNT(DISTINCT f.member_id) as active_database,
        COUNT(DISTINCT m.id) as total_database
      FROM follow_ups f
      LEFT JOIN members m ON f.member_id = m.id
      WHERE f.agent_id = ?`,
      [agentId]
    );

    // Target (hardcoded for now, can be moved to database later)
    const targetUniqueId = 50;
    const targetValue = 25000000;

    const stats = {
      today: {
        unique_id: todayStats[0].unique_id_today || 0,
        value_valid: todayStats[0].value_today || 0,
        whatsapp: 0, // Placeholder - needs whatsapp integration
        follow_up: followUpStats[0].follow_up_today || 0,
      },
      monthly: {
        unique_id_valid: monthlyStats[0].unique_id_valid || 0,
        total_value_valid: monthlyStats[0].value_valid || 0,
        id_error: monthlyStats[0].id_error || 0,
        value_error: monthlyStats[0].value_error || 0,
        active_rate:
          dbStats[0].total_database > 0
            ? (
                (dbStats[0].active_database / dbStats[0].total_database) *
                100
              ).toFixed(1)
            : "0.0",
        active_count: dbStats[0].active_database || 0,
        total_database: dbStats[0].total_database || 0,
      },
      target: {
        unique_id: {
          current: monthlyStats[0].unique_id_valid || 0,
          target: targetUniqueId,
          percentage:
            targetUniqueId > 0
              ? Math.min(
                  ((monthlyStats[0].unique_id_valid || 0) / targetUniqueId) *
                    100,
                  100
                ).toFixed(1)
              : "0.0",
        },
        value: {
          current: monthlyStats[0].value_valid || 0,
          target: targetValue,
          percentage:
            targetValue > 0
              ? Math.min(
                  ((monthlyStats[0].value_valid || 0) / targetValue) * 100,
                  100
                ).toFixed(1)
              : "0.0",
        },
      },
    };

    res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Get agent dashboard stats error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get admin/supervisor dashboard statistics
 * GET /api/admin/dashboard/stats
 */
export const getAdminDashboardStats = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    // System stats
    const [systemStats] = await pool.execute<RowDataPacket[]>(
      `SELECT 
        (SELECT COUNT(*) FROM members) as total_members,
        (SELECT COUNT(*) FROM users WHERE role = 'agent') as total_agents,
        (SELECT COUNT(*) FROM users WHERE role = 'supervisor') as total_supervisors,
        (SELECT COUNT(*) FROM members) as total_database`
    );

    // KPI stats
    const [kpiStats] = await pool.execute<RowDataPacket[]>(
      `SELECT 
        COUNT(DISTINCT member_id) as unique_id,
        COALESCE(SUM(amount), 0) as total_value
      FROM reports 
      WHERE status = 'valid'`
    );

    // Member distribution
    const [memberDist] = await pool.execute<RowDataPacket[]>(
      `SELECT 
        status,
        COUNT(*) as count
      FROM members
      GROUP BY status`
    );

    const memberDistribution = {
      active: 0,
      churn_risk: 0,
      inactive: 0,
      new: 0,
    };

    memberDist.forEach((row) => {
      const status = row.status as "active" | "churn_risk" | "inactive" | "new";
      memberDistribution[status] = row.count;
    });

    // Database usage
    const totalMembers = systemStats[0].total_members || 0;
    const activeMemberCount =
      memberDistribution.active + memberDistribution.churn_risk;
    const inactiveMemberCount =
      memberDistribution.inactive + memberDistribution.new;
    const quota = 1000; // Can be configured
    const remaining = quota - totalMembers;

    // Calculate churn and retention
    const churnRisk =
      memberDistribution.churn_risk + memberDistribution.inactive;
    const churnRate =
      totalMembers > 0 ? ((churnRisk / totalMembers) * 100).toFixed(1) : "0.0";
    const retention =
      totalMembers > 0 ? (100 - parseFloat(churnRate)).toFixed(1) : "100.0";

    // Alerts (basic rules)
    const alerts: string[] = [];
    if (remaining < quota * 0.1) {
      alerts.push(
        `⚠️ Database hampir penuh (${((totalMembers / quota) * 100).toFixed(
          1
        )}%)`
      );
    }
    if (memberDistribution.churn_risk > 0) {
      alerts.push(`⚠️ ${memberDistribution.churn_risk} member berisiko churn`);
    }

    const stats = {
      system: {
        total_members: systemStats[0].total_members || 0,
        total_agents: systemStats[0].total_agents || 0,
        total_supervisors: systemStats[0].total_supervisors || 0,
        total_database: systemStats[0].total_database || 0,
      },
      kpi: {
        unique_id: kpiStats[0].unique_id || 0,
        total_value: kpiStats[0].total_value || 0,
        churn_rate: parseFloat(churnRate),
        retention: parseFloat(retention),
      },
      alerts,
      member_distribution: memberDistribution,
      database_usage: {
        total: totalMembers,
        active: activeMemberCount,
        inactive: inactiveMemberCount,
        quota,
        remaining: Math.max(remaining, 0),
      },
    };

    res.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error("Get admin dashboard stats error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get all reports for admin/supervisor
 * GET /api/admin/reports
 */
export const getAdminReports = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const [reports] = await pool.execute<RowDataPacket[]>(
      `SELECT 
        r.id,
        r.agent_id,
        u.name as agent_name,
        u.email as agent_email,
        r.member_id,
        r.transaction_date,
        r.amount,
        r.status,
        r.error_reason,
        r.reported_date,
        r.created_at
      FROM reports r
      LEFT JOIN users u ON r.agent_id = u.id
      ORDER BY r.created_at DESC
      LIMIT 100`
    );

    res.json({
      success: true,
      reports,
    });
  } catch (error) {
    console.error("Get admin reports error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get all agents with their performance
 * GET /api/admin/agents
 */
export const getAdminAgents = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const [agents] = await pool.execute<RowDataPacket[]>(
      `SELECT 
        u.id,
        u.name,
        u.email,
        u.role,
        COUNT(DISTINCT CASE WHEN r.status = 'valid' THEN r.member_id END) as unique_ids_valid,
        COALESCE(SUM(CASE WHEN r.status = 'valid' THEN r.amount ELSE 0 END), 0) as total_value_valid,
        COUNT(r.id) as total_reports,
        COUNT(CASE WHEN r.status = 'valid' THEN 1 END) as valid_reports,
        COUNT(CASE WHEN r.status = 'error' THEN 1 END) as error_reports
      FROM users u
      LEFT JOIN reports r ON u.id = r.agent_id
      WHERE u.role = 'agent'
      GROUP BY u.id, u.name, u.email, u.role
      ORDER BY u.name`
    );

    const agentsWithTargets = agents.map((agent) => ({
      id: agent.id,
      name: agent.name,
      email: agent.email,
      role: agent.role,
      unique_ids_valid: agent.unique_ids_valid || 0,
      total_value_valid: agent.total_value_valid || 0,
      total_reports: agent.total_reports || 0,
      valid_reports: agent.valid_reports || 0,
      error_reports: agent.error_reports || 0,
      accuracy_rate:
        agent.total_reports > 0
          ? ((agent.valid_reports / agent.total_reports) * 100).toFixed(2) + "%"
          : "0%",
      target_unique_id: 50, // Hardcoded for now
      target_value: 25000000, // Hardcoded for now
    }));

    res.json({
      success: true,
      agents: agentsWithTargets,
    });
  } catch (error) {
    console.error("Get admin agents error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
