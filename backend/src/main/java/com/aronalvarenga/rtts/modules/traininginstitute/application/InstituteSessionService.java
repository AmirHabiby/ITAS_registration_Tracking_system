package com.aronalvarenga.rtts.modules.traininginstitute.application;

import com.aronalvarenga.rtts.modules.institutes.domain.TrainingInstitute;
import com.aronalvarenga.rtts.modules.institutes.domain.TrainingInstituteRepository;
import com.aronalvarenga.rtts.modules.representatives.domain.Representative;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSession;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionMaterial;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionMaterialRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionPracticeQuestion;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionPracticeQuestionRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionPracticeSubmission;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionPracticeSubmissionRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.web.AttachMaterialRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.CreateInstituteSessionRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.PracticeQuestionDto;
import com.aronalvarenga.rtts.modules.traininginstitute.web.PracticeQuestionReportDto;
import com.aronalvarenga.rtts.modules.traininginstitute.web.PublishPracticeQuestionsRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.SubmitPracticeQuestionsRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.UpdateMilestoneRequest;
import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class InstituteSessionService {

    private final InstituteSessionRepository instituteSessionRepository;
    private final InstituteSessionMaterialRepository instituteSessionMaterialRepository;
    private final InstituteSessionPracticeQuestionRepository practiceQuestionRepository;
    private final InstituteSessionPracticeSubmissionRepository practiceSubmissionRepository;
    private final RepresentativeRepository representativeRepository;
    private final TrainingRepository trainingRepository;
    private final TrainingInstituteRepository trainingInstituteRepository;
    private final GeminiQuestionGenerationService geminiService;

    public InstituteSessionService(
        InstituteSessionRepository instituteSessionRepository,
        InstituteSessionMaterialRepository instituteSessionMaterialRepository,
        InstituteSessionPracticeQuestionRepository practiceQuestionRepository,
        InstituteSessionPracticeSubmissionRepository practiceSubmissionRepository,
        RepresentativeRepository representativeRepository,
        TrainingRepository trainingRepository,
        TrainingInstituteRepository trainingInstituteRepository,
        GeminiQuestionGenerationService geminiService
    ) {
        this.instituteSessionRepository = instituteSessionRepository;
        this.instituteSessionMaterialRepository = instituteSessionMaterialRepository;
        this.practiceQuestionRepository = practiceQuestionRepository;
        this.practiceSubmissionRepository = practiceSubmissionRepository;
        this.representativeRepository = representativeRepository;
        this.trainingRepository = trainingRepository;
        this.trainingInstituteRepository = trainingInstituteRepository;
        this.geminiService = geminiService;
    }

    private UUID getInstituteProfileId(UUID userId) {
        return trainingInstituteRepository.findByUserId(userId)
            .map(TrainingInstitute::getId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Training institute profile not found"));
    }

    @Transactional(readOnly = true)
    public List<InstituteSession> listForInstitute(UUID userId) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        return instituteSessionRepository.findAllByInstituteProfileId(instituteProfileId);
    }

    @Transactional(readOnly = true)
    public InstituteSession getForInstitute(UUID userId, UUID sessionId) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        return instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
    }

    @Transactional
    public InstituteSession createForInstitute(UUID userId, CreateInstituteSessionRequest request) {
        if (!request.startTime().isBefore(request.endTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Session start time must be before end time");
        }
        if (request.expectedParticipants() != null && request.expectedParticipants() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expected participants must be a positive number");
        }

        UUID instituteProfileId = getInstituteProfileId(userId);

        Training training = trainingRepository.findById(request.trainingId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Training not found"));

        if (!training.getTrainingInstituteProfileId().equals(instituteProfileId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not own this training");
        }

        int currentMax = instituteSessionRepository.findMaxSessionNumberByInstituteProfileId(instituteProfileId);
        int nextSessionNumber = currentMax > 0 ? currentMax + 1 : 1;

        boolean makeActive = Boolean.TRUE.equals(request.makeActive());
        int participants = request.expectedParticipants() != null ? request.expectedParticipants() : 45;

        InstituteSession session = new InstituteSession(
            training,
            nextSessionNumber,
            request.title().trim(),
            request.sessionDate(),
            request.startTime(),
            request.endTime(),
            request.timeZone(),
            request.meetingUrl().trim(),
            request.notes() != null ? request.notes().trim() : null,
            participants,
            makeActive
        );

        return instituteSessionRepository.save(session);
    }

    @Transactional
    public InstituteSession completeSession(UUID userId, UUID sessionId) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        InstituteSession session = instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        session.markCompleted();
        return instituteSessionRepository.save(session);
    }

    @Transactional
    public InstituteSession reactivateSession(UUID userId, UUID sessionId) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        InstituteSession session = instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        session.reactivate();
        return instituteSessionRepository.save(session);
    }

    @Transactional
    public InstituteSession updateMilestone(UUID userId, UUID sessionId, UpdateMilestoneRequest request) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        InstituteSession session = instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        boolean val = Boolean.TRUE.equals(request.value());
        switch (request.milestone()) {
            case "prepared" -> session.setPrepared(val);
            case "instructorReady" -> session.setInstructorReady(val);
            case "instructorJoined" -> session.setInstructorJoined(val);
            default -> throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Unknown milestone identifier: " + request.milestone());
        }

        return instituteSessionRepository.save(session);
    }

    @Transactional
    public InstituteSession attachMaterial(UUID userId, UUID sessionId, AttachMaterialRequest request) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        InstituteSession session = instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        InstituteSessionMaterial material = new InstituteSessionMaterial(
            session,
            request.name().trim(),
            request.url().trim()
        );
        session.addMaterial(material);
        instituteSessionMaterialRepository.save(material);
        return session;
    }

    @Transactional
    public void deleteSession(UUID userId, UUID sessionId) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        InstituteSession session = instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        instituteSessionRepository.delete(session);
    }

    @Transactional
    public List<PracticeQuestionDto> generatePracticeQuestions(
        UUID userId,
        UUID sessionId,
        UUID materialId,
        int questionCount
    ) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        InstituteSession session = instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        InstituteSessionMaterial material = null;
        if (materialId != null) {
            material = instituteSessionMaterialRepository.findById(materialId).orElse(null);
        }
        if (material == null && session.getMaterials() != null && !session.getMaterials().isEmpty()) {
            material = session.getMaterials().get(0);
        }

        String materialName = material != null ? material.getName() : session.getTitle();
        String materialUrl = material != null ? material.getUrl() : session.getMeetingUrl();
        String trainingTitle = session.getTraining() != null ? session.getTraining().getTitle() : "ITAS Training";

        List<GeminiQuestionGenerationService.GeneratedQuestionRaw> rawList = geminiService.generateQuestions(
            trainingTitle,
            session.getTitle(),
            materialName,
            materialUrl,
            session.getNotes(),
            questionCount
        );

        // Remove previous unpublished questions for this session so we start fresh
        List<InstituteSessionPracticeQuestion> existing = practiceQuestionRepository.findBySessionIdOrderByQuestionNumberAsc(sessionId);
        for (InstituteSessionPracticeQuestion q : existing) {
            if (!q.isPublished()) {
                practiceQuestionRepository.delete(q);
            }
        }

        List<InstituteSessionPracticeQuestion> toSave = new ArrayList<>();
        int qNum = 1;
        for (GeminiQuestionGenerationService.GeneratedQuestionRaw raw : rawList) {
            InstituteSessionPracticeQuestion entity = new InstituteSessionPracticeQuestion(
                session,
                material,
                session.getTraining(),
                qNum++,
                raw.question(),
                raw.optionA(),
                raw.optionB(),
                raw.optionC(),
                raw.optionD(),
                raw.correctOption(),
                raw.hint(),
                raw.explanation(),
                false // not published yet; awaits review
            );
            toSave.add(entity);
        }

        List<InstituteSessionPracticeQuestion> saved = practiceQuestionRepository.saveAll(toSave);
        return saved.stream().map(this::toPracticeQuestionDto).toList();
    }

    @Transactional(readOnly = true)
    public List<PracticeQuestionDto> getPracticeQuestions(UUID userId, UUID sessionId) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        return practiceQuestionRepository.findBySessionIdOrderByQuestionNumberAsc(sessionId)
            .stream()
            .map(this::toPracticeQuestionDto)
            .toList();
    }

    @Transactional
    public List<PracticeQuestionDto> publishPracticeQuestions(
        UUID userId,
        UUID sessionId,
        PublishPracticeQuestionsRequest request
    ) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        InstituteSession session = instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));

        // If items are submitted, update/replace them
        if (request != null && request.questions() != null && !request.questions().isEmpty()) {
            // Delete old session questions
            practiceQuestionRepository.deleteBySessionId(sessionId);

            List<InstituteSessionPracticeQuestion> newEntities = new ArrayList<>();
            for (PublishPracticeQuestionsRequest.PracticeQuestionItemDto item : request.questions()) {
                InstituteSessionPracticeQuestion entity = new InstituteSessionPracticeQuestion(
                    session,
                    null,
                    session.getTraining(),
                    item.questionNumber() > 0 ? item.questionNumber() : newEntities.size() + 1,
                    item.questionText(),
                    item.optionA(),
                    item.optionB(),
                    item.optionC(),
                    item.optionD(),
                    item.correctOption(),
                    item.hint(),
                    item.explanation(),
                    true // published!
                );
                newEntities.add(entity);
            }
            List<InstituteSessionPracticeQuestion> saved = practiceQuestionRepository.saveAll(newEntities);
            return saved.stream().map(this::toPracticeQuestionDto).toList();
        } else {
            // Otherwise mark all existing for this session as published
            List<InstituteSessionPracticeQuestion> list = practiceQuestionRepository.findBySessionIdOrderByQuestionNumberAsc(sessionId);
            for (InstituteSessionPracticeQuestion q : list) {
                q.setPublished(true);
            }
            return practiceQuestionRepository.saveAll(list).stream().map(this::toPracticeQuestionDto).toList();
        }
    }

    @Transactional(readOnly = true)
    public List<PracticeQuestionDto> getPublishedPracticeQuestions(UUID sessionId) {
        return practiceQuestionRepository.findBySessionIdAndPublishedTrueOrderByQuestionNumberAsc(sessionId)
            .stream()
            .map(this::toPracticeQuestionDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<PracticeQuestionDto> getPublishedPracticeQuestionsForTraining(UUID trainingId) {
        return practiceQuestionRepository.findByTrainingIdAndPublishedTrueOrderByQuestionNumberAsc(trainingId)
            .stream()
            .map(this::toPracticeQuestionDto)
            .toList();
    }

    @Transactional
    public PracticeQuestionReportDto recordPracticeSubmission(
        UUID sessionId,
        UUID representativeId,
        SubmitPracticeQuestionsRequest request
    ) {
        InstituteSession session = instituteSessionRepository.findById(sessionId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        Representative rep = representativeRepository.findById(representativeId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Representative not found"));

        Optional<InstituteSessionPracticeSubmission> existing =
            practiceSubmissionRepository.findBySessionIdAndRepresentativeId(sessionId, representativeId);
        if (existing.isPresent()) {
            return toReportDto(existing.get(), rep, session);
        }

        int total = request.totalQuestions() > 0 ? request.totalQuestions() : 1;
        int score = Math.max(0, Math.min(request.score(), total));
        int pct = Math.round(((float) score / total) * 100);

        InstituteSessionPracticeSubmission sub = new InstituteSessionPracticeSubmission(
            session,
            session.getTraining(),
            rep,
            score,
            total,
            pct,
            Instant.now()
        );
        InstituteSessionPracticeSubmission saved = practiceSubmissionRepository.save(sub);
        return toReportDto(saved, rep, session);
    }

    @Transactional(readOnly = true)
    public List<PracticeQuestionReportDto> getInstitutePracticeReports(UUID userId) {
        UUID instituteProfileId = getInstituteProfileId(userId);
        List<InstituteSession> sessions = instituteSessionRepository.findAllByInstituteProfileId(instituteProfileId);
        List<UUID> sessionIds = sessions.stream().map(InstituteSession::getId).toList();
        if (sessionIds.isEmpty()) {
            return List.of();
        }

        List<InstituteSessionPracticeSubmission> submissions = practiceSubmissionRepository.findBySessionIdInOrderBySubmittedAtDesc(sessionIds);
        return submissions.stream()
            .map(s -> toReportDto(s, s.getRepresentative(), s.getSession()))
            .toList();
    }

    private PracticeQuestionReportDto toReportDto(
        InstituteSessionPracticeSubmission sub,
        Representative rep,
        InstituteSession session
    ) {
        String repName = rep != null && rep.getFullName() != null ? rep.getFullName() : "Representative";
        String repEmail = rep != null ? rep.getEmail() : "";
        String trainingTitle = session != null && session.getTraining() != null ? session.getTraining().getTitle() : "Training";
        String sessionTitle = session != null ? session.getTitle() : "Session";
        int pct = sub.getPercentage();
        String status = pct >= 80 ? "EXCELLENT" : (pct >= 50 ? "PASSED" : "NEEDS_IMPROVEMENT");
        String formattedScore = sub.getScore() + "/" + sub.getTotalQuestions() + " (" + pct + "%)";

        return new PracticeQuestionReportDto(
            sub.getId(),
            sub.getRepresentativeId(),
            repName,
            repEmail,
            sub.getTrainingId(),
            trainingTitle,
            sub.getSessionId(),
            sessionTitle,
            sub.getScore(),
            sub.getTotalQuestions(),
            pct,
            formattedScore,
            sub.getSubmittedAt(),
            status
        );
    }

    private PracticeQuestionDto toPracticeQuestionDto(InstituteSessionPracticeQuestion q) {
        return new PracticeQuestionDto(
            q.getId(),
            q.getSessionId(),
            q.getMaterialId(),
            q.getTrainingId(),
            q.getQuestionNumber(),
            q.getQuestionText(),
            q.getOptionA(),
            q.getOptionB(),
            q.getOptionC(),
            q.getOptionD(),
            q.getCorrectOption(),
            q.getHint(),
            q.getExplanation(),
            q.isPublished()
        );
    }
}

