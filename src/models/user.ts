import { RowDataPacket } from "mysql2/promise";
import pool from "../config/database";

export type UserRole = "agent" | "supervisor" | "admin" | "investor";

export interface User extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
}

export const findUserByEmail = async (email: string): Promise<User | null> => {
  const [rows] = await pool.execute<User[]>(
    "SELECT * FROM users WHERE email = ?",
    [email]
  );
  return rows.length > 0 ? rows[0] : null;
};

export const findUserById = async (id: number): Promise<User | null> => {
  const [rows] = await pool.execute<User[]>(
    "SELECT * FROM users WHERE id = ?",
    [id]
  );
  return rows.length > 0 ? rows[0] : null;
};

export const createUser = async (
  name: string,
  email: string,
  passwordHash: string,
  role: UserRole
): Promise<number> => {
  const [result]: any = await pool.execute(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [name, email, passwordHash, role]
  );
  return result.insertId;
};

export const findUserByEmailAndRole = async (
  email: string,
  role: UserRole
): Promise<User | null> => {
  const [rows] = await pool.execute<User[]>(
    "SELECT * FROM users WHERE email = ? AND role = ?",
    [email, role]
  );
  return rows.length > 0 ? rows[0] : null;
};
