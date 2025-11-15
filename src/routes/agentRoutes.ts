import { Router } from "express";
import multer from "multer";
import path from "path";
import {
  generateMember,
  submitFollowUp,
  submitReport,
  updateReport,
  calculateAgentPerformance,
  getAgentReports,
  getScheduledFollowUps,
} from "../controllers/agentController";
import { getAgentDashboardStats } from "../controllers/dashboardController";
import { authMiddleware } from "../middleware/authMiddleware";
import { checkRole } from "../middleware/checkRoleMiddleware";
import {
  validate,
  followUpSchema,
  reportSchema,
} from "../middleware/validationMiddleware";

const router = Router();

// Configure multer for proof file upload
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, process.env.UPLOAD_DIR || "uploads/");
  },
  filename: (req, file, cb) => {
    const memberId = req.body.member_id || "unknown";
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const filename = `${memberId}_${timestamp}${ext}`;
    cb(null, filename);
  },
});

const proofUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only images (JPEG, PNG) and PDF files are allowed"));
    }
  },
});

// All agent routes require authentication and agent role
router.use(authMiddleware);
router.use(checkRole(["agent"]));

/**
 * @swagger
 * /api/agent/dashboard/stats:
 *   get:
 *     summary: Get agent dashboard statistics
 *     description: Returns dashboard statistics for the authenticated agent including today's stats, monthly performance, and targets
 *     tags: [Agent]
 *     responses:
 *       200:
 *         description: Dashboard statistics retrieved successfully
 *       500:
 *         description: Server error
 */
router.get("/dashboard/stats", getAgentDashboardStats);

/**
 * @swagger
 * /api/agent/generate:
 *   get:
 *     summary: Generate a member for follow-up
 *     description: Randomly selects a member for the agent to follow up with based on status priority
 *     tags: [Agent]
 *     responses:
 *       200:
 *         description: Member generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 member:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       example: GAME123
 *                     phone:
 *                       type: string
 *                       example: "628123-XXXX-7890"
 *                       description: Masked phone number
 *                     status:
 *                       type: string
 *                       enum: [new, active, churn_risk, inactive]
 *                       example: churn_risk
 *                     badge:
 *                       type: string
 *                       example: reguler
 *                     last_deposit_date:
 *                       type: string
 *                       format: date
 *                       example: "2024-10-01"
 *                     last_deposit_amount:
 *                       type: number
 *                       example: 50000
 *       404:
 *         description: No members available
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: No members available
 *                 message:
 *                   type: string
 *                   example: No members found that need follow-up at this time
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/generate", generateMember);

/**
 * @swagger
 * /api/agent/follow-up:
 *   post:
 *     summary: Submit a follow-up report
 *     description: Submit a follow-up report with member interaction details
 *     tags: [Agent]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - member_id
 *               - is_active
 *             properties:
 *               member_id:
 *                 type: string
 *                 example: GAME123
 *                 description: Game member ID
 *               is_active:
 *                 type: boolean
 *                 example: true
 *                 description: Whether member is active
 *               responded:
 *                 type: boolean
 *                 nullable: true
 *                 example: true
 *                 description: Whether member responded to contact
 *               has_complaint:
 *                 type: boolean
 *                 nullable: true
 *                 example: true
 *                 description: Whether member has a complaint
 *               complaint_text:
 *                 type: string
 *                 nullable: true
 *                 example: Unable to deposit, payment gateway error
 *                 description: Details of the complaint
 *               follow_up_scheduled:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *                 example: "2024-11-15T10:00:00.000Z"
 *                 description: Scheduled follow-up date/time
 *     responses:
 *       201:
 *         description: Follow-up submitted successfully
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
 *                   example: Follow-up submitted successfully
 *                 follow_up_id:
 *                   type: integer
 *                   example: 1
 *       400:
 *         description: Validation error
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
router.post("/follow-up", validate(followUpSchema), submitFollowUp);

/**
 * @swagger
 * /api/agent/reports:
 *   post:
 *     summary: Submit a transaction report
 *     description: Submit a transaction report for validation
 *     tags: [Agent]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - member_id
 *               - transaction_date
 *               - amount
 *             properties:
 *               member_id:
 *                 type: string
 *                 example: GAME123
 *                 description: Game member ID
 *               transaction_date:
 *                 type: string
 *                 format: date
 *                 example: "2024-11-07"
 *                 description: Transaction date
 *               amount:
 *                 type: number
 *                 format: decimal
 *                 example: 100000
 *                 description: Transaction amount
 *     responses:
 *       201:
 *         description: Report submitted successfully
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
 *                   example: Report submitted successfully
 *                 report_id:
 *                   type: integer
 *                   example: 1
 *                 status:
 *                   type: string
 *                   example: today
 *       400:
 *         description: Validation error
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
router.post(
  "/reports",
  proofUpload.single("proof_file"),
  validate(reportSchema),
  submitReport
);

/**
 * @swagger
 * /api/agent/reports/:id:
 *   put:
 *     summary: Update/resubmit a report
 *     description: Update an existing report (typically used to resubmit error reports)
 *     tags: [Agent]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Report ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - member_id
 *               - transaction_date
 *               - amount
 *             properties:
 *               member_id:
 *                 type: string
 *               transaction_date:
 *                 type: string
 *                 format: date
 *               amount:
 *                 type: number
 *               proof_file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Report updated successfully
 *       404:
 *         description: Report not found or unauthorized
 */
router.put(
  "/reports/:id",
  proofUpload.single("proof_file"),
  validate(reportSchema),
  updateReport
);

/**
 * @swagger
 * /api/agent/performance:
 *   get:
 *     summary: Get agent performance metrics
 *     description: Retrieve performance metrics for the authenticated agent including accuracy and statistics
 *     tags: [Agent]
 *     parameters:
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         required: false
 *         description: Filter by month (1-12). If not provided, returns all-time performance.
 *         example: 11
 *     responses:
 *       200:
 *         description: Performance metrics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 performance:
 *                   type: object
 *                   properties:
 *                     unique_ids_valid:
 *                       type: integer
 *                       example: 30
 *                       description: Count of unique valid member IDs
 *                     total_value_valid:
 *                       type: number
 *                       format: decimal
 *                       example: 5000000.00
 *                       description: Total value of valid transactions
 *                     total_reports:
 *                       type: integer
 *                       example: 50
 *                       description: Total number of reports submitted
 *                     valid_reports:
 *                       type: integer
 *                       example: 45
 *                       description: Number of valid reports
 *                     error_reports:
 *                       type: integer
 *                       example: 5
 *                       description: Number of invalid/error reports
 *                     accuracy_rate:
 *                       type: string
 *                       example: "90.00%"
 *                       description: Accuracy percentage
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/performance", calculateAgentPerformance);

/**
 * @swagger
 * /api/agent/my-reports:
 *   get:
 *     summary: Get agent's own reports
 *     description: Retrieve list of reports submitted by the authenticated agent
 *     tags: [Agent]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Maximum number of reports to return
 *     responses:
 *       200:
 *         description: Reports retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 reports:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       report_id:
 *                         type: integer
 *                       member_id:
 *                         type: string
 *                       transaction_date:
 *                         type: string
 *                         format: date
 *                       amount:
 *                         type: number
 *                       reported_date:
 *                         type: string
 *                         format: date
 *                       status:
 *                         type: string
 *                       created_at:
 *                         type: string
 *                         format: date-time
 */
router.get("/my-reports", getAgentReports);

/**
 * @swagger
 * /api/agent/follow-ups/scheduled:
 *   get:
 *     summary: Get scheduled follow-ups
 *     description: Retrieve list of follow-ups scheduled for future contact
 *     tags: [Agent]
 *     responses:
 *       200:
 *         description: Follow-ups retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 followUps:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       member_id:
 *                         type: string
 *                       phone:
 *                         type: string
 *                       is_active:
 *                         type: boolean
 *                       responded:
 *                         type: boolean
 *                       has_complaint:
 *                         type: boolean
 *                       complaint_text:
 *                         type: string
 *                       follow_up_scheduled:
 *                         type: string
 *                         format: date-time
 *                       created_at:
 *                         type: string
 *                         format: date-time
 */
router.get("/follow-ups/scheduled", getScheduledFollowUps);

export default router;
