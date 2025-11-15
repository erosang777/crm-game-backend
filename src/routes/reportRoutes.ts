import { Router } from "express";
import { validateReports, getProofFile } from "../controllers/reportController";
import { authMiddleware } from "../middleware/authMiddleware";
import { checkRole } from "../middleware/checkRoleMiddleware";

const router = Router();

// All report routes require authentication
router.use(authMiddleware);

/**
 * @swagger
 * /api/reports/validate:
 *   get:
 *     summary: Validate all pending reports
 *     description: Batch validate all pending reports against master transaction list (Admin and Supervisor only)
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Reports validated successfully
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
 *                   example: Validation completed
 *                 result:
 *                   type: object
 *                   properties:
 *                     validated:
 *                       type: integer
 *                       example: 25
 *                       description: Number of successfully validated reports
 *                     errors:
 *                       type: integer
 *                       example: 3
 *                       description: Number of reports with errors
 *                     total:
 *                       type: integer
 *                       example: 28
 *                       description: Total number of reports processed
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
router.get("/validate", checkRole(["admin", "supervisor"]), validateReports);

/**
 * @swagger
 * /api/reports/proof/{filename}:
 *   get:
 *     summary: Get proof file for a report
 *     description: Retrieve transaction proof file in base64 format (requires authentication)
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: filename
 *         required: true
 *         schema:
 *           type: string
 *         description: The filename of the proof file
 *     responses:
 *       200:
 *         description: File retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 filename:
 *                   type: string
 *                   example: GAME12345_1704067200000.jpg
 *                 mimeType:
 *                   type: string
 *                   example: image/jpeg
 *                 data:
 *                   type: string
 *                   description: Base64 encoded file data
 *       400:
 *         description: Invalid filename
 *       404:
 *         description: File not found
 *       500:
 *         description: Server error
 */
router.get("/proof/:filename", getProofFile);

export default router;
