# 📚 API Documentation with Swagger

This project includes comprehensive API documentation using **Swagger/OpenAPI 3.0** specification.

## 🌐 Access Swagger UI

Once the server is running, access the interactive API documentation at:

```
http://localhost:3000/api-docs
```

## 📖 Features

### Interactive Documentation

- **Try it out**: Test endpoints directly from the browser
- **Request/Response examples**: See sample payloads and responses
- **Authentication**: Built-in JWT bearer token authentication
- **Schema validation**: View request/response data structures

### Organized Endpoints

The API is organized into the following tags:

1. **Authentication** - Login endpoint
2. **Agent** - Agent-specific operations (member generation, follow-ups, reports, performance)
3. **Reports** - Report validation operations (Admin/Supervisor only)
4. **Upload** - CSV file upload endpoints (Admin/Supervisor only)

## 🔐 Authentication in Swagger

### Step 1: Login

1. Navigate to `/api-docs`
2. Find the **Authentication** section
3. Click on `POST /api/auth/login`
4. Click **"Try it out"**
5. Enter credentials:
   ```json
   {
     "email": "agent@crm.com",
     "password": "password123",
     "role": "agent"
   }
   ```
6. Click **"Execute"**
7. Copy the `token` from the response

### Step 2: Authorize

1. Scroll to the top of the page
2. Click the **"Authorize"** button (green lock icon)
3. In the "Value" field, enter: `Bearer YOUR_TOKEN_HERE`
   - Example: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
4. Click **"Authorize"**
5. Click **"Close"**

Now all authenticated endpoints will include your JWT token automatically!

## 📋 Example Workflows

### Agent Workflow

1. **Login** (`POST /api/auth/login`)

   ```json
   {
     "email": "agent@crm.com",
     "password": "password123",
     "role": "agent"
   }
   ```

2. **Generate Member** (`GET /api/agent/generate`)

   - No request body required
   - Returns a random member for follow-up

3. **Submit Follow-Up** (`POST /api/agent/follow-up`)

   ```json
   {
     "memberId": 1,
     "complaint": "Unable to make deposit"
   }
   ```

4. **Submit Report** (`POST /api/agent/reports`)

   ```json
   {
     "userId": "USER12345",
     "transactionId": "TRX67890",
     "amount": 100000
   }
   ```

5. **Check Performance** (`GET /api/agent/performance`)
   - No request body required
   - Returns accuracy and statistics

### Admin/Supervisor Workflow

1. **Login** (`POST /api/auth/login`)

   ```json
   {
     "email": "admin@crm.com",
     "password": "password123",
     "role": "admin"
   }
   ```

2. **Upload Members CSV** (`POST /api/upload/members`)

   - Select a CSV file with columns: `user_id,phone_number,last_deposit_date`
   - Click "Execute"

3. **Upload Transactions CSV** (`POST /api/upload/transactions`)

   - Select a CSV file with columns: `user_id,transaction_id,amount,quota`
   - Click "Execute"

4. **Validate Reports** (`GET /api/reports/validate`)
   - No request body required
   - Validates all pending reports against master list

## 🛠️ Technical Details

### Configuration

The Swagger configuration is located in:

```
src/config/swagger.ts
```

Key settings:

- **OpenAPI Version**: 3.0.0
- **Servers**:
  - Development: `http://localhost:3000`
  - Production: `https://api.crmgame.com`
- **Security**: JWT Bearer authentication

### Documentation Format

API documentation is written using **JSDoc** comments with `@swagger` annotations in route files:

```typescript
/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: User login
 *     description: Authenticate user with email, password, and role
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 */
```

### Schemas

Common data models are defined in `swagger.ts` under `components/schemas`:

- `User`
- `Member`
- `Report`
- `FollowUp`
- `Error`
- `Success`

## 📄 Export Swagger Specification

### JSON Format

Access the raw OpenAPI specification in JSON format:

```
http://localhost:3000/api-docs.json
```

This is useful for:

- Importing into API testing tools (Postman, Insomnia)
- Generating client SDKs
- CI/CD integration
- External documentation tools

### Import to Postman

1. Open Postman
2. Click **"Import"**
3. Select **"Link"**
4. Enter: `http://localhost:3000/api-docs.json`
5. Click **"Continue"** → **"Import"**

All endpoints will be imported with examples!

### Import to Insomnia

1. Open Insomnia
2. Click **"Import/Export"** → **"Import Data"**
3. Select **"From URL"**
4. Enter: `http://localhost:3000/api-docs.json`
5. Click **"Fetch and Import"**

## 🎨 Customization

### Change Theme

Edit `src/app.ts` to customize Swagger UI:

```typescript
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "CRM Game API Documentation",
    customfavIcon: "/path/to/favicon.ico",
    swaggerOptions: {
      persistAuthorization: true, // Keep auth token on refresh
    },
  })
);
```

### Add New Endpoint Documentation

1. Open the route file (e.g., `src/routes/agentRoutes.ts`)
2. Add JSDoc comment above the route:
   ```typescript
   /**
    * @swagger
    * /api/your/endpoint:
    *   get:
    *     summary: Your endpoint summary
    *     tags: [YourTag]
    *     responses:
    *       200:
    *         description: Success
    */
   router.get("/endpoint", handler);
   ```
3. Restart the server
4. Check `/api-docs` - your endpoint appears automatically!

## 🔍 Troubleshooting

### Swagger UI Not Loading

**Problem**: `/api-docs` returns 404

**Solution**:

```bash
# Ensure Swagger packages are installed
npm install swagger-ui-express swagger-jsdoc
npm install --save-dev @types/swagger-ui-express @types/swagger-jsdoc

# Rebuild
npm run build
```

### No Endpoints Showing

**Problem**: Swagger UI loads but shows no endpoints

**Solution**: Check route file paths in `src/config/swagger.ts`:

```typescript
apis: ["./src/routes/*.ts"], // Correct path
```

If running compiled code:

```typescript
apis: ["./dist/routes/*.js"], // For production
```

### Authentication Not Working

**Problem**: 401 Unauthorized even with token

**Solution**:

1. Ensure token format is: `Bearer YOUR_TOKEN` (with "Bearer " prefix)
2. Check token hasn't expired (24 hour default)
3. Verify JWT_SECRET matches between login and verification

## 📊 Response Status Codes

All endpoints follow standard HTTP status codes:

- **200 OK**: Request successful
- **201 Created**: Resource created successfully
- **400 Bad Request**: Validation error or missing required fields
- **401 Unauthorized**: Missing or invalid JWT token
- **403 Forbidden**: Insufficient permissions for role
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Server error

## 🚀 Production Deployment

### Disable Swagger in Production (Optional)

To disable Swagger in production for security:

```typescript
// src/app.ts
if (process.env.NODE_ENV !== "production") {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}
```

### Protect with Authentication

Add middleware to require authentication:

```typescript
app.use(
  "/api-docs",
  authMiddleware,
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec)
);
```

## 📚 Additional Resources

- [Swagger UI Documentation](https://swagger.io/docs/open-source-tools/swagger-ui/)
- [OpenAPI Specification](https://swagger.io/specification/)
- [Swagger Editor](https://editor.swagger.io/) - Online editor for testing specs

---

**Happy API Testing! 🎉**
