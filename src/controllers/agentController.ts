import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { getMemberForFollowUp } from "../models/member";
import { createFollowUp } from "../models/followUp";
import { createReport, getAgentPerformance } from "../models/report";
import { maskPhoneNumber } from "../utils/memberLogic";

/**
 * Generate a member for the agent to follow up with
 * GET /api/agent/generate
 */
export const generateMember = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.user!.userId;

    // Get a member that needs follow-up
    const member = await getMemberForFollowUp(agentId);

    if (!member) {
      res.status(404).json({
        error: "No members available",
        message: "No members found that need follow-up at this time",
      });
      return;
    }

    // Return member info with masked phone number
    res.json({
      success: true,
      member: {
        id: member.id,
        phone: maskPhoneNumber(member.phone),
        status: member.status,
        badge: member.badge,
        last_deposit_date: member.last_deposit_date,
        last_deposit_amount: member.last_deposit_amount,
      },
    });
  } catch (error) {
    console.error("Generate member error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Submit a follow-up report
 * POST /api/agent/follow-up
 */
export const submitFollowUp = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.user!.userId;
    const {
      member_id,
      is_active,
      responded,
      has_complaint,
      complaint_text,
      follow_up_scheduled,
    } = req.body;

    // Validate if member exists in database
    const { findMemberById } = await import("../models/member");
    const member = await findMemberById(member_id);

    if (!member) {
      res.status(404).json({
        error: "Member not found",
        message: `Member with ID '${member_id}' does not exist in the database`,
      });
      return;
    }

    const followUpId = await createFollowUp({
      agent_id: agentId,
      member_id,
      is_active,
      responded: responded ?? null,
      has_complaint: has_complaint ?? null,
      complaint_text: complaint_text ?? null,
      follow_up_scheduled: follow_up_scheduled
        ? new Date(follow_up_scheduled)
        : null,
    });

    res.status(201).json({
      success: true,
      message: "Follow-up submitted successfully",
      follow_up_id: followUpId,
    });
  } catch (error) {
    console.error("Submit follow-up error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Submit a transaction report
 * POST /api/agent/reports
 */
export const submitReport = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.user!.userId;
    const { member_id, transaction_date, amount } = req.body;

    // Validate if member exists in database
    const { findMemberById } = await import("../models/member");
    const member = await findMemberById(member_id);

    if (!member) {
      res.status(404).json({
        error: "Member not found",
        message: `Member with ID '${member_id}' does not exist in the database`,
      });
      return;
    }

    const reportedDate = new Date().toISOString().split("T")[0];

    // Handle file upload (optional)
    let proofFile = null;
    if (req.file) {
      // File saved by multer with naming: {member_id}_{timestamp}_{originalname}
      proofFile = req.file.filename;
    }

    const reportId = await createReport({
      agent_id: agentId,
      member_id,
      transaction_date,
      amount,
      reported_date: reportedDate,
      proof_file: proofFile,
    });

    res.status(201).json({
      success: true,
      message: "Report submitted successfully",
      report_id: reportId,
      status: "pending",
      proof_file: proofFile,
    });
  } catch (error) {
    console.error("Submit report error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Calculate agent performance (stub for future enhancement)
 * This function will be enhanced with specific business rules later
 */
export const calculateAgentPerformance = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.user!.userId;
    const month = req.query.month
      ? parseInt(req.query.month as string)
      : undefined;

    const performance = await getAgentPerformance(agentId, month);

    res.json({
      success: true,
      performance: {
        unique_ids_valid: performance.uniqueIdsValid,
        total_value_valid: performance.totalValueValid,
        total_reports: performance.totalReports,
        valid_reports: performance.validReports,
        error_reports: performance.errorReports,
        accuracy_rate:
          performance.totalReports > 0
            ? (
                (performance.validReports / performance.totalReports) *
                100
              ).toFixed(2) + "%"
            : "0%",
      },
    });
  } catch (error) {
    console.error("Calculate performance error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get agent's own reports
 * GET /api/agent/my-reports
 */
export const getAgentReports = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.user!.userId;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

    const pool = (await import("../config/database")).default;
    const [rows] = await pool.execute(
      `SELECT 
        id as report_id,
        member_id,
        transaction_date,
        amount,
        reported_date,
        status,
        error_reason,
        proof_file,
        created_at
      FROM reports
      WHERE agent_id = ?
      ORDER BY created_at DESC
      LIMIT ${limit}`,
      [agentId]
    );

    res.json({
      success: true,
      reports: rows,
    });
  } catch (error) {
    console.error("Get agent reports error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Update/resubmit a report
 * PUT /api/agent/reports/:id
 */
export const updateReport = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.user!.userId;
    const reportId = req.params.id;
    const { member_id, transaction_date, amount } = req.body;

    const pool = (await import("../config/database")).default;

    // Verify the report belongs to this agent
    const [existing] = await pool.execute(
      `SELECT id FROM reports WHERE id = ? AND agent_id = ?`,
      [reportId, agentId]
    );

    if ((existing as any[]).length === 0) {
      res.status(404).json({
        error: "Report not found or unauthorized",
      });
      return;
    }

    // Validate if member exists
    const { findMemberById } = await import("../models/member");
    const member = await findMemberById(member_id);

    if (!member) {
      res.status(404).json({
        error: "Member not found",
        message: `Member with ID '${member_id}' does not exist in the database`,
      });
      return;
    }

    const reportedDate = new Date().toISOString().split("T")[0];

    // Handle file upload (optional)
    let proofFile = null;
    if (req.file) {
      proofFile = req.file.filename;
    }

    // Update the report and reset status to pending
    const updateQuery = proofFile
      ? `UPDATE reports 
         SET member_id = ?, transaction_date = ?, amount = ?, 
             reported_date = ?, status = 'pending', error_reason = NULL, proof_file = ?
         WHERE id = ?`
      : `UPDATE reports 
         SET member_id = ?, transaction_date = ?, amount = ?, 
             reported_date = ?, status = 'pending', error_reason = NULL
         WHERE id = ?`;

    const updateParams = proofFile
      ? [member_id, transaction_date, amount, reportedDate, proofFile, reportId]
      : [member_id, transaction_date, amount, reportedDate, reportId];

    await pool.execute(updateQuery, updateParams);

    res.json({
      success: true,
      message: "Report updated successfully",
      report_id: reportId,
      status: "pending",
      proof_file: proofFile,
    });
  } catch (error) {
    console.error("Update report error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get scheduled follow-ups for agent
 * GET /api/agent/follow-ups/scheduled
 */
export const getScheduledFollowUps = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const agentId = req.user!.userId;

    const pool = (await import("../config/database")).default;
    const [rows] = await pool.execute(
      `SELECT 
        f.id,
        f.member_id,
        m.phone,
        f.is_active,
        f.responded,
        f.has_complaint,
        f.complaint_text,
        f.follow_up_scheduled,
        f.created_at
      FROM follow_ups f
      JOIN members m ON f.member_id = m.id
      WHERE f.agent_id = ?
        AND f.follow_up_scheduled IS NOT NULL
        AND f.follow_up_scheduled >= NOW()
      ORDER BY f.follow_up_scheduled ASC`,
      [agentId]
    );

    res.json({
      success: true,
      followUps: rows,
    });
  } catch (error) {
    console.error("Get scheduled follow-ups error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
