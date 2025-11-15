import { RowDataPacket } from "mysql2/promise";
import pool from "../config/database";

export interface FollowUp extends RowDataPacket {
  id: number;
  agent_id: number;
  member_id: string;
  is_active: boolean;
  responded: boolean | null;
  has_complaint: boolean | null;
  complaint_text: string | null;
  follow_up_scheduled: Date | null;
  created_at: Date;
}

export const createFollowUp = async (followUp: {
  agent_id: number;
  member_id: string;
  is_active: boolean;
  responded?: boolean | null;
  has_complaint?: boolean | null;
  complaint_text?: string | null;
  follow_up_scheduled?: Date | null;
}): Promise<number> => {
  const [result]: any = await pool.execute(
    `INSERT INTO follow_ups 
    (agent_id, member_id, is_active, responded, has_complaint, complaint_text, follow_up_scheduled)
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      followUp.agent_id,
      followUp.member_id,
      followUp.is_active,
      followUp.responded ?? null,
      followUp.has_complaint ?? null,
      followUp.complaint_text ?? null,
      followUp.follow_up_scheduled ?? null,
    ]
  );
  return result.insertId;
};

export const getFollowUpsByAgent = async (
  agentId: number
): Promise<FollowUp[]> => {
  const [rows] = await pool.execute<FollowUp[]>(
    "SELECT * FROM follow_ups WHERE agent_id = ? ORDER BY created_at DESC",
    [agentId]
  );
  return rows;
};

export const getFollowUpById = async (id: number): Promise<FollowUp | null> => {
  const [rows] = await pool.execute<FollowUp[]>(
    "SELECT * FROM follow_ups WHERE id = ?",
    [id]
  );
  return rows.length > 0 ? rows[0] : null;
};
