import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware";
import { checkRole } from "../middleware/checkRoleMiddleware";
import {
  getAdminDashboardStats,
  getAdminReports,
  getAdminAgents,
} from "../controllers/dashboardController";
import {
  getAllUsers,
  getAllMembers,
  getDatabaseAnalysis,
  getAgentReportsDetailed,
  getAuditLog,
  exportData,
  createUser,
  updateUser,
  deleteUser,
  getMemberConfiguration,
  updateMemberConfiguration,
  refreshAllMemberStats,
} from "../controllers/adminController";

const router = Router();

/**
 * @swagger
 * /api/admin/dashboard/stats:
 *   get:
 *     summary: Get admin/supervisor dashboard statistics
 *     description: Returns comprehensive dashboard stats including system metrics, KPIs, member distribution, and alerts
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 stats:
 *                   type: object
 *                   properties:
 *                     system:
 *                       type: object
 *                       properties:
 *                         total_members:
 *                           type: integer
 *                         total_agents:
 *                           type: integer
 *                         total_supervisors:
 *                           type: integer
 *                         total_database:
 *                           type: integer
 *                     kpi:
 *                       type: object
 *                       properties:
 *                         unique_id:
 *                           type: integer
 *                         total_value:
 *                           type: number
 *                         churn_rate:
 *                           type: number
 *                         retention:
 *                           type: number
 *                     alerts:
 *                       type: array
 *                       items:
 *                         type: string
 *                     member_distribution:
 *                       type: object
 *                       properties:
 *                         active:
 *                           type: integer
 *                         churn_risk:
 *                           type: integer
 *                         inactive:
 *                           type: integer
 *                         new:
 *                           type: integer
 *                     database_usage:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                         active:
 *                           type: integer
 *                         inactive:
 *                           type: integer
 *                         quota:
 *                           type: integer
 *                         remaining:
 *                           type: integer
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin/Supervisor only
 *       500:
 *         description: Server error
 */
router.get(
  "/dashboard/stats",
  authMiddleware,
  checkRole(["admin", "supervisor"]),
  getAdminDashboardStats
);

/**
 * @swagger
 * /api/admin/reports:
 *   get:
 *     summary: Get all reports (admin/supervisor)
 *     description: Returns list of all agent reports with agent details
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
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
 *                   example: true
 *                 reports:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       agent_id:
 *                         type: integer
 *                       agent_name:
 *                         type: string
 *                       agent_email:
 *                         type: string
 *                       member_id:
 *                         type: string
 *                       transaction_date:
 *                         type: string
 *                         format: date
 *                       amount:
 *                         type: number
 *                       status:
 *                         type: string
 *                         enum: [today, pending, valid, error]
 *                       error_reason:
 *                         type: string
 *                       reported_date:
 *                         type: string
 *                         format: date
 *                       created_at:
 *                         type: string
 *                         format: date-time
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin/Supervisor only
 *       500:
 *         description: Server error
 */
router.get(
  "/reports",
  authMiddleware,
  checkRole(["admin", "supervisor"]),
  getAdminReports
);

/**
 * @swagger
 * /api/admin/agents:
 *   get:
 *     summary: Get all agents with performance metrics
 *     description: Returns list of all agents with their performance statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Agents retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 agents:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       name:
 *                         type: string
 *                       email:
 *                         type: string
 *                       role:
 *                         type: string
 *                       unique_ids_valid:
 *                         type: integer
 *                       total_value_valid:
 *                         type: number
 *                       total_reports:
 *                         type: integer
 *                       valid_reports:
 *                         type: integer
 *                       error_reports:
 *                         type: integer
 *                       accuracy_rate:
 *                         type: string
 *                       target_unique_id:
 *                         type: integer
 *                       target_value:
 *                         type: number
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin/Supervisor only
 *       500:
 *         description: Server error
 */
router.get(
  "/agents",
  authMiddleware,
  checkRole(["admin", "supervisor"]),
  getAdminAgents
);

// User Management
router.get("/users", authMiddleware, checkRole(["admin"]), getAllUsers);

router.post("/users", authMiddleware, checkRole(["admin"]), createUser);

router.put("/users/:id", authMiddleware, checkRole(["admin"]), updateUser);

router.delete("/users/:id", authMiddleware, checkRole(["admin"]), deleteUser);

// Member Management
router.get(
  "/members",
  authMiddleware,
  checkRole(["admin", "supervisor"]),
  getAllMembers
);

// Database Analysis
router.get(
  "/database-analysis",
  authMiddleware,
  checkRole(["admin", "supervisor"]),
  getDatabaseAnalysis
);

// Agent Reports Detailed
router.get(
  "/agent-reports",
  authMiddleware,
  checkRole(["admin", "supervisor"]),
  getAgentReportsDetailed
);

// Audit Log
router.get(
  "/audit-log",
  authMiddleware,
  checkRole(["admin", "supervisor"]),
  getAuditLog
);

// Export Data
router.get(
  "/export",
  authMiddleware,
  checkRole(["admin", "supervisor"]),
  exportData
);

// Member Configuration Management
router.get(
  "/member-config",
  authMiddleware,
  checkRole(["admin"]),
  getMemberConfiguration
);

router.put(
  "/member-config/:id",
  authMiddleware,
  checkRole(["admin"]),
  updateMemberConfiguration
);

// Refresh Member Stats
router.post(
  "/refresh-member-stats",
  authMiddleware,
  checkRole(["admin"]),
  refreshAllMemberStats
);

export default router;
