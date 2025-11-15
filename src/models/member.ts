import { RowDataPacket } from "mysql2/promise";
import pool from "../config/database";

export type MemberStatus = "new" | "active" | "churn_risk" | "inactive";
export type MemberBadge = "vip" | "premium" | "reguler" | "berisiko";

export interface Member extends RowDataPacket {
  id: string;
  phone: string;
  last_deposit_date: Date | null;
  last_deposit_amount: number | null;
  status: MemberStatus;
  badge: MemberBadge;
  total_deposit_last_month: number;
}

export const findMemberById = async (id: string): Promise<Member | null> => {
  const [rows] = await pool.execute<Member[]>(
    "SELECT * FROM members WHERE id = ?",
    [id]
  );
  return rows.length > 0 ? rows[0] : null;
};

export const createOrUpdateMember = async (member: {
  id: string;
  phone: string;
  last_deposit_date?: string | null;
  last_deposit_amount?: number | null;
  status?: MemberStatus;
  badge?: MemberBadge;
  total_deposit_last_month?: number;
}): Promise<void> => {
  await pool.execute(
    `INSERT INTO members 
    (id, phone, last_deposit_date, last_deposit_amount, status, badge, total_deposit_last_month)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      phone = VALUES(phone),
      last_deposit_date = COALESCE(VALUES(last_deposit_date), last_deposit_date),
      last_deposit_amount = COALESCE(VALUES(last_deposit_amount), last_deposit_amount),
      status = COALESCE(VALUES(status), status),
      badge = COALESCE(VALUES(badge), badge),
      total_deposit_last_month = COALESCE(VALUES(total_deposit_last_month), total_deposit_last_month)`,
    [
      member.id,
      member.phone,
      member.last_deposit_date || null,
      member.last_deposit_amount || null,
      member.status || "new",
      member.badge || "berisiko",
      member.total_deposit_last_month || 0,
    ]
  );
};

export const updateMemberStatus = async (
  id: string,
  status: MemberStatus,
  badge: MemberBadge
): Promise<void> => {
  await pool.execute("UPDATE members SET status = ?, badge = ? WHERE id = ?", [
    status,
    badge,
    id,
  ]);
};

export const getAllMembers = async (): Promise<Member[]> => {
  const [rows] = await pool.execute<Member[]>("SELECT * FROM members");
  return rows;
};

export const getMemberForFollowUp = async (
  agentId: number
): Promise<Member | null> => {
  // Select members who:
  // 1. Haven't been followed up recently by this agent
  // 2. Are in churn_risk or inactive status
  // 3. Prioritize by last_deposit_date (oldest first)
  const [rows] = await pool.execute<Member[]>(
    `SELECT m.* FROM members m
     LEFT JOIN follow_ups f ON m.id = f.member_id 
       AND f.agent_id = ? 
       AND f.created_at > DATE_SUB(NOW(), INTERVAL 7 DAY)
     WHERE f.id IS NULL
       AND m.status IN ('churn_risk', 'inactive')
     ORDER BY m.last_deposit_date ASC
     LIMIT 1`,
    [agentId]
  );

  return rows.length > 0 ? rows[0] : null;
};

/**
 * Calculate total deposits for a member in the last month from validation_master
 */
export const calculateMonthlyDeposits = async (
  memberId: string
): Promise<number> => {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT COALESCE(SUM(amount * quota), 0) as total
     FROM validation_master
     WHERE member_id = ? 
       AND transaction_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`,
    [memberId]
  );
  return rows[0]?.total || 0;
};

/**
 * Get latest deposit info from validation_master
 */
export const getLatestDeposit = async (
  memberId: string
): Promise<{ date: string; amount: number } | null> => {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT transaction_date, amount
     FROM validation_master
     WHERE member_id = ?
     ORDER BY transaction_date DESC
     LIMIT 1`,
    [memberId]
  );
  return rows.length > 0
    ? { date: rows[0].transaction_date, amount: rows[0].amount }
    : null;
};

/**
 * Get member configuration rules for status and badge assignment
 */
export const getMemberConfig = async (): Promise<{
  statusRules: Array<{
    value: MemberStatus;
    min_amount: number;
    max_amount: number | null;
  }>;
  badgeRules: Array<{
    value: MemberBadge;
    min_amount: number;
    max_amount: number | null;
  }>;
}> => {
  const [statusRows] = await pool.execute<RowDataPacket[]>(
    `SELECT value, min_amount, max_amount 
     FROM member_config 
     WHERE config_type = 'status' 
     ORDER BY min_amount ASC`
  );

  const [badgeRows] = await pool.execute<RowDataPacket[]>(
    `SELECT value, min_amount, max_amount 
     FROM member_config 
     WHERE config_type = 'badge' 
     ORDER BY min_amount ASC`
  );

  return {
    statusRules: statusRows as any[],
    badgeRules: badgeRows as any[],
  };
};

/**
 * Determine status based on monthly deposit amount and config rules
 */
export const determineStatus = (
  monthlyAmount: number,
  rules: Array<{
    value: MemberStatus;
    min_amount: number;
    max_amount: number | null;
  }>
): MemberStatus => {
  for (const rule of rules.reverse()) {
    if (
      monthlyAmount >= rule.min_amount &&
      (rule.max_amount === null || monthlyAmount <= rule.max_amount)
    ) {
      return rule.value;
    }
  }
  return "inactive";
};

/**
 * Determine badge based on monthly deposit amount and config rules
 */
export const determineBadge = (
  monthlyAmount: number,
  rules: Array<{
    value: MemberBadge;
    min_amount: number;
    max_amount: number | null;
  }>
): MemberBadge => {
  for (const rule of rules.reverse()) {
    if (
      monthlyAmount >= rule.min_amount &&
      (rule.max_amount === null || monthlyAmount <= rule.max_amount)
    ) {
      return rule.value;
    }
  }
  return "berisiko";
};

/**
 * Auto-update member statistics based on validation_master data
 * This should be called after uploading transactions
 */
export const autoUpdateMemberStats = async (
  memberId: string
): Promise<void> => {
  // Calculate monthly total
  const monthlyTotal = await calculateMonthlyDeposits(memberId);

  // Get latest deposit
  const latestDeposit = await getLatestDeposit(memberId);

  // Get configuration rules
  const config = await getMemberConfig();

  // Determine status and badge
  const status = determineStatus(monthlyTotal, config.statusRules);
  const badge = determineBadge(monthlyTotal, config.badgeRules);

  // Update member record
  await pool.execute(
    `UPDATE members 
     SET total_deposit_last_month = ?,
         last_deposit_date = ?,
         last_deposit_amount = ?,
         status = ?,
         badge = ?
     WHERE id = ?`,
    [
      monthlyTotal,
      latestDeposit?.date || null,
      latestDeposit?.amount || null,
      status,
      badge,
      memberId,
    ]
  );
};

/**
 * Batch update all members' statistics
 * Useful for daily/monthly maintenance jobs
 */
export const batchUpdateAllMembersStats = async (): Promise<{
  updated: number;
  errors: number;
}> => {
  const members = await getAllMembers();
  let updated = 0;
  let errors = 0;

  for (const member of members) {
    try {
      await autoUpdateMemberStats(member.id);
      updated++;
    } catch (error) {
      console.error(`Error updating member ${member.id}:`, error);
      errors++;
    }
  }

  return { updated, errors };
};
