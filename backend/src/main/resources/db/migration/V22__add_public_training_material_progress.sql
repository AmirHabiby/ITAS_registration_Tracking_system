CREATE TABLE public_training_material_progress (
    id uuid PRIMARY KEY,
    public_trainee_id uuid NOT NULL,
    training_id uuid NOT NULL REFERENCES trainings(id) ON DELETE CASCADE,
    material_id uuid NOT NULL REFERENCES training_materials(id) ON DELETE CASCADE,
    completed_at timestamp NOT NULL,
    created_at timestamp NOT NULL,
    updated_at timestamp NOT NULL,
    CONSTRAINT uq_public_training_material_progress
        UNIQUE (public_trainee_id, material_id)
);

CREATE INDEX idx_public_training_material_progress_training
    ON public_training_material_progress(public_trainee_id, training_id);
