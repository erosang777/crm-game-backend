import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { validateAllReports } from "../utils/validation";
import fs from "fs";
import path from "path";

/**
 * Validate all pending reports
 * GET /api/reports/validate
 */
export const validateReports = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await validateAllReports();

    res.json({
      success: true,
      message: "Validation completed",
      result: {
        validated: result.validated,
        errors: result.errors,
        total: result.validated + result.errors,
      },
    });
  } catch (error) {
    console.error("Validate reports error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

/**
 * Get proof file for a report
 * GET /api/reports/proof/:filename
 */
export const getProofFile = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { filename } = req.params;

    // Validate filename to prevent directory traversal
    if (
      !filename ||
      filename.includes("..") ||
      filename.includes("/") ||
      filename.includes("\\")
    ) {
      res.status(400).json({ error: "Invalid filename" });
      return;
    }

    const uploadDir = process.env.UPLOAD_DIR || "uploads/";
    const filePath = path.join(uploadDir, filename);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    // Read file and convert to base64
    const fileBuffer = fs.readFileSync(filePath);
    const base64 = fileBuffer.toString("base64");

    // Determine MIME type
    const ext = path.extname(filename).toLowerCase();
    let mimeType = "application/octet-stream";

    if (ext === ".jpg" || ext === ".jpeg") {
      mimeType = "image/jpeg";
    } else if (ext === ".png") {
      mimeType = "image/png";
    } else if (ext === ".pdf") {
      mimeType = "application/pdf";
    }

    res.json({
      success: true,
      filename,
      mimeType,
      data: base64,
    });
  } catch (error) {
    console.error("Get proof file error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};
