CREATE TABLE training_institute_session_practice_questions (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES training_institute_sessions(id) ON DELETE CASCADE,
    material_id UUID REFERENCES training_institute_session_materials(id) ON DELETE SET NULL,
    training_id UUID NOT NULL REFERENCES trainings(id) ON DELETE CASCADE,
    question_number INTEGER NOT NULL,
    question_text TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_option VARCHAR(10) NOT NULL DEFAULT 'A',
    hint TEXT,
    explanation TEXT,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_session_practice_questions_session_id ON training_institute_session_practice_questions(session_id);
CREATE INDEX idx_session_practice_questions_training_id ON training_institute_session_practice_questions(training_id);
CREATE INDEX idx_session_practice_questions_published ON training_institute_session_practice_questions(published);

