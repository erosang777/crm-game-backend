import { hashPassword, comparePassword } from "../../src/utils/password";
import { generateToken, verifyToken } from "../../src/utils/jwt";

describe("Password Utilities", () => {
  describe("hashPassword", () => {
    it("should hash a password", async () => {
      const password = "testPassword123";
      const hash = await hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it("should generate different hashes for the same password", async () => {
      const password = "testPassword123";
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });
  });

  describe("comparePassword", () => {
    it("should return true for matching password", async () => {
      const password = "testPassword123";
      const hash = await hashPassword(password);
      const isMatch = await comparePassword(password, hash);

      expect(isMatch).toBe(true);
    });

    it("should return false for non-matching password", async () => {
      const password = "testPassword123";
      const wrongPassword = "wrongPassword456";
      const hash = await hashPassword(password);
      const isMatch = await comparePassword(wrongPassword, hash);

      expect(isMatch).toBe(false);
    });
  });
});

describe("JWT Utilities", () => {
  describe("generateToken", () => {
    it("should generate a valid JWT token", () => {
      const payload = {
        userId: 1,
        email: "test@example.com",
        role: "agent",
      };

      const token = generateToken(payload);

      expect(token).toBeDefined();
      expect(typeof token).toBe("string");
      expect(token.split(".")).toHaveLength(3); // JWT has 3 parts
    });
  });

  describe("verifyToken", () => {
    it("should verify a valid token and return payload", () => {
      const payload = {
        userId: 1,
        email: "test@example.com",
        role: "agent",
      };

      const token = generateToken(payload);
      const decoded = verifyToken(token);

      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.email).toBe(payload.email);
      expect(decoded.role).toBe(payload.role);
    });

    it("should throw error for invalid token", () => {
      const invalidToken = "invalid.token.here";

      expect(() => verifyToken(invalidToken)).toThrow(
        "Invalid or expired token"
      );
    });

    it("should throw error for malformed token", () => {
      const malformedToken = "notavalidjwttoken";

      expect(() => verifyToken(malformedToken)).toThrow(
        "Invalid or expired token"
      );
    });
  });
});
