-- Member Configuration Table
-- Stores rules for auto-assignment of status and badge based on monthly deposits
USE crm_game;

-- Member Configuration (Status & Badge Rules)
CREATE TABLE IF NOT EXISTS member_config (
    id INT PRIMARY KEY AUTO_INCREMENT,
    config_type ENUM('status', 'badge') NOT NULL,
    value ENUM(
        'new',
        'active',
        'churn_risk',
        'inactive',
        'vip',
        'premium',
        'reguler',
        'berisiko'
    ) NOT NULL,
    min_amount BIGINT NOT NULL DEFAULT 0,
    max_amount BIGINT NULL,
    description VARCHAR(255) NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_config_type (config_type)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Insert default status rules
INSERT INTO
    member_config (
        config_type,
        value,
        min_amount,
        max_amount,
        description
    )
VALUES
    -- Status Rules
    (
        'status',
        'inactive',
        0,
        0,
        'No deposit in last month'
    ),
    (
        'status',
        'new',
        1,
        5000000,
        'New member with first deposit'
    ),
    (
        'status',
        'churn_risk',
        1,
        10000000,
        'Low deposit, risk of churning'
    ),
    (
        'status',
        'active',
        10000001,
        NULL,
        'Active member with good deposits'
    ),
    -- Badge Rules  
    (
        'badge',
        'berisiko',
        0,
        5000000,
        'High risk, low deposit'
    ),
    (
        'badge',
        'reguler',
        5000001,
        20000000,
        'Regular member'
    ),
    (
        'badge',
        'premium',
        20000001,
        50000000,
        'Premium member'
    ),
    (
        'badge',
        'vip',
        50000001,
        NULL,
        'VIP member with high deposits'
    );

COMMIT;