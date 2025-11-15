-- Add proof_file column to reports table
USE crm_game;

ALTER TABLE
    reports
ADD
    COLUMN proof_file VARCHAR(255) NULL
AFTER
    error_reason;

COMMIT;