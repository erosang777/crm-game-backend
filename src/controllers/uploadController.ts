import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { parseMembersCsv, parseTransactionsCsv } from "../utils/csvParser";
import { createOrUpdateMember } from "../models/member";
import { createOrUpdateValidationMaster } from "../models/validationMaster";
import { unlinkSync } from "fs";

/**
 * Upload members CSV file
 * POST /api/upload/members
 */
export const uploadMembers = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    const filePath = req.file.path;

    try {
      const members = parseMembersCsv(filePath);

      let inserted = 0;
      let updated = 0;

      for (const member of members) {
        await createOrUpdateMember({
          id: member.id,
          phone: member.phone,
          last_deposit_date: member.last_deposit_date || null,
          last_deposit_amount: member.last_deposit_amount
            ? parseInt(member.last_deposit_amount)
            : null,
          status: member.status as any,
          badge: member.badge as any,
          total_deposit_last_month: member.total_deposit_last_month
            ? parseInt(member.total_deposit_last_month)
            : 0,
        });

        inserted++; // Note: We're counting all as inserted for simplicity
      }

      // Clean up uploaded file
      unlinkSync(filePath);

      res.json({
        success: true,
        message: "Members uploaded successfully",
        stats: {
          total: members.length,
          inserted,
          updated,
        },
      });
    } catch (parseError) {
      // Clean up uploaded file on error
      unlinkSync(filePath);
      throw parseError;
    }
  } catch (error) {
    console.error("Upload members error:", error);
    res.status(500).json({
      error: "Failed to upload members",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * Upload transactions CSV file (master list)
 * POST /api/upload/transactions
 */
export const uploadTransactions = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    const filePath = req.file.path;
    const uploadedBy = req.user?.userId;

    if (!uploadedBy) {
      unlinkSync(filePath);
      res.status(401).json({ error: "User not authenticated" });
      return;
    }

    try {
      const transactions = parseTransactionsCsv(filePath);
      console.log(transactions);
      // Aggregate transactions (count duplicates)
      const aggregated = new Map<
        string,
        {
          member_id: string;
          amount: number;
          transaction_date: string;
          count: number;
        }
      >();

      for (const tx of transactions) {
        const key = `${tx.member_id}-${tx.amount}-${tx.transaction_date}`;
        console.log(key);
        if (aggregated.has(key)) {
          const existing = aggregated.get(key)!;
          existing.count++;
        } else {
          aggregated.set(key, {
            member_id: tx.member_id,
            amount: parseInt(tx.amount),
            transaction_date: tx.transaction_date,
            count: 1,
          });
        }
      }

      // Insert/update in database
      let processed = 0;
      const updatedMembers = new Set<string>();

      for (const [, tx] of aggregated) {
        await createOrUpdateValidationMaster({
          member_id: tx.member_id,
          amount: tx.amount,
          transaction_date: tx.transaction_date,
          quota: tx.count,
          uploaded_by: uploadedBy,
        });
        updatedMembers.add(tx.member_id);
        processed++;
      }

      // Validate against agent reports and update member table + report status
      const pool = (await import("../config/database")).default;
      let validReports = 0;
      let invalidReports = 0;

      for (const memberId of updatedMembers) {
        try {
          // Get all pending reports for this member
          const [reports] = await pool.execute(
            `SELECT id, amount, transaction_date 
             FROM reports 
             WHERE member_id = ? AND status = 'today'
             ORDER BY transaction_date DESC`,
            [memberId]
          );

          // Get validation master records for this member
          const [validations] = await pool.execute(
            `SELECT amount, transaction_date, quota 
             FROM validation_master 
             WHERE member_id = ? 
             ORDER BY transaction_date DESC`,
            [memberId]
          );

          // Validate each report against validation master
          for (const report of reports as any[]) {
            const matchingValidation = (validations as any[]).find(
              (v: any) => v.amount === report.amount
            );

            if (matchingValidation) {
              // Amount matches - mark as valid
              await pool.execute(
                `UPDATE reports SET status = 'valid', error_reason = NULL WHERE id = ?`,
                [report.id]
              );
              validReports++;
            } else {
              // Amount doesn't match - mark as error
              await pool.execute(
                `UPDATE reports SET status = 'error', error_reason = 'Nominal tidak sesuai dengan data transaksi yang diupload' WHERE id = ?`,
                [report.id]
              );
              invalidReports++;
            }
          }

          // Update member table with latest VALID deposit info and auto-assign status/badge
          const [latestValidDeposit] = await pool.execute(
            `SELECT transaction_date, amount 
             FROM reports 
             WHERE member_id = ? AND status = 'valid'
             ORDER BY transaction_date DESC, created_at DESC 
             LIMIT 1`,
            [memberId]
          );

          if ((latestValidDeposit as any[]).length > 0) {
            const latest = (latestValidDeposit as any[])[0];

            // Calculate total deposits in last 30 days (only VALID reports)
            const [totalResult] = await pool.execute(
              `SELECT COALESCE(SUM(amount), 0) as total
               FROM reports
               WHERE member_id = ? AND status = 'valid'
               AND transaction_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`,
              [memberId]
            );

            const totalLast30Days = (totalResult as any[])[0].total;

            // Get member configuration rules
            const [statusRules] = await pool.execute(
              `SELECT value, min_amount, max_amount 
               FROM member_config 
               WHERE config_type = 'status' 
               ORDER BY min_amount ASC`
            );

            const [badgeRules] = await pool.execute(
              `SELECT value, min_amount, max_amount 
               FROM member_config 
               WHERE config_type = 'badge' 
               ORDER BY min_amount ASC`
            );

            // Determine status based on total deposits
            let newStatus = "inactive";
            for (const rule of (statusRules as any[]).reverse()) {
              if (
                totalLast30Days >= rule.min_amount &&
                (rule.max_amount === null || totalLast30Days <= rule.max_amount)
              ) {
                newStatus = rule.value;
                break;
              }
            }

            // Determine badge based on total deposits
            let newBadge = "berisiko";
            for (const rule of (badgeRules as any[]).reverse()) {
              if (
                totalLast30Days >= rule.min_amount &&
                (rule.max_amount === null || totalLast30Days <= rule.max_amount)
              ) {
                newBadge = rule.value;
                break;
              }
            }

            // Update member record with deposit info and auto-assigned status/badge
            await pool.execute(
              `UPDATE members 
               SET last_deposit_date = ?,
                   last_deposit_amount = ?,
                   total_deposit_last_month = ?,
                   status = ?,
                   badge = ?
               WHERE id = ?`,
              [
                latest.transaction_date,
                latest.amount,
                totalLast30Days,
                newStatus,
                newBadge,
                memberId,
              ]
            );
          }
        } catch (error) {
          console.error(`Error validating member ${memberId}:`, error);
        }
      }

      // Clean up uploaded file
      unlinkSync(filePath);

      res.json({
        success: true,
        message: "Transactions uploaded and validated successfully",
        stats: {
          total_rows: transactions.length,
          unique_transactions: aggregated.size,
          processed,
          members_validated: updatedMembers.size,
          valid_reports: validReports,
          invalid_reports: invalidReports,
        },
      });
    } catch (parseError) {
      // Clean up uploaded file on error
      unlinkSync(filePath);
      throw parseError;
    }
  } catch (error) {
    console.error("Upload transactions error:", error);
    res.status(500).json({
      error: "Failed to upload transactions",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
