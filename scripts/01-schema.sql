-- CRM Game Database Schema
-- MySQL 8.0+
USE crm_game;

-- Drop tables if they exist (for clean re-creation)
DROP TABLE IF EXISTS follow_ups;

DROP TABLE IF EXISTS validation_master;

DROP TABLE IF EXISTS reports;

DROP TABLE IF EXISTS members;

DROP TABLE IF EXISTS users;

-- Users (all roles)
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('agent', 'supervisor', 'admin', 'investor') NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Member Database
CREATE TABLE members (
    id VARCHAR(50) PRIMARY KEY,
    -- e.g., GAME123
    phone VARCHAR(15) NOT NULL UNIQUE,
    -- e.g., 6281234567890
    last_deposit_date DATE NULL,
    last_deposit_amount BIGINT NULL,
    status ENUM('new', 'active', 'churn_risk', 'inactive') DEFAULT 'new',
    badge ENUM('vip', 'premium', 'reguler', 'berisiko') DEFAULT 'berisiko',
    total_deposit_last_month BIGINT DEFAULT 0,
    INDEX idx_phone (phone),
    INDEX idx_status (status),
    INDEX idx_last_deposit (last_deposit_date)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Agent Reports
CREATE TABLE reports (
    id INT PRIMARY KEY AUTO_INCREMENT,
    agent_id INT NOT NULL,
    member_id VARCHAR(50) NOT NULL,
    transaction_date DATE NOT NULL,
    amount BIGINT NOT NULL,
    status ENUM('today', 'pending', 'valid', 'error') DEFAULT 'today',
    error_reason VARCHAR(255) NULL,
    reported_date DATE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    INDEX idx_agent (agent_id),
    INDEX idx_member (member_id),
    INDEX idx_status (status),
    INDEX idx_transaction_date (transaction_date),
    INDEX idx_created_at (created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Master Transaction Data (Daily Upload)
CREATE TABLE validation_master (
    id INT PRIMARY KEY AUTO_INCREMENT,
    member_id VARCHAR(50) NOT NULL,
    amount BIGINT NOT NULL,
    transaction_date DATE NOT NULL,
    quota INT NOT NULL DEFAULT 1,
    -- Number of occurrences
    used INT NOT NULL DEFAULT 0,
    -- Already reported
    uploaded_by INT NOT NULL,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    UNIQUE KEY unique_trans (member_id, transaction_date, amount),
    INDEX idx_member_date (member_id, transaction_date),
    INDEX idx_uploaded_by (uploaded_by)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Agent Follow-ups
CREATE TABLE follow_ups (
    id INT PRIMARY KEY AUTO_INCREMENT,
    agent_id INT NOT NULL,
    member_id VARCHAR(50) NOT NULL,
    is_active TINYINT(1) NOT NULL,
    responded TINYINT(1) NULL,
    has_complaint TINYINT(1) NULL,
    complaint_text TEXT NULL,
    follow_up_scheduled DATETIME NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    INDEX idx_agent (agent_id),
    INDEX idx_member (member_id),
    INDEX idx_created_at (created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Insert sample users (passwords are hashed with bcrypt)
-- Default password for all: "password123"
-- Hash generated with bcrypt cost factor 12
INSERT INTO
    users (name, email, password_hash, role)
VALUES
    (
        'Admin User',
        'admin@crm.com',
        '$2b$12$86RvmQHpvvQAM7oXL5hKV.tqee0I.xLZj5zZUnQbfkH7CVjh4WYES',
        'admin'
    ),
    (
        'Supervisor User',
        'supervisor@crm.com',
        '$2b$12$86RvmQHpvvQAM7oXL5hKV.tqee0I.xLZj5zZUnQbfkH7CVjh4WYES',
        'supervisor'
    ),
    (
        'Agent User',
        'agent@crm.com',
        '$2b$12$86RvmQHpvvQAM7oXL5hKV.tqee0I.xLZj5zZUnQbfkH7CVjh4WYES',
        'agent'
    ),
    (
        'Investor User',
        'investor@crm.com',
        '$2b$12$86RvmQHpvvQAM7oXL5hKV.tqee0I.xLZj5zZUnQbfkH7CVjh4WYES',
        'investor'
    );

-- Insert sample members
INSERT INTO
    members (
        id,
        phone,
        last_deposit_date,
        last_deposit_amount,
        status,
        badge,
        total_deposit_last_month
    )
VALUES
    (
        'GAME001',
        '6281234567890',
        '2024-11-01',
        100000,
        'active',
        'reguler',
        500000
    ),
    (
        'GAME002',
        '6281234567891',
        '2024-10-15',
        50000,
        'churn_risk',
        'reguler',
        200000
    ),
    (
        'GAME003',
        '6281234567892',
        '2024-08-01',
        200000,
        'inactive',
        'berisiko',
        0
    ),
    (
        'GAME004',
        '6281234567893',
        '2024-10-30',
        1000000,
        'active',
        'premium',
        5000000
    ),
    (
        'GAME005',
        '6281234567894',
        NULL,
        NULL,
        'new',
        'berisiko',
        0
    );

COMMIT;