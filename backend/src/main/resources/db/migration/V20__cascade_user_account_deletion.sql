ALTER TABLE representative_profiles
    DROP CONSTRAINT representative_profiles_user_id_fkey,
    ADD CONSTRAINT fk_representative_profiles_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE delegator_profiles
    DROP CONSTRAINT delegator_profiles_user_id_fkey,
    ADD CONSTRAINT fk_delegator_profiles_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE training_institute_profiles
    DROP CONSTRAINT training_institute_profiles_user_id_fkey,
    ADD CONSTRAINT fk_training_institute_profiles_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE firm_admin_profiles
    DROP CONSTRAINT firm_admin_profiles_user_id_fkey,
    ADD CONSTRAINT fk_firm_admin_profiles_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE trainings
    DROP CONSTRAINT trainings_training_institute_profile_id_fkey,
    ADD CONSTRAINT fk_trainings_institute_profile
        FOREIGN KEY (training_institute_profile_id)
        REFERENCES training_institute_profiles(id) ON DELETE CASCADE;

ALTER TABLE training_requests
    DROP CONSTRAINT training_requests_representative_id_fkey,
    DROP CONSTRAINT training_requests_approved_by_delegator_id_fkey,
    DROP CONSTRAINT training_requests_rejected_by_delegator_id_fkey,
    ADD CONSTRAINT fk_training_requests_representative
        FOREIGN KEY (representative_id) REFERENCES representative_profiles(id) ON DELETE CASCADE,
    ADD CONSTRAINT fk_training_requests_approved_by_delegator
        FOREIGN KEY (approved_by_delegator_id) REFERENCES delegator_profiles(id) ON DELETE SET NULL,
    ADD CONSTRAINT fk_training_requests_rejected_by_delegator
        FOREIGN KEY (rejected_by_delegator_id) REFERENCES delegator_profiles(id) ON DELETE SET NULL;

ALTER TABLE training_enrollments
    DROP CONSTRAINT training_enrollments_representative_id_fkey,
    ADD CONSTRAINT fk_training_enrollments_representative
        FOREIGN KEY (representative_id) REFERENCES representative_profiles(id) ON DELETE CASCADE;

ALTER TABLE agent_delegations
    DROP CONSTRAINT agent_delegations_representative_profile_id_fkey,
    DROP CONSTRAINT agent_delegations_delegator_profile_id_fkey,
    ADD CONSTRAINT fk_agent_delegations_representative
        FOREIGN KEY (representative_profile_id) REFERENCES representative_profiles(id) ON DELETE CASCADE,
    ADD CONSTRAINT fk_agent_delegations_delegator
        FOREIGN KEY (delegator_profile_id) REFERENCES delegator_profiles(id) ON DELETE CASCADE;

ALTER TABLE firm_delegations
    DROP CONSTRAINT firm_delegations_delegator_profile_id_fkey,
    ADD CONSTRAINT fk_firm_delegations_delegator
        FOREIGN KEY (delegator_profile_id) REFERENCES delegator_profiles(id) ON DELETE CASCADE;

ALTER TABLE firm_agent_assignments
    DROP CONSTRAINT firm_agent_assignments_representative_profile_id_fkey,
    DROP CONSTRAINT firm_agent_assignments_assigned_by_user_id_fkey,
    ALTER COLUMN assigned_by_user_id DROP NOT NULL,
    ADD CONSTRAINT fk_firm_agent_assignments_representative
        FOREIGN KEY (representative_profile_id) REFERENCES representative_profiles(id) ON DELETE CASCADE,
    ADD CONSTRAINT fk_firm_agent_assignments_assigned_by
        FOREIGN KEY (assigned_by_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE representative_training_material_progress
    DROP CONSTRAINT representative_training_material_progres_representative_id_fkey,
    ADD CONSTRAINT fk_representative_training_material_progress_representative
        FOREIGN KEY (representative_id) REFERENCES representative_profiles(id) ON DELETE CASCADE;

ALTER TABLE audit_logs
    DROP CONSTRAINT audit_logs_actor_user_id_fkey,
    ADD CONSTRAINT fk_audit_logs_actor
        FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE assessment_results
    DROP CONSTRAINT assessment_results_submitted_by_user_id_fkey,
    ALTER COLUMN submitted_by_user_id DROP NOT NULL,
    ADD CONSTRAINT fk_assessment_results_submitted_by
        FOREIGN KEY (submitted_by_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE training_materials
    DROP CONSTRAINT training_materials_uploaded_by_user_id_fkey,
    ALTER COLUMN uploaded_by_user_id DROP NOT NULL,
    ADD CONSTRAINT fk_training_materials_uploaded_by
        FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE online_assessments
    DROP CONSTRAINT online_assessments_created_by_user_id_fkey,
    ALTER COLUMN created_by_user_id DROP NOT NULL,
    ADD CONSTRAINT fk_online_assessments_created_by
        FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE online_assessment_question_grades
    DROP CONSTRAINT online_assessment_question_grades_grader_user_id_fkey,
    ALTER COLUMN grader_user_id DROP NOT NULL,
    ADD CONSTRAINT fk_online_assessment_question_grades_grader
        FOREIGN KEY (grader_user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE online_assessment_result_releases
    DROP CONSTRAINT online_assessment_result_releases_released_by_user_id_fkey,
    ALTER COLUMN released_by_user_id DROP NOT NULL,
    ADD CONSTRAINT fk_online_assessment_result_releases_released_by
        FOREIGN KEY (released_by_user_id) REFERENCES users(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION prevent_assessment_history_mutation() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'DELETE' AND current_setting('app.training_deletion', true) = 'true' THEN
        RETURN OLD;
    END IF;
    IF TG_OP = 'UPDATE' AND current_setting('app.user_deletion', true) = 'true' THEN
        RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Assessment grading and release history is immutable'
        USING ERRCODE = '55000';
END;
$$ LANGUAGE plpgsql;
