# API Documentation

## Base URL

```
http://localhost:3000/api
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

---

## Endpoints

### Authentication

#### Login

```http
POST /api/auth/login
```

**Request Body:**

```json
{
  "email": "string",
  "password": "string",
  "role": "agent" | "supervisor" | "admin" | "investor"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "User Name",
    "email": "user@example.com",
    "role": "agent"
  }
}
```

**Error Responses:**

- `400`: Validation failed
- `401`: Invalid credentials

---

### Agent Operations

**Required Role:** `agent`

#### Generate Member for Follow-up

```http
GET /api/agent/generate
```

**Success Response (200):**

```json
{
  "success": true,
  "member": {
    "id": "GAME123",
    "phone": "628123-XXXX-7890",
    "status": "churn_risk",
    "badge": "reguler",
    "last_deposit_date": "2024-10-01",
    "last_deposit_amount": 50000
  }
}
```

**Error Responses:**

- `401`: Unauthorized
- `403`: Forbidden (not an agent)
- `404`: No members available

---

#### Submit Follow-up Report

```http
POST /api/agent/follow-up
```

**Request Body:**

```json
{
  "member_id": "string",
  "is_active": boolean,
  "responded": boolean | null,
  "has_complaint": boolean | null,
  "complaint_text": "string" | null,
  "follow_up_scheduled": "ISO8601 datetime" | null
}
```

**Example:**

```json
{
  "member_id": "GAME123",
  "is_active": true,
  "responded": true,
  "has_complaint": false,
  "complaint_text": null,
  "follow_up_scheduled": "2024-11-10T10:00:00Z"
}
```

**Success Response (201):**

```json
{
  "success": true,
  "message": "Follow-up submitted successfully",
  "follow_up_id": 1
}
```

---

#### Submit Transaction Report

```http
POST /api/agent/reports
```

**Request Body:**

```json
{
  "member_id": "string",
  "transaction_date": "YYYY-MM-DD",
  "amount": number (> 0)
}
```

**Example:**

```json
{
  "member_id": "GAME123",
  "transaction_date": "2024-11-02",
  "amount": 100000
}
```

**Success Response (201):**

```json
{
  "success": true,
  "message": "Report submitted successfully",
  "report_id": 1,
  "status": "today"
}
```

**Error Responses:**

- `400`: Validation failed

---

#### Get Agent Performance

```http
GET /api/agent/performance?month=11
```

**Query Parameters:**

- `month` (optional): Month number (1-12)

**Success Response (200):**

```json
{
  "success": true,
  "performance": {
    "unique_ids_valid": 25,
    "total_value_valid": 5000000,
    "total_reports": 30,
    "valid_reports": 25,
    "error_reports": 5,
    "accuracy_rate": "83.33%"
  }
}
```

---

### Upload Operations

**Required Roles:** `admin`, `supervisor`

#### Upload Members CSV

```http
POST /api/upload/members
```

**Content-Type:** `multipart/form-data`

**Form Data:**

- `file`: CSV file

**CSV Format:**

```csv
id,phone,last_deposit_date,last_deposit_amount,status,badge,total_deposit_last_month
GAME123,6281234567890,2024-10-01,50000,active,reguler,500000
GAME456,6281234567891,2024-10-15,100000,churn_risk,premium,1000000
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Members uploaded successfully",
  "stats": {
    "total": 100,
    "inserted": 100,
    "updated": 0
  }
}
```

**Error Responses:**

- `400`: No file uploaded or invalid file
- `401`: Unauthorized
- `403`: Forbidden (not admin/supervisor)

---

#### Upload Transactions CSV

```http
POST /api/upload/transactions
```

**Content-Type:** `multipart/form-data`

**Form Data:**

- `file`: CSV file

**CSV Format:**

```csv
member_id,amount,transaction_date
GAME123,100000,2024-11-02
GAME123,100000,2024-11-02
GAME456,50000,2024-11-02
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Transactions uploaded successfully",
  "stats": {
    "total_rows": 150,
    "unique_transactions": 120,
    "processed": 120
  }
}
```

---

### Report Validation

**Required Roles:** `admin`, `supervisor`

#### Validate Pending Reports

```http
GET /api/reports/validate
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Validation completed",
  "result": {
    "validated": 45,
    "errors": 5,
    "total": 50
  }
}
```

**Validation Rules:**

1. Report transaction_date must be today
2. Transaction must exist in validation_master
3. Quota must not be exceeded
4. If valid: status → `valid`, increment master.used
5. If invalid: status → `error` with error_reason

---

### Health Check

#### Check Server Status

```http
GET /health
```

**Success Response (200):**

```json
{
  "status": "healthy",
  "timestamp": "2024-11-02T10:00:00.000Z",
  "database": "connected"
}
```

**Error Response (503):**

```json
{
  "status": "unhealthy",
  "timestamp": "2024-11-02T10:00:00.000Z",
  "database": "disconnected",
  "error": "Connection failed"
}
```

---

## Error Codes

| Code | Description                          |
| ---- | ------------------------------------ |
| 200  | Success                              |
| 201  | Created                              |
| 400  | Bad Request - Validation failed      |
| 401  | Unauthorized - No/invalid token      |
| 403  | Forbidden - Insufficient permissions |
| 404  | Not Found                            |
| 500  | Internal Server Error                |
| 503  | Service Unavailable                  |

---

## Example Usage

### cURL Examples

**Login:**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "agent@crm.com",
    "password": "password123",
    "role": "agent"
  }'
```

**Generate Member (with token):**

```bash
curl -X GET http://localhost:3000/api/agent/generate \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Submit Report:**

```bash
curl -X POST http://localhost:3000/api/agent/reports \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "member_id": "GAME123",
    "transaction_date": "2024-11-02",
    "amount": 100000
  }'
```

**Upload CSV:**

```bash
curl -X POST http://localhost:3000/api/upload/members \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -F "file=@members.csv"
```

### JavaScript/Fetch Examples

**Login:**

```javascript
const response = await fetch("http://localhost:3000/api/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: "agent@crm.com",
    password: "password123",
    role: "agent",
  }),
});

const data = await response.json();
const token = data.token;
```

**Authenticated Request:**

```javascript
const response = await fetch("http://localhost:3000/api/agent/generate", {
  headers: { Authorization: `Bearer ${token}` },
});

const member = await response.json();
```

---

## Rate Limiting

Currently no rate limiting is implemented. This will be added in future versions.

---

## Postman Collection

Import the Postman collection for easy testing:
[Download Postman Collection](./postman/CRM-Game-Backend.postman_collection.json)
