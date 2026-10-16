ALTER TABLE public_training_enrollments
    ADD CONSTRAINT uq_public_training_enrollment_id_training UNIQUE (id, training_id);

ALTER TABLE online_assessment_attempts
    ALTER COLUMN training_enrollment_id DROP NOT NULL,
    ADD COLUMN public_training_enrollment_id uuid,
    ADD CONSTRAINT ck_online_assessment_attempt_enrollment_type
        CHECK (
            (training_enrollment_id IS NOT NULL AND public_training_enrollment_id IS NULL)
            OR (training_enrollment_id IS NULL AND public_training_enrollment_id IS NOT NULL)
        ),
    ADD CONSTRAINT fk_online_attempt_public_enrollment_training
        FOREIGN KEY (public_training_enrollment_id, training_id)
        REFERENCES public_training_enrollments(id, training_id) ON DELETE CASCADE,
    ADD CONSTRAINT uq_online_assessment_public_attempt_number
        UNIQUE (assessment_id, public_training_enrollment_id, attempt_number);

CREATE UNIQUE INDEX uq_online_assessment_public_active_attempt
    ON online_assessment_attempts (assessment_id, public_training_enrollment_id)
    WHERE status = 'IN_PROGRESS' AND public_training_enrollment_id IS NOT NULL;
