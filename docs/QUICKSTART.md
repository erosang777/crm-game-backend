# Quick Start Guide

## Prerequisites Check

Before starting, ensure you have:

- ✅ Node.js 18+ (`node --version`)
- ✅ npm 8+ (`npm --version`)
- ✅ MySQL 8.0+ (`mysql --version`)
- ✅ Git (`git --version`)

## Installation Steps

### 1. Install Dependencies

```powershell
npm install
```

This will install:

- Express.js (web framework)
- TypeScript (type safety)
- MySQL2 (database driver)
- bcrypt (password hashing)
- jsonwebtoken (authentication)
- multer (file uploads)
- joi (validation)
- And all dev dependencies

### 2. Configure Environment

Create `.env` file:

```powershell
cp .env.example .env
```

Edit `.env` with your settings:

```env
DB_HOST=localhost
DB_USER=crm_user
DB_PASSWORD=your_password
DB_NAME=crm_game
DB_PORT=3306

JWT_SECRET=your_secret_key_change_this
JWT_EXPIRES_IN=86400

PORT=3000
NODE_ENV=development
```

### 3. Setup Database

**Option A: Using MySQL Command Line**

```powershell
# Login to MySQL
mysql -u root -p

# Create database and user
source scripts/create_database.sql
source scripts/schema.sql
exit
```

**Option B: Using MySQL Workbench**

1. Open MySQL Workbench
2. Connect to your local MySQL instance
3. Open and execute `scripts/create_database.sql`
4. Open and execute `scripts/schema.sql`

### 4. Build and Run

**Development Mode (with auto-reload):**

```powershell
npm run dev
```

**Production Mode:**

```powershell
npm run build
npm start
```

### 5. Verify Installation

Check health endpoint:

```powershell
curl http://localhost:3000/health
```

Or open in browser: http://localhost:3000/health

Expected response:

```json
{
  "status": "healthy",
  "timestamp": "2024-11-02T10:00:00.000Z",
  "database": "connected"
}
```

## Test Login

Default credentials (sample users):

**Admin:**

- Email: `admin@crm.com`
- Password: `password123`
- Role: `admin`

**Supervisor:**

- Email: `supervisor@crm.com`
- Password: `password123`
- Role: `supervisor`

**Agent:**

- Email: `agent@crm.com`
- Password: `password123`
- Role: `agent`

**Test with cURL:**

```powershell
curl -X POST http://localhost:3000/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"agent@crm.com\",\"password\":\"password123\",\"role\":\"agent\"}'
```

## Directory Structure After Setup

```
crm-game-backend/
├── dist/                    # Compiled JavaScript (after build)
├── node_modules/           # Dependencies
├── scripts/                # Database scripts
│   ├── create_database.sql
│   └── schema.sql
├── src/                    # TypeScript source code
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── app.ts
├── tests/                  # Test files
│   ├── unit/
│   └── integration/
├── uploads/                # File upload directory
├── .env                    # Your environment config
├── .env.example           # Example environment config
├── package.json
└── tsconfig.json
```

## Running Tests

```powershell
# All tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm test -- --coverage
```

## Troubleshooting

### Cannot connect to MySQL

1. Check MySQL is running:

   ```powershell
   net start MySQL80
   ```

2. Verify credentials in `.env` match your MySQL setup

3. Test connection:
   ```powershell
   mysql -u crm_user -p crm_game
   ```

### Port 3000 already in use

Change port in `.env`:

```env
PORT=3001
```

Or find and kill process on port 3000:

```powershell
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### TypeScript errors

Rebuild the project:

```powershell
npm run build
```

### Module not found errors

Reinstall dependencies:

```powershell
rm -r node_modules
rm package-lock.json
npm install
```

## Next Steps

1. 📖 Read the [API Documentation](./API_DOCUMENTATION.md)
2. 🧪 Explore the test files in `tests/`
3. 🔧 Try the API endpoints with Postman or cURL
4. 📊 Check the database structure in MySQL Workbench
5. 💻 Start developing your frontend!

## Common Commands

```powershell
# Development
npm run dev              # Start with hot-reload

# Production
npm run build           # Compile TypeScript
npm start              # Run compiled code

# Testing
npm test               # Run all tests
npm run test:unit      # Unit tests only
npm run test:integration # Integration tests only

# Code Quality
npm run lint           # (if configured)
```

## Getting Help

- 📧 Email: support@example.com
- 🐛 Issues: [GitHub Issues](https://github.com/your-repo/issues)
- 📚 Docs: See README.md and API_DOCUMENTATION.md

---

**You're all set! 🚀**

The backend is now running and ready to handle requests from your frontend application.
