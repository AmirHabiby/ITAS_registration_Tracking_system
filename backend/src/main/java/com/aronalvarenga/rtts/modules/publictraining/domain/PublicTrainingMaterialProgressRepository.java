package com.aronalvarenga.rtts.modules.publictraining.domain;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PublicTrainingMaterialProgressRepository
    extends JpaRepository<PublicTrainingMaterialProgress, UUID> {

    List<PublicTrainingMaterialProgress> findByPublicTraineeIdAndTrainingId(
        UUID publicTraineeId,
        UUID trainingId);

    boolean existsByPublicTraineeIdAndMaterialId(UUID publicTraineeId, UUID materialId);
}
