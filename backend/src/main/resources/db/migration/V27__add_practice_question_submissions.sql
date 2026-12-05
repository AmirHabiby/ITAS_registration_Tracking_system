DROP TABLE IF EXISTS training_institute_session_practice_submissions CASCADE;

CREATE TABLE training_institute_session_practice_submissions (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES training_institute_sessions(id) ON DELETE CASCADE,
    training_id UUID NOT NULL REFERENCES trainings(id) ON DELETE CASCADE,
    representative_id UUID NOT NULL REFERENCES representative_profiles(id) ON DELETE CASCADE,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    percentage INTEGER NOT NULL,
    submitted_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_practice_submissions_session_id ON training_institute_session_practice_submissions(session_id);
CREATE INDEX idx_practice_submissions_training_id ON training_institute_session_practice_submissions(training_id);
CREATE INDEX idx_practice_submissions_rep_id ON training_institute_session_practice_submissions(representative_id);
