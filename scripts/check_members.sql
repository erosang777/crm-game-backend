-- Quick check to see if members exist in database
USE crm_game;

-- Only check if table exists, otherwise skip
SET
    @table_exists = (
        SELECT
            COUNT(*)
        FROM
            information_schema.tables
        WHERE
            table_schema = 'crm_game'
            AND table_name = 'members'
    );

-- Check if members table has data (only if table exists)
-- Note: This may fail on first init, which is OK - schema.sql creates the table
SELECT
    COUNT(*) AS total_members,
    SUM(
        CASE
            WHEN status = 'churn_risk' THEN 1
            ELSE 0
        END
    ) AS churn_risk,
    SUM(
        CASE
            WHEN status = 'inactive' THEN 1
            ELSE 0
        END
    ) AS inactive,
    SUM(
        CASE
            WHEN status = 'active' THEN 1
            ELSE 0
        END
    ) AS active,
    SUM(
        CASE
            WHEN status = 'new' THEN 1
            ELSE 0
        END
    ) AS new_members
FROM
    members;

-- Show first 5 members
SELECT
    *
FROM
    members
LIMIT
    5;