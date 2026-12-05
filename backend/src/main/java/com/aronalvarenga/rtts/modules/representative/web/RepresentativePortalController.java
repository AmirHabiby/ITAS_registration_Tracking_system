package com.aronalvarenga.rtts.modules.representative.web;

import com.aronalvarenga.rtts.identity.domain.UserAccountRepository;
import com.aronalvarenga.rtts.modules.dashboard.application.DashboardService;
import com.aronalvarenga.rtts.modules.representative.application.RepresentativeTrainingMaterialService;
import com.aronalvarenga.rtts.modules.representative.application.RepresentativeTrainingProgress;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import com.aronalvarenga.rtts.modules.requests.application.TrainingRequestService;
import com.aronalvarenga.rtts.modules.requests.domain.TrainingRequestRepository;
import com.aronalvarenga.rtts.modules.requests.web.TrainingRequestMapper;
import com.aronalvarenga.rtts.modules.requests.web.TrainingRequestResponseDto;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.web.InstituteSessionMapper;
import com.aronalvarenga.rtts.modules.traininginstitute.web.InstituteSessionResponseDto;
import com.aronalvarenga.rtts.modules.trainings.application.TrainingService;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingMaterial;
import com.aronalvarenga.rtts.modules.trainings.web.TrainingMapper;
import com.aronalvarenga.rtts.modules.trainings.web.TrainingResponseDto;
import jakarta.validation.Valid;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/representatives/me")
@PreAuthorize("hasAnyRole('SYSTEM_ADMIN','REPRESENTATIVE')")
public class RepresentativePortalController {

    private final TrainingService trainingService;
    private final RepresentativeTrainingMaterialService representativeTrainingMaterialService;
    private final TrainingRequestService trainingRequestService;
    private final DashboardService dashboardService;
    private final UserAccountRepository userAccountRepository;
    private final RepresentativeRepository representativeRepository;
    private final TrainingRequestRepository trainingRequestRepository;
    private final com.aronalvarenga.rtts.modules.enrollments.domain.EnrollmentRepository enrollmentRepository;
    private final InstituteSessionRepository instituteSessionRepository;
    private final com.aronalvarenga.rtts.modules.traininginstitute.application.InstituteSessionService instituteSessionService;

    public RepresentativePortalController(
        TrainingService trainingService,
        RepresentativeTrainingMaterialService representativeTrainingMaterialService,
        TrainingRequestService trainingRequestService,
        DashboardService dashboardService,
        UserAccountRepository userAccountRepository,
        RepresentativeRepository representativeRepository,
        TrainingRequestRepository trainingRequestRepository,
        com.aronalvarenga.rtts.modules.enrollments.domain.EnrollmentRepository enrollmentRepository,
        InstituteSessionRepository instituteSessionRepository,
        com.aronalvarenga.rtts.modules.traininginstitute.application.InstituteSessionService instituteSessionService
    ) {
        this.trainingService = trainingService;
        this.representativeTrainingMaterialService = representativeTrainingMaterialService;
        this.trainingRequestService = trainingRequestService;
        this.dashboardService = dashboardService;
        this.userAccountRepository = userAccountRepository;
        this.representativeRepository = representativeRepository;
        this.trainingRequestRepository = trainingRequestRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.instituteSessionRepository = instituteSessionRepository;
        this.instituteSessionService = instituteSessionService;
    }

    @GetMapping("/trainings")
    public List<TrainingResponseDto> availableTrainings() {
        return trainingService.listAvailable().stream().map(TrainingMapper::toDto).toList();
    }

    @GetMapping("/trainings/{trainingId}/materials")
    public List<RepresentativeTrainingMaterialResponseDto> trainingMaterials(
        @PathVariable UUID trainingId,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = userAccountRepository.findByUsername(jwt.getSubject())
            .map(com.aronalvarenga.rtts.identity.domain.UserAccount::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.UNAUTHORIZED,
                "User not found"));
        UUID representativeId = representativeRepository.findByUserId(userId)
            .map(com.aronalvarenga.rtts.modules.representatives.domain.Representative::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_FOUND,
                "Representative profile not found"));

        return representativeTrainingMaterialService
            .listForApprovedTraining(representativeId, trainingId)
            .stream()
            .map(RepresentativePortalController::toMaterialDto)
            .toList();
    }

    @GetMapping("/trainings/{trainingId}/materials/progress")
    public RepresentativeTrainingProgress trainingMaterialProgress(
        @PathVariable UUID trainingId,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID representativeId = getRepresentativeId(jwt);
        return representativeTrainingMaterialService.getProgress(representativeId, trainingId);
    }

    @PostMapping("/trainings/{trainingId}/materials/{materialId}/complete")
    public RepresentativeTrainingProgress completeTrainingMaterial(
        @PathVariable UUID trainingId,
        @PathVariable UUID materialId,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID representativeId = getRepresentativeId(jwt);
        return representativeTrainingMaterialService.completeMaterial(representativeId, trainingId, materialId);
    }

    @PostMapping("/training-requests")
    public TrainingRequestResponseDto requestTraining(@Valid @RequestBody com.aronalvarenga.rtts.modules.requests.web.TrainingRequestDto request, @AuthenticationPrincipal Jwt jwt) {
        java.util.UUID userId = userAccountRepository.findByUsername(jwt.getSubject())
            .map(com.aronalvarenga.rtts.identity.domain.UserAccount::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED, "User not found"));
        java.util.UUID representativeId = representativeRepository.findByUserId(userId)
            .map(com.aronalvarenga.rtts.modules.representatives.domain.Representative::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Representative profile not found"));
        // Pass the authenticated representative ID, not frontend-provided one
        return TrainingRequestMapper.toDto(trainingRequestService.requestTraining(representativeId, request));
    }

    @GetMapping("/training-requests")
    public List<TrainingRequestResponseDto> myRequests(@AuthenticationPrincipal Jwt jwt) {
        java.util.UUID userId = userAccountRepository.findByUsername(jwt.getSubject())
            .map(com.aronalvarenga.rtts.identity.domain.UserAccount::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED, "User not found"));
        java.util.UUID representativeId = representativeRepository.findByUserId(userId)
            .map(com.aronalvarenga.rtts.modules.representatives.domain.Representative::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Representative profile not found"));
        return trainingRequestRepository.findByRepresentativeIdOrderByRequestedAtDesc(representativeId).stream()
            .map(TrainingRequestMapper::toDto)
            .toList();
    }

    @GetMapping("/results")
    public List<RepresentativeResultResponseDto> results(@AuthenticationPrincipal Jwt jwt) {
        java.util.UUID userId = userAccountRepository.findByUsername(jwt.getSubject())
            .map(com.aronalvarenga.rtts.identity.domain.UserAccount::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED, "User not found"));
        java.util.UUID representativeId = representativeRepository.findByUserId(userId)
            .map(com.aronalvarenga.rtts.modules.representatives.domain.Representative::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Representative profile not found"));
        return enrollmentRepository.findByRepresentativeIdOrderByAssessedAtDesc(representativeId).stream().map(RepresentativeResultMapper::toDto).toList();
    }

    @GetMapping("/sessions")
    public List<InstituteSessionResponseDto> sessions(@AuthenticationPrincipal Jwt jwt) {
        UUID representativeId = getRepresentativeId(jwt);
        Set<UUID> approvedTrainingIds = new HashSet<>();
        trainingRequestRepository.findByRepresentativeIdOrderByRequestedAtDesc(representativeId).stream()
            .filter(r -> r.getStatus() == com.aronalvarenga.rtts.modules.requests.domain.TrainingRequestStatus.APPROVED)
            .map(com.aronalvarenga.rtts.modules.requests.domain.TrainingRequestEntity::getTrainingId)
            .forEach(approvedTrainingIds::add);
        enrollmentRepository.findByRepresentativeIdOrderByAssessedAtDesc(representativeId).stream()
            .map(com.aronalvarenga.rtts.modules.enrollments.domain.Enrollment::getTrainingId)
            .forEach(approvedTrainingIds::add);

        if (approvedTrainingIds.isEmpty()) {
            return Collections.emptyList();
        }
        return instituteSessionRepository.findAllPublishedByTrainingIdIn(new java.util.ArrayList<>(approvedTrainingIds))
            .stream()
            .map(InstituteSessionMapper::toDto)
            .toList();
    }

    @GetMapping("/sessions/{id}/practice-questions")
    public List<com.aronalvarenga.rtts.modules.traininginstitute.web.PracticeQuestionDto> sessionPracticeQuestions(
        @PathVariable UUID id,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID representativeId = getRepresentativeId(jwt);
        return instituteSessionService.getPublishedPracticeQuestions(id);
    }

    @PostMapping("/sessions/{id}/practice-questions/submit")
    public com.aronalvarenga.rtts.modules.traininginstitute.web.PracticeQuestionReportDto submitPracticeQuestions(
        @PathVariable UUID id,
        @Valid @RequestBody com.aronalvarenga.rtts.modules.traininginstitute.web.SubmitPracticeQuestionsRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID representativeId = getRepresentativeId(jwt);
        return instituteSessionService.recordPracticeSubmission(id, representativeId, request);
    }

    @GetMapping("/dashboard")
    public com.aronalvarenga.rtts.modules.dashboard.web.RepresentativeDashboardResponseDto dashboard(@AuthenticationPrincipal Jwt jwt) {
        java.util.UUID userId = userAccountRepository.findByUsername(jwt.getSubject())
            .map(com.aronalvarenga.rtts.identity.domain.UserAccount::getId)
            .orElseThrow();
        return dashboardService.representativeDashboard(userId);
    }

    private UUID getRepresentativeId(Jwt jwt) {
        UUID userId = userAccountRepository.findByUsername(jwt.getSubject())
            .map(com.aronalvarenga.rtts.identity.domain.UserAccount::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.UNAUTHORIZED,
                "User not found"));
        return representativeRepository.findByUserId(userId)
            .map(com.aronalvarenga.rtts.modules.representatives.domain.Representative::getId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_FOUND,
                "Representative profile not found"));
    }

    private static RepresentativeTrainingMaterialResponseDto toMaterialDto(TrainingMaterial material) {
        return new RepresentativeTrainingMaterialResponseDto(
            material.getId(),
            material.getTrainingId(),
            material.getTitle(),
            material.getDescription(),
            material.getMaterialType(),
            material.getFileUrl(),
            material.getFileSizeBytes(),
            material.getWeekNumber());
    }
}
