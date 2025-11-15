import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "CRM Game Backend API",
      version: "1.0.0",
      description: "API documentation for Online Game CRM Application",
      contact: {
        name: "API Support",
        email: "support@crmgame.com",
      },
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Development server",
      },
      {
        url: "https://api.crmgame.com",
        description: "Production server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter JWT token obtained from /api/auth/login",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            user_id: {
              type: "integer",
              description: "User ID",
            },
            email: {
              type: "string",
              format: "email",
              description: "User email",
            },
            name: {
              type: "string",
              description: "User full name",
            },
            role: {
              type: "string",
              enum: ["agent", "supervisor", "admin", "investor"],
              description: "User role",
            },
            created_at: {
              type: "string",
              format: "date-time",
              description: "Creation timestamp",
            },
          },
        },
        Member: {
          type: "object",
          properties: {
            member_id: {
              type: "integer",
              description: "Member ID",
            },
            user_id: {
              type: "string",
              description: "Game user ID",
            },
            phone_number: {
              type: "string",
              description: "Phone number",
            },
            status: {
              type: "string",
              enum: ["new", "active", "churn_risk", "inactive"],
              description: "Member status",
            },
            last_deposit_date: {
              type: "string",
              format: "date",
              description: "Last deposit date",
            },
            created_at: {
              type: "string",
              format: "date-time",
            },
          },
        },
        Report: {
          type: "object",
          properties: {
            report_id: {
              type: "integer",
              description: "Report ID",
            },
            agent_id: {
              type: "integer",
              description: "Agent user ID",
            },
            user_id: {
              type: "string",
              description: "Game user ID",
            },
            transaction_id: {
              type: "string",
              description: "Transaction ID",
            },
            amount: {
              type: "number",
              format: "decimal",
              description: "Transaction amount",
            },
            status: {
              type: "string",
              enum: ["valid", "invalid"],
              description: "Validation status",
            },
            remarks: {
              type: "string",
              description: "Validation remarks",
            },
            created_at: {
              type: "string",
              format: "date-time",
            },
          },
        },
        FollowUp: {
          type: "object",
          properties: {
            followup_id: {
              type: "integer",
              description: "Follow-up ID",
            },
            agent_id: {
              type: "integer",
              description: "Agent user ID",
            },
            member_id: {
              type: "integer",
              description: "Member ID",
            },
            complaint: {
              type: "string",
              description: "Complaint details",
            },
            created_at: {
              type: "string",
              format: "date-time",
            },
          },
        },
        Error: {
          type: "object",
          properties: {
            error: {
              type: "string",
              description: "Error message",
            },
          },
        },
        Success: {
          type: "object",
          properties: {
            message: {
              type: "string",
              description: "Success message",
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ["./src/routes/*.ts"], // Path to the API routes
};

export const swaggerSpec = swaggerJsdoc(options);
