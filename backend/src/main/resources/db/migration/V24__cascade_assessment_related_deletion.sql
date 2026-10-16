DO $$
DECLARE
    assessment_child_fk record;
BEGIN
    FOR assessment_child_fk IN
        SELECT
            constraint_row.conrelid::regclass AS child_table,
            constraint_row.conname AS constraint_name,
            pg_get_constraintdef(constraint_row.oid) AS constraint_definition
        FROM pg_constraint constraint_row
        WHERE constraint_row.contype = 'f'
          AND constraint_row.conrelid IN (
              'online_assessment_attempt_answers'::regclass,
              'online_assessment_attempt_question_order'::regclass,
              'online_assessment_attempt_option_order'::regclass,
              'online_assessment_question_grades'::regclass
          )
          AND constraint_row.confrelid IN (
              'online_assessment_questions'::regclass,
              'online_assessment_options'::regclass
          )
          AND constraint_row.confdeltype <> 'c'
    LOOP
        EXECUTE format(
            'ALTER TABLE %s DROP CONSTRAINT %I',
            assessment_child_fk.child_table,
            assessment_child_fk.constraint_name
        );
        EXECUTE format(
            'ALTER TABLE %s ADD CONSTRAINT %I %s ON DELETE CASCADE',
            assessment_child_fk.child_table,
            assessment_child_fk.constraint_name,
            assessment_child_fk.constraint_definition
        );
    END LOOP;
END;
$$;
