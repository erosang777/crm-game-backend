import { RowDataPacket } from "mysql2/promise";
import pool from "../config/database";

export interface ValidationMaster extends RowDataPacket {
  id: number;
  member_id: string;
  amount: number;
  transaction_date: string;
  quota: number;
  used: number;
  uploaded_by: number;
  uploaded_at: Date;
}

export const createOrUpdateValidationMaster = async (transaction: {
  member_id: string;
  amount: number;
  transaction_date: string;
  quota: number;
  uploaded_by: number;
}): Promise<void> => {
  await pool.execute(
    `INSERT INTO validation_master 
    (member_id, amount, transaction_date, quota, uploaded_by)
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE 
      quota = quota + VALUES(quota)`,
    [
      transaction.member_id,
      transaction.amount,
      transaction.transaction_date,
      transaction.quota,
      transaction.uploaded_by,
    ]
  );
};

export const findValidationMaster = async (
  memberId: string,
  amount: number,
  transactionDate: string
): Promise<ValidationMaster | null> => {
  const [rows] = await pool.execute<ValidationMaster[]>(
    `SELECT * FROM validation_master 
     WHERE member_id = ? AND amount = ? AND transaction_date = ?`,
    [memberId, amount, transactionDate]
  );
  return rows.length > 0 ? rows[0] : null;
};

export const incrementUsed = async (id: number): Promise<void> => {
  await pool.execute(
    "UPDATE validation_master SET used = used + 1 WHERE id = ?",
    [id]
  );
};
