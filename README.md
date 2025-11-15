# CRM Game Backend

Complete backend application for Online Game Customer Relationship Management (CRM) system.

## 🚀 Features

- **Multi-role Authentication**: Support for Agent, Supervisor, Admin, and Investor roles
- **Transaction Validation**: Robust daily transaction validation against master list
- **Member Management**: Track and classify game members
- **Follow-up System**: Agent follow-up tracking for member retention
- **Report Generation**: Performance metrics and validation reports
- **File Upload**: CSV upload for members and transactions
- **API Documentation**: Interactive Swagger/OpenAPI documentation

## 📋 Tech Stack

- **Backend**: Node.js, Express.js
- **Language**: TypeScript
- **Database**: MySQL 8.0+
- **Authentication**: JSON Web Tokens (JWT)
- **File Upload**: Multer
- **Password Security**: bcrypt (cost factor: 12)
- **Testing**: Jest, Supertest
- **CSV Parsing**: csv-parse
- **API Documentation**: Swagger/OpenAPI 3.0

## 🏗️ Project Structure

```
crm-game-backend/
├── src/
│   ├── config/              # Database & JWT configuration
│   │   ├── database.ts
│   │   ├── jwtConfig.ts
│   │   └── swagger.ts       # Swagger/OpenAPI config
│   ├── controllers/         # Business logic
│   │   ├── authController.ts
│   │   ├── agentController.ts
│   │   ├── reportController.ts
│   │   └── uploadController.ts
│   ├── models/              # Database models
│   │   ├── user.ts
│   │   ├── member.ts
│   │   ├── report.ts
│   │   ├── validationMaster.ts
│   │   └── followUp.ts
│   ├── routes/              # API endpoints
│   │   ├── authRoutes.ts
│   │   ├── agentRoutes.ts
│   │   ├── reportRoutes.ts
│   │   └── uploadRoutes.ts
│   ├── middleware/          # Auth & validation
│   │   ├── authMiddleware.ts
│   │   ├── checkRoleMiddleware.ts
│   │   └── validationMiddleware.ts
│   ├── utils/               # Helper functions
│   │   ├── jwt.ts
│   │   ├── password.ts
│   │   ├── csvParser.ts
│   │   ├── memberLogic.ts
│   │   └── validation.ts
│   └── app.ts               # Main application
├── tests/
│   ├── unit/                # Unit tests
│   └── integration/         # Integration tests
├── material/                # Reference materials
├── uploads/                 # File upload directory
├── package.json
├── tsconfig.json
└── .env
```

## 🛠️ Installation

### Prerequisites

- Node.js 18+ and npm
- MySQL 8.0+
- Git

**OR** use Docker (recommended for quick setup):

- Docker Desktop 20.10+ or Docker Engine
- Docker Compose 2.0+

### Option 1: Docker Installation (Recommended) 🐳

**Quick start with Docker:**

```bash
# Copy environment file
cp .env.docker .env

# Start all services (API + MySQL + phpMyAdmin)
docker-compose -f docker-compose.dev.yml up -d

# Access the API
# API: http://localhost:3000
# phpMyAdmin: http://localhost:8080
```

That's it! Your backend is running with hot-reload enabled.

📖 See [DOCKER.md](./DOCKER.md) for complete Docker documentation.

### Option 2: Manual Installation

#### Steps

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd crm-game-backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` file with your configuration:

   ```env
   # Database
   DB_HOST=localhost
   DB_USER=crm_user
   DB_PASSWORD=your_secure_password
   DB_NAME=crm_game
   DB_PORT=3306

   # JWT
   JWT_SECRET=your_strong_secret_here
   JWT_EXPIRES_IN=86400

   # Upload
   UPLOAD_DIR=./uploads
   MAX_FILE_SIZE=5242880

   # Server
   PORT=3000
   NODE_ENV=development
   ```

4. **Set up the database**

   ```bash
   # Create database
   mysql -u root -p < scripts/create_database.sql

   # Run migrations
   mysql -u root -p crm_game < scripts/schema.sql
   ```

5. **Build the project**

   ```bash
   npm run build
   ```

6. **Start the server**

   ```bash
   # Development mode with auto-reload
   npm run dev

   # Production mode
   npm start
   ```

## 📊 Database Schema

The application uses 5 main tables:

- **users**: All user roles (agent, supervisor, admin, investor)
- **members**: Game member database
- **reports**: Agent transaction reports
- **validation_master**: Master transaction list for validation
- **follow_ups**: Agent follow-up tracking

See `scripts/schema.sql` for complete schema.

## � API Documentation

**Interactive Swagger Documentation**: [http://localhost:3000/api-docs](http://localhost:3000/api-docs)

Once the server is running, visit the Swagger UI for:

- Interactive API testing
- Complete request/response examples
- Authentication with JWT tokens
- Schema definitions

For detailed Swagger usage, see [SWAGGER.md](./SWAGGER.md)

## �🔌 API Endpoints

### Authentication

#### `POST /api/auth/login`

Login with email, password, and role.

**Request:**

```json
{
  "email": "agent@example.com",
  "password": "password123",
  "role": "agent"
}
```

**Response:**

```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "Agent Name",
    "email": "agent@example.com",
    "role": "agent"
  }
}
```

### Agent Operations

All agent endpoints require `Authorization: Bearer <token>` header with agent role.

#### `GET /api/agent/generate`

Generate a member for follow-up.

**Response:**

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

#### `POST /api/agent/follow-up`

Submit a follow-up report.

**Request:**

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

#### `POST /api/agent/reports`

Submit a transaction report.

**Request:**

```json
{
  "member_id": "GAME123",
  "transaction_date": "2024-11-02",
  "amount": 100000
}
```

**Response:**

```json
{
  "success": true,
  "message": "Report submitted successfully",
  "report_id": 1,
  "status": "today"
}
```

#### `GET /api/agent/performance`

Get agent performance metrics.

**Query Parameters:**

- `month` (optional): Month number (1-12)

**Response:**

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

### Upload Operations

Requires admin or supervisor role.

#### `POST /api/upload/members`

Upload members CSV file.

**Form Data:**

- `file`: CSV file

**CSV Format:**

```csv
id,phone,last_deposit_date,last_deposit_amount,status,badge,total_deposit_last_month
GAME123,6281234567890,2024-10-01,50000,active,reguler,500000
```

#### `POST /api/upload/transactions`

Upload master transaction list CSV.

**Form Data:**

- `file`: CSV file

**CSV Format:**

```csv
member_id,amount,transaction_date
GAME123,100000,2024-11-02
GAME456,50000,2024-11-02
```

### Report Validation

Requires admin or supervisor role.

#### `GET /api/reports/validate`

Validate all pending reports.

**Response:**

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

### Health Check

#### `GET /health`

Check server and database status.

**Response:**

```json
{
  "status": "healthy",
  "timestamp": "2024-11-02T10:00:00.000Z",
  "database": "connected"
}
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests only
npm run test:integration

# Run tests in watch mode
npm run test:watch
```

## 🔒 Security Features

- **Password Hashing**: bcrypt with cost factor 12
- **JWT Authentication**: Secure token-based authentication
- **Role-Based Access Control**: Strict role checking on all protected routes
- **SQL Injection Prevention**: Parameterized queries only
- **Input Validation**: Joi schema validation on all inputs
- **File Upload Restrictions**: CSV only, size limits enforced

## 📈 Business Logic

### Transaction Validation

The core validation process:

1. **Report Submission**: Agent submits transaction report with status 'today'
2. **Daily Validation**: Supervisor runs validation batch job
3. **Matching**: System checks if report matches master transaction list
4. **Quota Check**: Verifies quota not exceeded
5. **Status Update**:
   - `valid`: Match found, quota available
   - `error`: No match or quota exceeded
   - `pending`: Transaction date not today

### Member Classification

Members are automatically classified:

- **new**: No deposit history
- **active**: Last deposit < 7 days ago
- **churn_risk**: Last deposit 7-90 days ago
- **inactive**: Last deposit > 90 days ago

### Agent Performance

Metrics calculated:

- Unique IDs Valid: Count of distinct members with valid reports
- Total Value Valid: Sum of all valid transaction amounts
- Accuracy Rate: Valid reports / Total reports

## � Docker Deployment

### Development with Docker

```bash
# Start all services
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f api

# Stop services
docker-compose -f docker-compose.dev.yml down
```

### Production with Docker

```bash
# Build production image
docker build -t crm-game-api:latest .

# Start production services
docker-compose -f docker-compose.prod.yml up -d
```

📖 Complete Docker guide: [DOCKER.md](./DOCKER.md)

## �🐛 Troubleshooting

### Database Connection Issues

**Local Installation:**

```bash
# Test MySQL connection
mysql -u crm_user -p crm_game

# Check MySQL service
# Windows:
net start MySQL80

# Linux/Mac:
sudo systemctl status mysql
```

**Docker:**

```bash
# Check MySQL container
docker-compose -f docker-compose.dev.yml logs mysql

# Access MySQL shell
docker-compose -f docker-compose.dev.yml exec mysql mysql -u crm_user -p
```

### Port Already in Use

**Local:**
Change `PORT` in `.env` file or:

```bash
# Windows:
netstat -ano | findstr :3000

# Linux/Mac:
lsof -i :3000
```

**Docker:**

```bash
# Change port in docker-compose.yml or .env
PORT=3001
```

## 📝 Development

### Adding New Endpoints

1. Create controller in `src/controllers/`
2. Create route in `src/routes/`
3. Add Swagger documentation with JSDoc comments
4. Register route in `src/app.ts`
5. Add validation schema in `src/middleware/validationMiddleware.ts`
6. Write tests in `tests/`
7. Verify endpoint appears in `/api-docs`

### Database Migrations

1. Create SQL file in `scripts/migrations/`
2. Run migration:
   ```bash
   mysql -u crm_user -p crm_game < scripts/migrations/001_your_migration.sql
   ```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📄 License

This project is licensed under the ISC License.

## 👥 Support

For support, email support@example.com or create an issue in the repository.

## 🗺️ Roadmap

- [x] Docker support (dev & prod) ✅
- [ ] Add real-time notifications
- [ ] Implement WebSocket for live updates
- [ ] Add data analytics dashboard
- [ ] Implement automated report scheduling
- [ ] Add email notifications
- [ ] Implement API rate limiting
- [ ] Add Redis caching layer
- [ ] Kubernetes deployment manifests

## 📦 Deployment Options

| Method             | Difficulty      | Setup Time | Best For                       |
| ------------------ | --------------- | ---------- | ------------------------------ |
| **Docker Compose** | ⭐ Easy         | 5 min      | Development, Small deployments |
| **Manual Install** | ⭐⭐ Medium     | 15 min     | Traditional servers            |
| **Docker Swarm**   | ⭐⭐⭐ Advanced | 30 min     | Production clusters            |
| **Kubernetes**     | ⭐⭐⭐⭐ Expert | 1 hour     | Enterprise scale               |

---

**Built with ❤️ for Online Game CRM**
