ALTER TABLE online_assessment_attempts
    DROP CONSTRAINT IF EXISTS chk_online_assessment_attempt_status;

ALTER TABLE online_assessment_attempts
    ADD CONSTRAINT chk_online_assessment_attempt_status
    CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'EXPIRED', 'DISQUALIFIED'));
