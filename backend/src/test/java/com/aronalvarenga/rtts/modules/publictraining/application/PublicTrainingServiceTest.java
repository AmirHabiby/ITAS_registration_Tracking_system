package com.aronalvarenga.rtts.modules.publictraining.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.aronalvarenga.rtts.modules.publictraining.domain.PublicTrainingEnrollmentRepository;
import com.aronalvarenga.rtts.modules.publictraining.domain.PublicTrainingMaterialProgress;
import com.aronalvarenga.rtts.modules.publictraining.domain.PublicTrainingMaterialProgressRepository;
import com.aronalvarenga.rtts.modules.trainings.application.TrainingService;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingMaterial;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingMaterialRepository;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class PublicTrainingServiceTest {

    @Mock
    private TrainingService trainingService;

    @Mock
    private TrainingRepository trainingRepository;

    @Mock
    private PublicTrainingEnrollmentRepository enrollmentRepository;

    @Mock
    private TrainingMaterialRepository trainingMaterialRepository;

    @Mock
    private PublicTrainingMaterialProgressRepository materialProgressRepository;

    private PublicTrainingService service;

    @BeforeEach
    void setUp() {
        service = new PublicTrainingService(
            trainingService,
            trainingRepository,
            enrollmentRepository,
            trainingMaterialRepository,
            materialProgressRepository);
    }

    @Test
    void returnsProgressAndUnlocksNextWeekAfterAllMaterialsAreComplete() {
        UUID traineeId = UUID.randomUUID();
        UUID trainingId = UUID.randomUUID();
        UUID firstMaterialId = UUID.randomUUID();
        TrainingMaterial firstWeekMaterial = material(trainingId, firstMaterialId, 1);
        TrainingMaterial secondWeekMaterial = material(trainingId, UUID.randomUUID(), 2);
        when(enrollmentRepository.existsByPublicTraineeIdAndTrainingId(traineeId, trainingId)).thenReturn(true);
        when(trainingMaterialRepository.findByTrainingIdOrderByWeekNumberAscCreatedAtAsc(trainingId))
            .thenReturn(List.of(firstWeekMaterial, secondWeekMaterial));
        when(materialProgressRepository.findByPublicTraineeIdAndTrainingId(traineeId, trainingId))
            .thenReturn(List.of(new PublicTrainingMaterialProgress(traineeId, trainingId, firstMaterialId)));

        var progress = service.getMaterialProgress(traineeId, trainingId);

        assertEquals(1, progress.completedCount());
        assertEquals(2, progress.totalCount());
        assertEquals(50, progress.percentage());
        assertEquals(true, progress.weeks().get(0).unlocked());
        assertEquals(true, progress.weeks().get(0).materialsCompleted());
        assertEquals(true, progress.weeks().get(1).unlocked());
        assertEquals(false, progress.weeks().get(1).materialsCompleted());
    }

    @Test
    void doesNotListMaterialsFromLockedWeeks() {
        UUID traineeId = UUID.randomUUID();
        UUID trainingId = UUID.randomUUID();
        TrainingMaterial firstWeekMaterial = material(trainingId, UUID.randomUUID(), 1);
        TrainingMaterial secondWeekMaterial = material(trainingId, UUID.randomUUID(), 2);
        when(enrollmentRepository.existsByPublicTraineeIdAndTrainingId(traineeId, trainingId)).thenReturn(true);
        when(trainingMaterialRepository.findByTrainingIdOrderByWeekNumberAscCreatedAtAsc(trainingId))
            .thenReturn(List.of(firstWeekMaterial, secondWeekMaterial));
        when(materialProgressRepository.findByPublicTraineeIdAndTrainingId(traineeId, trainingId))
            .thenReturn(List.of());

        assertEquals(List.of(firstWeekMaterial), service.listMaterials(traineeId, trainingId));
    }

    @Test
    void rejectsProgressAndMaterialAccessWithoutEnrollment() {
        UUID traineeId = UUID.randomUUID();
        UUID trainingId = UUID.randomUUID();
        when(enrollmentRepository.existsByPublicTraineeIdAndTrainingId(traineeId, trainingId)).thenReturn(false);

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.getMaterialProgress(traineeId, trainingId));

        assertEquals(403, exception.getStatusCode().value());
        org.mockito.Mockito.verifyNoInteractions(trainingMaterialRepository, materialProgressRepository);
    }

    @Test
    void recordsCompletionForAnUnlockedMaterial() {
        UUID traineeId = UUID.randomUUID();
        UUID trainingId = UUID.randomUUID();
        UUID materialId = UUID.randomUUID();
        TrainingMaterial material = material(trainingId, materialId, 1);
        when(enrollmentRepository.existsByPublicTraineeIdAndTrainingId(traineeId, trainingId)).thenReturn(true);
        when(trainingMaterialRepository.findById(materialId)).thenReturn(Optional.of(material));
        when(trainingMaterialRepository.findByTrainingIdOrderByWeekNumberAscCreatedAtAsc(trainingId))
            .thenReturn(List.of(material));
        doReturn(
            List.of(),
            List.of(new PublicTrainingMaterialProgress(traineeId, trainingId, materialId)))
            .when(materialProgressRepository)
            .findByPublicTraineeIdAndTrainingId(traineeId, trainingId);
        when(materialProgressRepository.existsByPublicTraineeIdAndMaterialId(traineeId, materialId))
            .thenReturn(false);

        var progress = service.completeMaterial(traineeId, trainingId, materialId);

        verify(materialProgressRepository).save(any(PublicTrainingMaterialProgress.class));
        assertEquals(List.of(materialId), progress.completedMaterialIds());
        assertEquals(100, progress.percentage());
    }

    private TrainingMaterial material(UUID trainingId, UUID materialId, int weekNumber) {
        TrainingMaterial material = new TrainingMaterial(
            trainingId,
            null,
            "Week " + weekNumber,
            null,
            "document",
            "https://example.test/material",
            null,
            null,
            weekNumber);
        material.setId(materialId);
        return material;
    }
}
