import { RowDataPacket, PoolConnection } from "mysql2/promise";
import pool from "../config/database";

interface Report {
  id: number;
  agent_id: number;
  member_id: string;
  transaction_date: string;
  amount: number;
  status: "today" | "pending" | "valid" | "error";
  error_reason: string | null;
  reported_date: string;
}

interface MasterTransaction extends RowDataPacket {
  id: number;
  member_id: string;
  amount: number;
  transaction_date: string;
  quota: number;
  used: number;
  uploaded_by: number;
}

/**
 * Find matching transaction in validation_master table
 */
export const findMasterTransaction = async (
  memberId: string,
  transactionDate: string,
  amount: number
): Promise<MasterTransaction | null> => {
  const [rows] = await pool.execute<MasterTransaction[]>(
    `SELECT * FROM validation_master 
     WHERE member_id = ? AND amount = ? AND transaction_date = ?`,
    [memberId, amount, transactionDate]
  );

  return rows.length > 0 ? rows[0] : null;
};

/**
 * Update report status
 */
export const updateReportStatus = async (
  reportId: number,
  status: Report["status"],
  errorReason: string | null = null,
  connection?: PoolConnection
): Promise<void> => {
  const sql = `UPDATE reports SET status = ?, error_reason = ? WHERE id = ?`;
  const values = [status, errorReason, reportId];

  if (connection) {
    await connection.execute(sql, values);
  } else {
    await pool.execute(sql, values);
  }
};

/**
 * Increment used count in validation_master
 */
export const incrementMasterTxUsed = async (
  masterId: number,
  connection?: PoolConnection
): Promise<void> => {
  const sql = `UPDATE validation_master SET used = used + 1 WHERE id = ?`;

  if (connection) {
    await connection.execute(sql, [masterId]);
  } else {
    await pool.execute(sql, [masterId]);
  }
};

/**
 * Core validation logic for a single report
 * This implements the transaction validation business rules
 */
export const validateReport = async (report: Report): Promise<void> => {
  // 1. Check if the report is for "today" based on transaction_date
  const today = new Date().toISOString().split("T")[0];
  const isToday = report.transaction_date === today;

  if (!isToday) {
    // If report is old, mark as pending
    await updateReportStatus(
      report.id,
      "pending",
      "Transaction date is not today"
    );
    return;
  }

  // 2. Find a match in the master list
  const masterTx = await findMasterTransaction(
    report.member_id,
    report.transaction_date,
    report.amount
  );

  // 3. Not Found
  if (!masterTx) {
    await updateReportStatus(
      report.id,
      "error",
      "Transaction not found in master list"
    );
    return;
  }

  // 4. Found, check quota
  if (masterTx.used >= masterTx.quota) {
    await updateReportStatus(report.id, "error", "Transaction quota exceeded");
    return;
  }

  // 5. VALID - Use transaction to prevent race conditions
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Increment 'used' count in master table
    await incrementMasterTxUsed(masterTx.id, connection);

    // Update report status to 'valid'
    await updateReportStatus(report.id, "valid", null, connection);

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Batch validate all pending reports
 */
export const validateAllReports = async (): Promise<{
  validated: number;
  errors: number;
}> => {
  const [reports] = await pool.execute<(Report & RowDataPacket)[]>(
    `SELECT * FROM reports WHERE status IN ('today', 'pending')`
  );

  let validated = 0;
  let errors = 0;

  for (const report of reports) {
    try {
      await validateReport(report);

      // Re-fetch to check final status
      const [updatedReports] = await pool.execute<(Report & RowDataPacket)[]>(
        `SELECT status FROM reports WHERE id = ?`,
        [report.id]
      );

      if (updatedReports[0]?.status === "valid") {
        validated++;
      } else {
        errors++;
      }
    } catch (error) {
      errors++;
      console.error(`Error validating report ${report.id}:`, error);
    }
  }

  return { validated, errors };
};
