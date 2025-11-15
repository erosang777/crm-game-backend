import { Request, Response } from "express";
import { findUserByEmail } from "../models/user";
import { comparePassword } from "../utils/password";
import { generateToken } from "../utils/jwt";

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // Find user by email only
    const user = await findUserByEmail(email);

    if (!user) {
      res.status(401).json({
        error: "Invalid credentials",
        message: "Email or password is incorrect",
      });
      return;
    }
    // Verify password
    const isPasswordValid = await comparePassword(password, user.password_hash);

    if (!isPasswordValid) {
      res.status(401).json({
        error: "Invalid credentials",
        message: "Email or password is incorrect",
      });
      return;
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
