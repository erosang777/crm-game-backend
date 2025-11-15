import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import pool from "../config/database";
import { RowDataPacket, ResultSetHeader } from "mysql2";

/**
 * Get all users with role filtering
 * GET /api/admin/users
 */
export const getAllUsers = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const role = req.query.role as string | undefined;

    let query = `SELECT id, name, email, role, created_at FROM users`;
    const params: any[] = [];

    if (role) {
      query += ` WHERE role = ?`;
      params.push(role);
    }

    query += ` ORDER BY created_at DESC`;

    const [users] = await pool.execute<RowDataPacket[]>(query, params);

    res.json({
      success: true,
      users,
    });
  } catch (error) {
    console.error("Get all users error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get all members with filtering
 * GET /api/admin/members
 */
export const getAllMembers = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const status = req.query.status as string | undefined;
    const badge = req.query.badge as string | undefined;
    const search = req.query.search as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
    const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;

    let query = `SELECT * FROM members WHERE 1=1`;
    const params: any[] = [];

    if (status) {
      query += ` AND status = ?`;
      params.push(status);
    }

    if (badge) {
      query += ` AND badge = ?`;
      params.push(badge);
    }

    if (search) {
      query += ` AND (id LIKE ? OR phone LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    // Get total count
    const countQuery = query.replace("SELECT *", "SELECT COUNT(*) as total");
    const [countResult] = await pool.execute<RowDataPacket[]>(
      countQuery,
      params
    );
    const total = countResult[0].total;

    // Get paginated results
    query += ` ORDER BY last_deposit_date DESC LIMIT ${limit} OFFSET ${offset}`;
    const [members] = await pool.execute<RowDataPacket[]>(query, params);

    res.json({
      success: true,
      members,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + members.length < total,
      },
    });
  } catch (error) {
    console.error("Get all members error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get database analysis (follow-up quality)
 * GET /api/admin/database-analysis
 */
export const getDatabaseAnalysis = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.query.agent_id
      ? parseInt(req.query.agent_id as string)
      : undefined;
    const period = req.query.period as string | undefined; // 'today', 'week', 'month'

    let dateFilter = "";
    let dateFilterNoAlias = "";
    if (period === "today") {
      dateFilter = `AND DATE(f.created_at) = CURDATE()`;
      dateFilterNoAlias = `AND DATE(created_at) = CURDATE()`;
    } else if (period === "week") {
      dateFilter = `AND f.created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`;
      dateFilterNoAlias = `AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`;
    } else if (period === "month") {
      dateFilter = `AND f.created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`;
      dateFilterNoAlias = `AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`;
    }

    const agentFilter = agentId ? `AND f.agent_id = ${agentId}` : "";
    const agentFilterNoAlias = agentId ? `AND agent_id = ${agentId}` : "";

    // Get statistics
    const [stats] = await pool.execute<RowDataPacket[]>(`
      SELECT 
        COUNT(*) as total_generated,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_count,
        SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_count,
        SUM(CASE WHEN responded = 1 THEN 1 ELSE 0 END) as responded_count,
        SUM(CASE WHEN has_complaint = 1 THEN 1 ELSE 0 END) as complaint_count
      FROM follow_ups f
      WHERE 1=1 ${dateFilter} ${agentFilter}
    `);

    // Get top complaints
    const [complaints] = await pool.execute<RowDataPacket[]>(`
      SELECT 
        complaint_text,
        COUNT(*) as count
      FROM follow_ups
      WHERE has_complaint = 1 
        AND complaint_text IS NOT NULL 
        AND complaint_text != ''
        ${dateFilterNoAlias} ${agentFilterNoAlias}
      GROUP BY complaint_text
      ORDER BY count DESC
      LIMIT 10
    `);

    // Get detailed follow-up records
    const [records] = await pool.execute<RowDataPacket[]>(`
      SELECT 
        f.id,
        f.member_id,
        m.phone,
        f.is_active,
        f.responded,
        f.has_complaint,
        f.complaint_text,
        f.created_at,
        u.name as agent_name,
        u.id as agent_id
      FROM follow_ups f
      JOIN members m ON f.member_id = m.id
      JOIN users u ON f.agent_id = u.id
      WHERE 1=1 ${dateFilter} ${agentFilter}
      ORDER BY f.created_at DESC
      LIMIT 100
    `);

    res.json({
      success: true,
      statistics: stats[0],
      complaints,
      records,
    });
  } catch (error) {
    console.error("Get database analysis error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get agent reports with filtering
 * GET /api/admin/agent-reports
 */
export const getAgentReportsDetailed = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.query.agent_id
      ? parseInt(req.query.agent_id as string)
      : undefined;
    const startDate = req.query.start_date as string | undefined;
    const endDate = req.query.end_date as string | undefined;

    let dateFilter = "";
    const params: any[] = [];

    if (startDate && endDate) {
      dateFilter = `AND r.transaction_date BETWEEN ? AND ?`;
      params.push(startDate, endDate);
    }

    const agentFilter = agentId ? `AND r.agent_id = ${agentId}` : "";

    // Get agent summary
    const [agentSummary] = await pool.execute<RowDataPacket[]>(
      `
      SELECT 
        u.id,
        u.name,
        u.email,
        COUNT(DISTINCT f.member_id) as total_database,
        SUM(CASE WHEN f.is_active = 1 THEN 1 ELSE 0 END) as active_count,
        SUM(CASE WHEN f.is_active = 0 THEN 1 ELSE 0 END) as inactive_count,
        SUM(CASE WHEN f.responded = 1 THEN 1 ELSE 0 END) as responded_count,
        COUNT(DISTINCT CASE WHEN r.status = 'valid' THEN r.member_id END) as unique_id_valid,
        COALESCE(SUM(CASE WHEN r.status = 'valid' THEN r.amount ELSE 0 END), 0) as total_value_valid
      FROM users u
      LEFT JOIN follow_ups f ON u.id = f.agent_id
      LEFT JOIN reports r ON u.id = r.agent_id ${dateFilter.replace(
        "r.transaction_date",
        "r.transaction_date"
      )}
      WHERE u.role = 'agent' ${agentFilter}
      GROUP BY u.id, u.name, u.email
    `,
      params
    );

    // Get daily breakdown for selected agent
    if (agentId) {
      const [dailyBreakdown] = await pool.execute<RowDataPacket[]>(
        `
        SELECT 
          DATE(f.created_at) as date,
          COUNT(DISTINCT f.member_id) as \`generated\`,
          SUM(CASE WHEN f.is_active = 1 THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN f.responded = 1 THEN 1 ELSE 0 END) as responded,
          COUNT(DISTINCT CASE WHEN r.status = 'valid' THEN r.member_id END) as id_valid,
          COALESCE(SUM(CASE WHEN r.status = 'valid' THEN r.amount ELSE 0 END), 0) as value
        FROM follow_ups f
        LEFT JOIN reports r ON f.member_id = r.member_id AND f.agent_id = r.agent_id
        WHERE f.agent_id = ?
        ${dateFilter ? `AND DATE(f.created_at) BETWEEN ? AND ?` : ""}
        GROUP BY DATE(f.created_at)
        ORDER BY date DESC
        LIMIT 30
      `,
        agentId ? (dateFilter ? [agentId, startDate, endDate] : [agentId]) : []
      );

      res.json({
        success: true,
        agentSummary: agentId ? agentSummary[0] : agentSummary,
        dailyBreakdown: agentId ? dailyBreakdown : [],
      });
    } else {
      res.json({
        success: true,
        agentSummary,
      });
    }
  } catch (error) {
    console.error("Get agent reports detailed error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get audit log
 * GET /api/admin/audit-log
 */
export const getAuditLog = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;

    // For now, we'll create audit logs from existing data
    // In production, you'd have a dedicated audit_logs table
    const [logs] = await pool.execute<RowDataPacket[]>(`
      SELECT 
        'report_submitted' as action,
        u.name as user_name,
        u.role as user_role,
        r.member_id as target_id,
        r.amount as details,
        r.created_at as timestamp
      FROM reports r
      JOIN users u ON r.agent_id = u.id
      UNION ALL
      SELECT 
        'follow_up_created' as action,
        u.name as user_name,
        u.role as user_role,
        f.member_id as target_id,
        CASE WHEN f.is_active = 1 THEN 'Active' ELSE 'Inactive' END as details,
        f.created_at as timestamp
      FROM follow_ups f
      JOIN users u ON f.agent_id = u.id
      ORDER BY timestamp DESC
      LIMIT ${limit}
    `);

    res.json({
      success: true,
      logs,
    });
  } catch (error) {
    console.error("Get audit log error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Export data to CSV
 * GET /api/admin/export
 */
export const exportData = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const category = req.query.category as string;

    let data: any[] = [];
    let filename = "export.csv";
    let headers: string[] = [];

    switch (category) {
      case "members":
        const [members] = await pool.execute<RowDataPacket[]>(`
          SELECT * FROM members ORDER BY id
        `);
        data = members;
        headers = [
          "id",
          "phone",
          "last_deposit_date",
          "last_deposit_amount",
          "status",
          "badge",
          "total_deposit_last_month",
        ];
        filename = "members_export.csv";
        break;

      case "reports":
        const [reports] = await pool.execute<RowDataPacket[]>(`
          SELECT 
            r.*,
            u.name as agent_name,
            u.email as agent_email
          FROM reports r
          JOIN users u ON r.agent_id = u.id
          ORDER BY r.created_at DESC
        `);
        data = reports;
        headers = [
          "id",
          "agent_id",
          "agent_name",
          "member_id",
          "transaction_date",
          "amount",
          "status",
          "reported_date",
        ];
        filename = "reports_export.csv";
        break;

      case "agents":
        const [agents] = await pool.execute<RowDataPacket[]>(`
          SELECT 
            u.id,
            u.name,
            u.email,
            u.role,
            u.created_at,
            COUNT(DISTINCT r.id) as total_reports,
            COUNT(DISTINCT CASE WHEN r.status = 'valid' THEN r.id END) as valid_reports,
            COALESCE(SUM(CASE WHEN r.status = 'valid' THEN r.amount ELSE 0 END), 0) as total_value
          FROM users u
          LEFT JOIN reports r ON u.id = r.agent_id
          WHERE u.role = 'agent'
          GROUP BY u.id, u.name, u.email, u.role, u.created_at
        `);
        data = agents;
        headers = [
          "id",
          "name",
          "email",
          "total_reports",
          "valid_reports",
          "total_value",
          "created_at",
        ];
        filename = "agents_export.csv";
        break;

      default:
        res.status(400).json({ error: "Invalid category" });
        return;
    }

    // Generate CSV
    const csv = [
      headers.join(","),
      ...data.map((row) =>
        headers
          .map((h) => {
            const value = row[h];
            // Escape commas and quotes
            if (value === null || value === undefined) return "";
            const stringValue = String(value);
            if (
              stringValue.includes(",") ||
              stringValue.includes('"') ||
              stringValue.includes("\n")
            ) {
              return `"${stringValue.replace(/"/g, '""')}"`;
            }
            return stringValue;
          })
          .join(",")
      ),
    ].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (error) {
    console.error("Export data error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Create new user
 * POST /api/admin/users
 */
export const createUser = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { name, email, password, role } = req.body;

    // Hash password
    const bcrypt = await import("bcrypt");
    const password_hash = await bcrypt.hash(password, 12);

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)`,
      [name, email, password_hash, role]
    );

    res.status(201).json({
      success: true,
      message: "User created successfully",
      user_id: result.insertId,
    });
  } catch (error: any) {
    if (error.code === "ER_DUP_ENTRY") {
      res.status(400).json({ error: "Email already exists" });
    } else {
      console.error("Create user error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
};

/**
 * Update user
 * PUT /api/admin/users/:id
 */
export const updateUser = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = parseInt(req.params.id);
    const { name, email, role, password } = req.body;

    let query = `UPDATE users SET name = ?, email = ?, role = ?`;
    const params: any[] = [name, email, role];

    if (password) {
      const bcrypt = await import("bcrypt");
      const password_hash = await bcrypt.hash(password, 12);
      query += `, password_hash = ?`;
      params.push(password_hash);
    }

    query += ` WHERE id = ?`;
    params.push(userId);

    await pool.execute(query, params);

    res.json({
      success: true,
      message: "User updated successfully",
    });
  } catch (error: any) {
    if (error.code === "ER_DUP_ENTRY") {
      res.status(400).json({ error: "Email already exists" });
    } else {
      console.error("Update user error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
};

/**
 * Delete user
 * DELETE /api/admin/users/:id
 */
export const deleteUser = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = parseInt(req.params.id);

    // Don't allow deleting self
    if (userId === req.user!.userId) {
      res.status(400).json({ error: "Cannot delete your own account" });
      return;
    }

    await pool.execute(`DELETE FROM users WHERE id = ?`, [userId]);

    res.json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get member configuration (status & badge rules)
 * GET /api/admin/member-config
 */
export const getMemberConfiguration = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const [configs] = await pool.execute<RowDataPacket[]>(
      `SELECT id, config_type, value, min_amount, max_amount, description
       FROM member_config
       ORDER BY config_type, min_amount ASC`
    );

    // Group by config_type
    const statusRules = configs.filter((c) => c.config_type === "status");
    const badgeRules = configs.filter((c) => c.config_type === "badge");

    res.json({
      success: true,
      configuration: {
        status: statusRules,
        badge: badgeRules,
      },
    });
  } catch (error) {
    console.error("Get member configuration error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Update member configuration rule
 * PUT /api/admin/member-config/:id
 */
export const updateMemberConfiguration = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const configId = parseInt(req.params.id);
    const { min_amount, max_amount, description } = req.body;

    await pool.execute(
      `UPDATE member_config 
       SET min_amount = ?, 
           max_amount = ?, 
           description = ?
       WHERE id = ?`,
      [min_amount, max_amount || null, description || null, configId]
    );

    res.json({
      success: true,
      message: "Configuration updated successfully",
    });
  } catch (error) {
    console.error("Update member configuration error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Batch update all members' statistics based on transaction history
 * POST /api/admin/refresh-member-stats
 */
export const refreshAllMemberStats = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { batchUpdateAllMembersStats } = await import("../models/member");
    const result = await batchUpdateAllMembersStats();

    res.json({
      success: true,
      message: "Member statistics refreshed successfully",
      result,
    });
  } catch (error) {
    console.error("Refresh member stats error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
