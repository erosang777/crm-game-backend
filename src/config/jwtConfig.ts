import dotenv from "dotenv";

dotenv.config();

export const jwtConfig = {
  secret: process.env.JWT_SECRET || "your_strong_secret_here",
  expiresIn: parseInt(process.env.JWT_EXPIRES_IN || "86400"), // 24 hours in seconds
};
