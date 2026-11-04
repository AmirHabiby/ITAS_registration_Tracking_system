CREATE TABLE training_institute_sessions (
    id UUID PRIMARY KEY,
    session_number INTEGER NOT NULL,
    training_id UUID NOT NULL REFERENCES trainings(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    session_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    time_zone VARCHAR(60) NOT NULL DEFAULT 'Africa/Addis_Ababa',
    meeting_url VARCHAR(1000) NOT NULL,
    notes TEXT,
    expected_participants INTEGER NOT NULL DEFAULT 45,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
    prepared BOOLEAN NOT NULL DEFAULT TRUE,
    instructor_ready BOOLEAN NOT NULL DEFAULT FALSE,
    instructor_joined BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_institute_sessions_training_id ON training_institute_sessions(training_id);
CREATE INDEX idx_institute_sessions_date ON training_institute_sessions(session_date);
CREATE INDEX idx_institute_sessions_status ON training_institute_sessions(status);

CREATE TABLE training_institute_session_materials (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES training_institute_sessions(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    url VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_session_materials_session_id ON training_institute_session_materials(session_id);

