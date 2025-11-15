// Jest setup file
// This file runs before each test suite

// Set test environment variables
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_secret_key_for_testing";
process.env.JWT_EXPIRES_IN = "3600";
process.env.DB_HOST = "localhost";
process.env.DB_USER = "test_user";
process.env.DB_PASSWORD = "test_password";
process.env.DB_NAME = "crm_game_test";
process.env.DB_PORT = "3306";
