package com.aronalvarenga.rtts.modules.traininginstitute.web;

import com.aronalvarenga.rtts.identity.domain.UserAccountRepository;
import com.aronalvarenga.rtts.modules.enrollments.application.EnrollmentService;
import com.aronalvarenga.rtts.modules.enrollments.web.EnrollmentMapper;
import com.aronalvarenga.rtts.modules.enrollments.web.EnrollmentResponseDto;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.application.InstituteSessionService;
import com.aronalvarenga.rtts.modules.traininginstitute.application.InstituteTrainingDeletionService;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSession;
import com.aronalvarenga.rtts.modules.trainings.application.TrainingService;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import com.aronalvarenga.rtts.modules.trainings.web.TrainingMapper;
import com.aronalvarenga.rtts.modules.trainings.web.TrainingRequestDto;
import com.aronalvarenga.rtts.modules.trainings.web.TrainingResponseDto;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/institutes/me")
@PreAuthorize("hasAnyRole('SYSTEM_ADMIN','TRAINING_INSTITUTE')")
public class TrainingInstituteController {

    private final TrainingService trainingService;
    private final EnrollmentService enrollmentService;
    private final UserAccountRepository userAccountRepository;
    private final RepresentativeRepository representativeRepository;
    private final TrainingRepository trainingRepository;
    private final InstituteTrainingDeletionService instituteTrainingDeletionService;
    private final InstituteSessionService instituteSessionService;

    public TrainingInstituteController(
        TrainingService trainingService,
        EnrollmentService enrollmentService,
        UserAccountRepository userAccountRepository,
        RepresentativeRepository representativeRepository,
        TrainingRepository trainingRepository,
        InstituteTrainingDeletionService instituteTrainingDeletionService,
        InstituteSessionService instituteSessionService
    ) {
        this.trainingService = trainingService;
        this.enrollmentService = enrollmentService;
        this.userAccountRepository = userAccountRepository;
        this.representativeRepository = representativeRepository;
        this.trainingRepository = trainingRepository;
        this.instituteTrainingDeletionService = instituteTrainingDeletionService;
        this.instituteSessionService = instituteSessionService;
    }

    private UUID getUserId(Jwt jwt) {
        return userAccountRepository.findByUsername(jwt.getSubject())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"))
            .getId();
    }

    @PostMapping("/trainings")
    public TrainingResponseDto createTraining(@Valid @RequestBody TrainingRequestDto request, @AuthenticationPrincipal Jwt jwt) {
        UUID userId = getUserId(jwt);
        return TrainingMapper.toDto(trainingService.createForInstitute(userId, request));
    }

    @GetMapping("/trainings")
    public List<TrainingResponseDto> listOwnTrainings(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = getUserId(jwt);
        return trainingService.listForInstitute(userId).stream().map(TrainingMapper::toDto).toList();
    }

    @PutMapping("/trainings/{id}")
    public TrainingResponseDto updateTraining(@PathVariable UUID id, @Valid @RequestBody TrainingRequestDto request, @AuthenticationPrincipal Jwt jwt) {
        UUID userId = getUserId(jwt);
        return TrainingMapper.toDto(trainingService.getForInstitute(userId, id));
    }

    @DeleteMapping("/trainings/{id}")
    public void deleteTraining(@PathVariable UUID id, @AuthenticationPrincipal Jwt jwt) {
        UUID userId = getUserId(jwt);
        instituteTrainingDeletionService.deleteForInstitute(userId, id);
    }

    @GetMapping("/enrollments")
    public List<EnrollmentResponseDto> listEnrollments(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = getUserId(jwt);
        return enrollmentService.listForInstitute(userId).stream()
            .map(enrollment -> EnrollmentMapper.toDto(enrollment, representativeRepository, trainingRepository))
            .toList();
    }

    @PostMapping("/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public InstituteSessionResponseDto createSession(
        @Valid @RequestBody CreateInstituteSessionRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = getUserId(jwt);
        InstituteSession session = instituteSessionService.createForInstitute(userId, request);
        return InstituteSessionMapper.toDto(session);
    }

    @GetMapping("/sessions")
    public List<InstituteSessionResponseDto> listSessions(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = getUserId(jwt);
        return instituteSessionService.listForInstitute(userId).stream()
            .map(InstituteSessionMapper::toDto)
            .toList();
    }

    @PatchMapping("/sessions/{id}/complete")
    public InstituteSessionResponseDto completeSession(
        @PathVariable UUID id,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = getUserId(jwt);
        return InstituteSessionMapper.toDto(instituteSessionService.completeSession(userId, id));
    }

    @PatchMapping("/sessions/{id}/reactivate")
    public InstituteSessionResponseDto reactivateSession(
        @PathVariable UUID id,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = getUserId(jwt);
        return InstituteSessionMapper.toDto(instituteSessionService.reactivateSession(userId, id));
    }

    @PatchMapping("/sessions/{id}/milestones")
    public InstituteSessionResponseDto updateMilestone(
        @PathVariable UUID id,
        @Valid @RequestBody UpdateMilestoneRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = getUserId(jwt);
        return InstituteSessionMapper.toDto(instituteSessionService.updateMilestone(userId, id, request));
    }

    @PostMapping("/sessions/{id}/materials")
    @ResponseStatus(HttpStatus.CREATED)
    public InstituteSessionResponseDto attachMaterial(
        @PathVariable UUID id,
        @Valid @RequestBody AttachMaterialRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = getUserId(jwt);
        return InstituteSessionMapper.toDto(instituteSessionService.attachMaterial(userId, id, request));
    }

    @DeleteMapping("/sessions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSession(
        @PathVariable UUID id,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = getUserId(jwt);
        instituteSessionService.deleteSession(userId, id);
    }

    @PostMapping("/sessions/{id}/practice-questions/generate")
    public List<PracticeQuestionDto> generatePracticeQuestions(
        @PathVariable UUID id,
        @RequestParam(required = false) UUID materialId,
        @RequestBody(required = false) GeneratePracticeQuestionsRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = getUserId(jwt);
        int count = request != null ? request.resolvedQuestionCount() : 5;
        return instituteSessionService.generatePracticeQuestions(userId, id, materialId, count);
    }

    @GetMapping("/sessions/{id}/practice-questions")
    public List<PracticeQuestionDto> getPracticeQuestions(
        @PathVariable UUID id,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = getUserId(jwt);
        return instituteSessionService.getPracticeQuestions(userId, id);
    }

    @PostMapping("/sessions/{id}/practice-questions/publish")
    public List<PracticeQuestionDto> publishPracticeQuestions(
        @PathVariable UUID id,
        @RequestBody(required = false) PublishPracticeQuestionsRequest request,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = getUserId(jwt);
        return instituteSessionService.publishPracticeQuestions(userId, id, request);
    }

    @GetMapping("/sessions/practice-reports")
    public List<PracticeQuestionReportDto> getPracticeReports(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = getUserId(jwt);
        return instituteSessionService.getInstitutePracticeReports(userId);
    }
}
