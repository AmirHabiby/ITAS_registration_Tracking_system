package com.aronalvarenga.rtts.modules.publictraining.domain;

import com.aronalvarenga.rtts.shared.domain.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "public_training_material_progress",
    uniqueConstraints = @UniqueConstraint(
        name = "uq_public_training_material_progress",
        columnNames = {"public_trainee_id", "material_id"}))
public class PublicTrainingMaterialProgress extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "public_trainee_id", nullable = false)
    private UUID publicTraineeId;

    @Column(name = "training_id", nullable = false)
    private UUID trainingId;

    @Column(name = "material_id", nullable = false)
    private UUID materialId;

    @Column(name = "completed_at", nullable = false)
    private Instant completedAt;

    protected PublicTrainingMaterialProgress() {
    }

    public PublicTrainingMaterialProgress(UUID publicTraineeId, UUID trainingId, UUID materialId) {
        this.publicTraineeId = publicTraineeId;
        this.trainingId = trainingId;
        this.materialId = materialId;
        this.completedAt = Instant.now();
    }

    public UUID getMaterialId() {
        return materialId;
    }
}
