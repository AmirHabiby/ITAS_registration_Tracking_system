package com.aronalvarenga.rtts.modules.assessment.web;

import com.aronalvarenga.rtts.modules.assessment.application.AssessmentAttemptService;
import com.aronalvarenga.rtts.modules.assessment.application.AssessmentGradingService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/trainings")
@Transactional(readOnly = true)
public class PublicAssessmentController {

    private static final String TRAINEE_HEADER = "X-Public-Trainee-Id";

    private final AssessmentAttemptService attemptService;
    private final AssessmentGradingService gradingService;

    public PublicAssessmentController(
        AssessmentAttemptService attemptService,
        AssessmentGradingService gradingService
    ) {
        this.attemptService = attemptService;
        this.gradingService = gradingService;
    }

    @GetMapping("/{trainingId}/final-assessments")
    @Transactional
    public List<PublicFinalAssessmentDto> listFinalAssessments(
        @PathVariable UUID trainingId,
        @RequestHeader(TRAINEE_HEADER) UUID publicTraineeId
    ) {
        return attemptService.listPublicFinalAssessments(publicTraineeId, trainingId);
    }

    @PostMapping("/{trainingId}/final-assessments/{assessmentId}/attempts")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public CandidateAttemptDto start(
        @PathVariable UUID trainingId,
        @PathVariable UUID assessmentId,
        @RequestHeader(TRAINEE_HEADER) UUID publicTraineeId
    ) {
        return attemptService.startPublic(publicTraineeId, trainingId, assessmentId);
    }

    @GetMapping("/assessment-attempts/{attemptId}")
    @Transactional
    public CandidateAttemptDto resume(
        @PathVariable UUID attemptId,
        @RequestHeader(TRAINEE_HEADER) UUID publicTraineeId
    ) {
        return attemptService.resumePublic(publicTraineeId, attemptId);
    }

    @PutMapping("/assessment-attempts/{attemptId}/answers/{questionId}")
    @Transactional
    public CandidateAttemptDto saveAnswer(
        @PathVariable UUID attemptId,
        @PathVariable UUID questionId,
        @Valid @RequestBody AssessmentAnswerRequest request,
        @RequestHeader(TRAINEE_HEADER) UUID publicTraineeId
    ) {
        return attemptService.savePublicAnswer(publicTraineeId, attemptId, questionId, request);
    }

    @PostMapping("/assessment-attempts/{attemptId}/submit")
    @Transactional
    public CandidateAttemptDto submit(
        @PathVariable UUID attemptId,
        @RequestBody(required = false) SubmitAttemptRequest request,
        @RequestHeader(TRAINEE_HEADER) UUID publicTraineeId
    ) {
        boolean disqualified = request != null && Boolean.TRUE.equals(request.disqualified());
        return attemptService.submitPublic(publicTraineeId, attemptId, disqualified);
    }

    @GetMapping("/assessment-attempts/{attemptId}/result")
    public AssessmentResultDto getReleasedResult(
        @PathVariable UUID attemptId,
        @RequestHeader(TRAINEE_HEADER) UUID publicTraineeId
    ) {
        return gradingService.getReleasedPublicCandidateResult(publicTraineeId, attemptId);
    }
}
