import { RowDataPacket } from "mysql2/promise";
import pool from "../config/database";

export type ReportStatus = "today" | "pending" | "valid" | "error";

export interface Report extends RowDataPacket {
  id: number;
  agent_id: number;
  member_id: string;
  transaction_date: string;
  amount: number;
  status: ReportStatus;
  error_reason: string | null;
  proof_file: string | null;
  reported_date: string;
  created_at: Date;
}

export const createReport = async (report: {
  agent_id: number;
  member_id: string;
  transaction_date: string;
  amount: number;
  reported_date: string;
  proof_file?: string | null;
}): Promise<number> => {
  const [result]: any = await pool.execute(
    `INSERT INTO reports 
    (agent_id, member_id, transaction_date, amount, status, reported_date, proof_file)
    VALUES (?, ?, ?, ?, 'today', ?, ?)`,
    [
      report.agent_id,
      report.member_id,
      report.transaction_date,
      report.amount,
      report.reported_date,
      report.proof_file || null,
    ]
  );
  return result.insertId;
};

export const getReportById = async (id: number): Promise<Report | null> => {
  const [rows] = await pool.execute<Report[]>(
    "SELECT * FROM reports WHERE id = ?",
    [id]
  );
  return rows.length > 0 ? rows[0] : null;
};

export const getReportsByAgent = async (agentId: number): Promise<Report[]> => {
  const [rows] = await pool.execute<Report[]>(
    "SELECT * FROM reports WHERE agent_id = ? ORDER BY created_at DESC",
    [agentId]
  );
  return rows;
};

export const getPendingReports = async (): Promise<Report[]> => {
  const [rows] = await pool.execute<Report[]>(
    `SELECT * FROM reports WHERE status IN ('today', 'pending') ORDER BY created_at ASC`
  );
  return rows;
};

export const getAgentPerformance = async (
  agentId: number,
  month?: number
): Promise<{
  uniqueIdsValid: number;
  totalValueValid: number;
  totalReports: number;
  validReports: number;
  errorReports: number;
}> => {
  const currentMonth = month || new Date().getMonth() + 1;

  // Unique ID Valid = jumlah ID unik dengan status 'valid'
  const [uniqueIds]: any = await pool.execute(
    `SELECT COUNT(DISTINCT member_id) as count
     FROM reports 
     WHERE agent_id = ? AND status = 'valid' AND MONTH(created_at) = ?`,
    [agentId, currentMonth]
  );

  // Total Value Valid = jumlah nominal semua laporan valid
  const [totalValue]: any = await pool.execute(
    `SELECT COALESCE(SUM(amount), 0) as total
     FROM reports 
     WHERE agent_id = ? AND status = 'valid' AND MONTH(created_at) = ?`,
    [agentId, currentMonth]
  );

  // Total reports breakdown
  const [reportStats]: any = await pool.execute(
    `SELECT 
       COUNT(*) as total,
       SUM(CASE WHEN status = 'valid' THEN 1 ELSE 0 END) as valid,
       SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as error
     FROM reports 
     WHERE agent_id = ? AND MONTH(created_at) = ?`,
    [agentId, currentMonth]
  );

  return {
    uniqueIdsValid: uniqueIds[0]?.count || 0,
    totalValueValid: totalValue[0]?.total || 0,
    totalReports: reportStats[0]?.total || 0,
    validReports: reportStats[0]?.valid || 0,
    errorReports: reportStats[0]?.error || 0,
  };
};
