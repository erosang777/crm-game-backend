import { Router } from "express";
import multer from "multer";
import {
  uploadMembers,
  uploadTransactions,
} from "../controllers/uploadController";
import { authMiddleware } from "../middleware/authMiddleware";
import { checkRole } from "../middleware/checkRoleMiddleware";

const router = Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, process.env.UPLOAD_DIR || "./uploads");
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + "-" + uniqueSuffix + ".csv");
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || "5242880"), // 5MB default
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "text/csv" || file.originalname.endsWith(".csv")) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV files are allowed"));
    }
  },
});

// All upload routes require authentication and admin/supervisor role
router.use(authMiddleware);
router.use(checkRole(["admin", "supervisor"]));

/**
 * @swagger
 * /api/upload/members:
 *   post:
 *     summary: Upload members CSV file
 *     description: Upload a CSV file containing member data. Updates existing members or creates new ones.
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: CSV file with columns - user_id, phone_number, last_deposit_date
 *     responses:
 *       200:
 *         description: Members uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Members uploaded successfully
 *                 stats:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                       example: 100
 *                       description: Total members in CSV
 *                     inserted:
 *                       type: integer
 *                       example: 80
 *                       description: Members inserted
 *                     updated:
 *                       type: integer
 *                       example: 20
 *                       description: Members updated
 *       400:
 *         description: No file uploaded or invalid CSV format
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - insufficient permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/members", upload.single("file"), uploadMembers);

/**
 * @swagger
 * /api/upload/transactions:
 *   post:
 *     summary: Upload transactions CSV file (master list)
 *     description: Upload a CSV file containing master transaction list for validation purposes
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: CSV file with columns - user_id, transaction_id, amount, quota
 *     responses:
 *       200:
 *         description: Transactions uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Transactions uploaded successfully
 *                 stats:
 *                   type: object
 *                   properties:
 *                     total_rows:
 *                       type: integer
 *                       example: 500
 *                       description: Total rows in CSV
 *                     unique_transactions:
 *                       type: integer
 *                       example: 400
 *                       description: Unique transactions after aggregation
 *                     processed:
 *                       type: integer
 *                       example: 400
 *                       description: Successfully processed transactions
 *       400:
 *         description: No file uploaded or invalid CSV format
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - insufficient permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post("/transactions", upload.single("file"), uploadTransactions);

export default router;
