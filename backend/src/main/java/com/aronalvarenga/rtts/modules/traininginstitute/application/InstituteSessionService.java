package com.aronalvarenga.rtts.modules.traininginstitute.application;

import com.aronalvarenga.rtts.modules.institutes.domain.TrainingInstitute;
import com.aronalvarenga.rtts.modules.institutes.domain.TrainingInstituteRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSession;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionMaterial;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionMaterialRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.web.AttachMaterialRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.CreateInstituteSessionRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.UpdateMilestoneRequest;
import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class InstituteSessionService {

    private final InstituteSessionRepository instituteSessionRepository;
    private final InstituteSessionMaterialRepository instituteSessionMaterialRepository;
    private final TrainingRepository trainingRepository;
    private final TrainingInstituteRepository trainingInstituteRepository;

    public InstituteSessionService(
        InstituteSessionRepository instituteSessionRepository,
        InstituteSessionMaterialRepository instituteSessionMaterialRepository,
        TrainingRepository trainingRepository,
        TrainingInstituteRepository trainingInstituteRepository
    ) {
        this.instituteSessionRepository = instituteSessionRepository;
        this.instituteSessionMaterialRepository = instituteSessionMaterialRepository;
        this.trainingRepository = trainingRepository;
        this.trainingInstituteRepository = trainingInstituteRepository;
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
}

