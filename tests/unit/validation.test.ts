import {
  validateReport,
  findMasterTransaction,
  updateReportStatus,
} from "../../src/utils/validation";
import pool from "../../src/config/database";

// Mock the database
jest.mock("../../src/config/database");

describe("Validation Logic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("validateReport", () => {
    it("should mark report as pending if transaction_date is not today", async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const report = {
        id: 1,
        agent_id: 1,
        member_id: "GAME123",
        transaction_date: yesterday.toISOString().split("T")[0],
        amount: 100000,
        status: "today" as const,
        error_reason: null,
        reported_date: new Date().toISOString().split("T")[0],
      };

      const mockExecute = jest.fn().mockResolvedValue([[]]);
      (pool.execute as jest.Mock) = mockExecute;

      await validateReport(report);

      // Should update status to pending
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining("UPDATE reports SET status = ?"),
        ["pending", "Transaction date is not today", report.id]
      );
    });

    it("should mark report as error if transaction not found in master list", async () => {
      const today = new Date().toISOString().split("T")[0];

      const report = {
        id: 1,
        agent_id: 1,
        member_id: "GAME123",
        transaction_date: today,
        amount: 100000,
        status: "today" as const,
        error_reason: null,
        reported_date: today,
      };

      // Mock no master transaction found
      const mockExecute = jest
        .fn()
        .mockResolvedValueOnce([[]]) // findMasterTransaction returns empty
        .mockResolvedValueOnce([[]]); // updateReportStatus

      (pool.execute as jest.Mock) = mockExecute;

      await validateReport(report);

      // Should update status to error
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining("UPDATE reports SET status = ?"),
        ["error", "Transaction not found in master list", report.id]
      );
    });

    it("should mark report as error if quota exceeded", async () => {
      const today = new Date().toISOString().split("T")[0];

      const report = {
        id: 1,
        agent_id: 1,
        member_id: "GAME123",
        transaction_date: today,
        amount: 100000,
        status: "today" as const,
        error_reason: null,
        reported_date: today,
      };

      // Mock master transaction with quota exceeded
      const masterTx = {
        id: 1,
        member_id: "GAME123",
        amount: 100000,
        transaction_date: today,
        quota: 2,
        used: 2, // Already used all quota
        uploaded_by: 1,
      };

      const mockExecute = jest
        .fn()
        .mockResolvedValueOnce([[masterTx]]) // findMasterTransaction
        .mockResolvedValueOnce([[]]); // updateReportStatus

      (pool.execute as jest.Mock) = mockExecute;

      await validateReport(report);

      // Should update status to error
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining("UPDATE reports SET status = ?"),
        ["error", "Transaction quota exceeded", report.id]
      );
    });

    it("should mark report as valid if all checks pass", async () => {
      const today = new Date().toISOString().split("T")[0];

      const report = {
        id: 1,
        agent_id: 1,
        member_id: "GAME123",
        transaction_date: today,
        amount: 100000,
        status: "today" as const,
        error_reason: null,
        reported_date: today,
      };

      // Mock master transaction with available quota
      const masterTx = {
        id: 1,
        member_id: "GAME123",
        amount: 100000,
        transaction_date: today,
        quota: 2,
        used: 0, // Has available quota
        uploaded_by: 1,
      };

      const mockConnection = {
        beginTransaction: jest.fn().mockResolvedValue(undefined),
        execute: jest
          .fn()
          .mockResolvedValueOnce([[]]) // incrementMasterTxUsed
          .mockResolvedValueOnce([[]]), // updateReportStatus
        commit: jest.fn().mockResolvedValue(undefined),
        rollback: jest.fn().mockResolvedValue(undefined),
        release: jest.fn(),
      };

      const mockExecute = jest.fn().mockResolvedValueOnce([[masterTx]]);
      const mockGetConnection = jest.fn().mockResolvedValue(mockConnection);

      (pool.execute as jest.Mock) = mockExecute;
      (pool.getConnection as jest.Mock) = mockGetConnection;

      await validateReport(report);

      // Should increment master used count
      expect(mockConnection.execute).toHaveBeenCalledWith(
        expect.stringContaining("UPDATE validation_master SET used = used + 1"),
        [masterTx.id]
      );

      // Should update status to valid
      expect(mockConnection.execute).toHaveBeenCalledWith(
        expect.stringContaining("UPDATE reports SET status = ?"),
        ["valid", null, report.id]
      );

      expect(mockConnection.commit).toHaveBeenCalled();
      expect(mockConnection.release).toHaveBeenCalled();
    });
  });
});
