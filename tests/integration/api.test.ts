import request from "supertest";
import app from "../../src/app";
import pool from "../../src/config/database";
import { generateToken } from "../../src/utils/jwt";
import { hashPassword } from "../../src/utils/password";

// Mock the database
jest.mock("../../src/config/database");

describe("API Integration Tests", () => {
  describe("POST /api/auth/login", () => {
    it("should successfully login with valid credentials", async () => {
      const mockUser = {
        id: 1,
        name: "Test Agent",
        email: "agent@example.com",
        password_hash: await hashPassword("password123"),
        role: "agent",
        created_at: new Date(),
      };

      (pool.execute as jest.Mock).mockResolvedValueOnce([[mockUser]]);

      const response = await request(app).post("/api/auth/login").send({
        email: "agent@example.com",
        password: "password123",
      });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("success", true);
      expect(response.body).toHaveProperty("token");
      expect(response.body.user).toMatchObject({
        id: 1,
        name: "Test Agent",
        email: "agent@example.com",
        role: "agent",
      });
    });

    it("should fail login with invalid credentials", async () => {
      (pool.execute as jest.Mock).mockResolvedValueOnce([[]]);

      const response = await request(app).post("/api/auth/login").send({
        email: "nonexistent@example.com",
        password: "wrongpassword",
      });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty("error", "Invalid credentials");
    });

    it("should fail login with missing fields", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "agent@example.com",
        // Missing password and role
      });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty("error", "Validation failed");
    });
  });

  describe("GET /api/agent/generate", () => {
    it("should require authentication", async () => {
      const response = await request(app).get("/api/agent/generate");

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty("error", "No token provided");
    });

    it("should require agent role", async () => {
      const token = generateToken({
        userId: 1,
        email: "supervisor@example.com",
        role: "supervisor",
      });

      const response = await request(app)
        .get("/api/agent/generate")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(403);
      expect(response.body).toHaveProperty("error", "Forbidden");
    });

    it("should return a member for agent", async () => {
      const token = generateToken({
        userId: 1,
        email: "agent@example.com",
        role: "agent",
      });

      const mockMember = {
        id: "GAME123",
        phone: "6281234567890",
        status: "churn_risk",
        badge: "reguler",
        last_deposit_date: new Date("2024-10-01"),
        last_deposit_amount: 50000,
      };

      (pool.execute as jest.Mock).mockResolvedValueOnce([[mockMember]]);

      const response = await request(app)
        .get("/api/agent/generate")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("success", true);
      expect(response.body.member).toMatchObject({
        id: "GAME123",
        phone: "628123-XXXX-7890", // Masked
        status: "churn_risk",
      });
    });
  });

  describe("POST /api/agent/follow-up", () => {
    const agentToken = generateToken({
      userId: 1,
      email: "agent@example.com",
      role: "agent",
    });

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("Case 1: Member Not Active", async () => {
      // Mock database insert for follow-up
      (pool.execute as jest.Mock).mockResolvedValueOnce([{ insertId: 1 }]);

      const response = await request(app)
        .post("/api/agent/follow-up")
        .set("Authorization", `Bearer ${agentToken}`)
        .send({
          member_id: "GAME123",
          is_active: false,
          responded: null,
          has_complaint: null,
          complaint_text: null,
          follow_up_scheduled: null,
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        success: true,
        message: "Follow-up submitted successfully",
        follow_up_id: 1,
      });

      // Verify database was called with correct parameters
      expect(pool.execute).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining([
          1, // agent_id
          "GAME123", // member_id
          false, // is_active
          null, // responded
          null, // has_complaint
          null, // complaint_text
          null, // follow_up_scheduled
        ])
      );
    });

    it("Case 2: Active but Not Responding", async () => {
      (pool.execute as jest.Mock).mockResolvedValueOnce([{ insertId: 2 }]);

      const response = await request(app)
        .post("/api/agent/follow-up")
        .set("Authorization", `Bearer ${agentToken}`)
        .send({
          member_id: "GAME456",
          is_active: true,
          responded: false,
          has_complaint: null,
          complaint_text: null,
          follow_up_scheduled: null,
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        success: true,
        message: "Follow-up submitted successfully",
        follow_up_id: 2,
      });

      expect(pool.execute).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining([
          1, // agent_id
          "GAME456", // member_id
          true, // is_active
          false, // responded
          null, // has_complaint
          null, // complaint_text
          null, // follow_up_scheduled
        ])
      );
    });

    it("Case 3: Active, Responding, Has Complaint", async () => {
      (pool.execute as jest.Mock).mockResolvedValueOnce([{ insertId: 3 }]);

      const response = await request(app)
        .post("/api/agent/follow-up")
        .set("Authorization", `Bearer ${agentToken}`)
        .send({
          member_id: "GAME789",
          is_active: true,
          responded: true,
          has_complaint: true,
          complaint_text: "Unable to deposit, payment gateway error",
          follow_up_scheduled: null,
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        success: true,
        message: "Follow-up submitted successfully",
        follow_up_id: 3,
      });

      expect(pool.execute).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining([
          1, // agent_id
          "GAME789", // member_id
          true, // is_active
          true, // responded
          true, // has_complaint
          "Unable to deposit, payment gateway error", // complaint_text
          null, // follow_up_scheduled
        ])
      );
    });

    it("Case 4: Active, Responding, Complaint, Follow-up Scheduled", async () => {
      (pool.execute as jest.Mock).mockResolvedValueOnce([{ insertId: 4 }]);

      const followUpDate = "2024-11-15T10:00:00.000Z";

      const response = await request(app)
        .post("/api/agent/follow-up")
        .set("Authorization", `Bearer ${agentToken}`)
        .send({
          member_id: "GAME999",
          is_active: true,
          responded: true,
          has_complaint: true,
          complaint_text:
            "Account verification issues, needs technical support",
          follow_up_scheduled: followUpDate,
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        success: true,
        message: "Follow-up submitted successfully",
        follow_up_id: 4,
      });

      expect(pool.execute).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining([
          1, // agent_id
          "GAME999", // member_id
          true, // is_active
          true, // responded
          true, // has_complaint
          "Account verification issues, needs technical support", // complaint_text
          expect.any(Date), // follow_up_scheduled (converted to Date object)
        ])
      );
    });

    it("should require authentication", async () => {
      const response = await request(app).post("/api/agent/follow-up").send({
        member_id: "GAME123",
        is_active: false,
      });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty("error", "No token provided");
    });

    it("should require agent role", async () => {
      const supervisorToken = generateToken({
        userId: 2,
        email: "supervisor@example.com",
        role: "supervisor",
      });

      const response = await request(app)
        .post("/api/agent/follow-up")
        .set("Authorization", `Bearer ${supervisorToken}`)
        .send({
          member_id: "GAME123",
          is_active: false,
        });

      expect(response.status).toBe(403);
      expect(response.body).toHaveProperty("error", "Forbidden");
    });

    it("should handle database errors gracefully", async () => {
      (pool.execute as jest.Mock).mockRejectedValueOnce(
        new Error("Database connection failed")
      );

      const response = await request(app)
        .post("/api/agent/follow-up")
        .set("Authorization", `Bearer ${agentToken}`)
        .send({
          member_id: "GAME123",
          is_active: true,
          responded: true,
          has_complaint: false,
          complaint_text: null,
          follow_up_scheduled: null,
        });

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty("error", "Internal server error");
    });
  });

  describe("Full Validation Flow", () => {
    it("should validate a report correctly", async () => {
      const agentToken = generateToken({
        userId: 1,
        email: "agent@example.com",
        role: "agent",
      });

      const supervisorToken = generateToken({
        userId: 2,
        email: "supervisor@example.com",
        role: "supervisor",
      });

      const today = new Date().toISOString().split("T")[0];

      // Step 1: Agent submits report
      (pool.execute as jest.Mock).mockResolvedValueOnce([{ insertId: 1 }]);

      const reportResponse = await request(app)
        .post("/api/agent/reports")
        .set("Authorization", `Bearer ${agentToken}`)
        .send({
          member_id: "GAME123",
          transaction_date: today,
          amount: 100000,
        });

      expect(reportResponse.status).toBe(201);
      expect(reportResponse.body).toHaveProperty("success", true);

      // Step 2: Supervisor validates reports
      const mockReport = {
        id: 1,
        agent_id: 1,
        member_id: "GAME123",
        transaction_date: today,
        amount: 100000,
        status: "today",
        error_reason: null,
        reported_date: today,
      };

      const mockMasterTx = {
        id: 1,
        member_id: "GAME123",
        amount: 100000,
        transaction_date: today,
        quota: 1,
        used: 0,
        uploaded_by: 2,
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

      (pool.execute as jest.Mock)
        .mockResolvedValueOnce([[mockReport]]) // Get pending reports
        .mockResolvedValueOnce([[mockMasterTx]]) // Find master transaction
        .mockResolvedValueOnce([[{ status: "valid" }]]); // Re-fetch report status

      (pool.getConnection as jest.Mock).mockResolvedValue(mockConnection);

      const validateResponse = await request(app)
        .get("/api/reports/validate")
        .set("Authorization", `Bearer ${supervisorToken}`);

      expect(validateResponse.status).toBe(200);
      expect(validateResponse.body).toHaveProperty("success", true);
      expect(validateResponse.body.result).toHaveProperty("validated");
    });
  });

  describe("GET /health", () => {
    it("should return healthy status when database is connected", async () => {
      (pool.query as jest.Mock).mockResolvedValueOnce([[]]);

      const response = await request(app).get("/health");

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        status: "healthy",
        database: "connected",
      });
    });

    it("should return unhealthy status when database is disconnected", async () => {
      (pool.query as jest.Mock).mockRejectedValueOnce(
        new Error("Connection failed")
      );

      const response = await request(app).get("/health");

      expect(response.status).toBe(503);
      expect(response.body).toMatchObject({
        status: "unhealthy",
        database: "disconnected",
      });
    });
  });
});
