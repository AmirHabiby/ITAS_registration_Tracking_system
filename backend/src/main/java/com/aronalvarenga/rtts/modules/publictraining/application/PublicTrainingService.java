package com.aronalvarenga.rtts.modules.publictraining.application;

import com.aronalvarenga.rtts.modules.publictraining.domain.PublicTrainingEnrollment;
import com.aronalvarenga.rtts.modules.publictraining.domain.PublicTrainingEnrollmentRepository;
import com.aronalvarenga.rtts.modules.publictraining.domain.PublicTrainingMaterialProgress;
import com.aronalvarenga.rtts.modules.publictraining.domain.PublicTrainingMaterialProgressRepository;
import com.aronalvarenga.rtts.modules.publictraining.web.PublicTrainingProgressDto;
import com.aronalvarenga.rtts.modules.trainings.application.TrainingService;
import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingAccessType;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingMaterial;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingMaterialRepository;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingStatus;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PublicTrainingService {

    private final TrainingService trainingService;
    private final TrainingRepository trainingRepository;
    private final PublicTrainingEnrollmentRepository enrollmentRepository;
    private final TrainingMaterialRepository trainingMaterialRepository;
    private final PublicTrainingMaterialProgressRepository materialProgressRepository;

    public PublicTrainingService(
        TrainingService trainingService,
        TrainingRepository trainingRepository,
        PublicTrainingEnrollmentRepository enrollmentRepository,
        TrainingMaterialRepository trainingMaterialRepository,
        PublicTrainingMaterialProgressRepository materialProgressRepository
    ) {
        this.trainingService = trainingService;
        this.trainingRepository = trainingRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.trainingMaterialRepository = trainingMaterialRepository;
        this.materialProgressRepository = materialProgressRepository;
    }

    @Transactional(readOnly = true)
    public List<Training> listPublicTrainings() {
        return trainingService.listPublic();
    }

    @Transactional(readOnly = true)
    public long countEnrolled(UUID publicTraineeId) {
        return enrollmentRepository.countByPublicTraineeId(publicTraineeId);
    }

    @Transactional(readOnly = true)
    public List<PublicTrainingEnrollment> listEnrollments(UUID publicTraineeId) {
        return enrollmentRepository.findByPublicTraineeId(publicTraineeId);
    }

    @Transactional(readOnly = true)
    public List<TrainingMaterial> listMaterials(UUID publicTraineeId, UUID trainingId) {
        requireEnrollment(publicTraineeId, trainingId);
        Set<Integer> unlockedWeeks = getMaterialProgress(publicTraineeId, trainingId).weeks().stream()
            .filter(week -> week.unlocked())
            .map(week -> week.weekNumber())
            .collect(java.util.stream.Collectors.toSet());
        return trainingMaterialRepository.findByTrainingIdOrderByWeekNumberAscCreatedAtAsc(trainingId).stream()
            .filter(material -> unlockedWeeks.contains(material.getWeekNumber()))
            .toList();
    }

    @Transactional(readOnly = true)
    public PublicTrainingProgressDto getMaterialProgress(UUID publicTraineeId, UUID trainingId) {
        requireEnrollment(publicTraineeId, trainingId);
        List<TrainingMaterial> materials =
            trainingMaterialRepository.findByTrainingIdOrderByWeekNumberAscCreatedAtAsc(trainingId);
        List<UUID> completedMaterialIds = materialProgressRepository
            .findByPublicTraineeIdAndTrainingId(publicTraineeId, trainingId)
            .stream()
            .map(progress -> progress.getMaterialId())
            .toList();
        Set<UUID> completedIds = new HashSet<>(completedMaterialIds);
        int completedCount = (int) materials.stream()
            .filter(material -> completedIds.contains(material.getId()))
            .count();
        int percentage = materials.isEmpty() ? 0 : Math.round(completedCount * 100f / materials.size());

        List<Integer> weekNumbers = materials.stream()
            .map(material -> material.getWeekNumber())
            .distinct()
            .sorted()
            .toList();
        List<PublicTrainingProgressDto.WeekProgress> weeks = new ArrayList<>();
        boolean unlocked = true;
        for (int weekNumber : weekNumbers) {
            List<TrainingMaterial> weekMaterials = materials.stream()
                .filter(material -> material.getWeekNumber() == weekNumber)
                .toList();
            boolean materialsCompleted = !weekMaterials.isEmpty() && weekMaterials.stream()
                .allMatch(material -> completedIds.contains(material.getId()));
            weeks.add(new PublicTrainingProgressDto.WeekProgress(
                weekNumber,
                null,
                null,
                null,
                materialsCompleted,
                false,
                unlocked));
            unlocked = unlocked && materialsCompleted;
        }
        return new PublicTrainingProgressDto(
            completedMaterialIds,
            completedCount,
            materials.size(),
            percentage,
            weeks);
    }

    @Transactional
    public PublicTrainingProgressDto completeMaterial(UUID publicTraineeId, UUID trainingId, UUID materialId) {
        requireEnrollment(publicTraineeId, trainingId);
        TrainingMaterial material = trainingMaterialRepository.findById(materialId)
            .filter(candidate -> trainingId.equals(candidate.getTrainingId()))
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Training material not found for this training"));
        boolean weekUnlocked = getMaterialProgress(publicTraineeId, trainingId).weeks().stream()
            .anyMatch(week -> week.weekNumber() == material.getWeekNumber() && week.unlocked());
        if (!weekUnlocked) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Complete the previous week's materials before accessing this week");
        }
        if (!materialProgressRepository.existsByPublicTraineeIdAndMaterialId(publicTraineeId, materialId)) {
            materialProgressRepository.save(
                new PublicTrainingMaterialProgress(publicTraineeId, trainingId, materialId));
        }
        return getMaterialProgress(publicTraineeId, trainingId);
    }

    @Transactional
    public PublicTrainingEnrollment enroll(UUID publicTraineeId, UUID trainingId) {
        Training training = trainingRepository.findById(trainingId)
            .filter(candidate -> candidate.isActive()
                && candidate.getAccessType() == TrainingAccessType.PUBLIC
                && candidate.getStatus() == TrainingStatus.PUBLISHED)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Public training not found"));

        if (enrollmentRepository.existsByPublicTraineeIdAndTrainingId(publicTraineeId, trainingId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already enrolled in this training");
        }
        if (enrollmentRepository.countByTrainingId(trainingId) >= training.getCapacity()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Training capacity is full");
        }
        return enrollmentRepository.save(new PublicTrainingEnrollment(publicTraineeId, trainingId));
    }

    private void requireEnrollment(UUID publicTraineeId, UUID trainingId) {
        if (!enrollmentRepository.existsByPublicTraineeIdAndTrainingId(publicTraineeId, trainingId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You must be enrolled in this training");
        }
    }
}
