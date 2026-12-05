package com.aronalvarenga.rtts.modules.traininginstitute.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.aronalvarenga.rtts.modules.institutes.domain.TrainingInstitute;
import com.aronalvarenga.rtts.modules.institutes.domain.TrainingInstituteRepository;
import com.aronalvarenga.rtts.modules.representatives.domain.Representative;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSession;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionMaterial;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionMaterialRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionPracticeQuestionRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionPracticeSubmission;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionPracticeSubmissionRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.application.GeminiQuestionGenerationService;
import com.aronalvarenga.rtts.modules.traininginstitute.web.AttachMaterialRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.CreateInstituteSessionRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.PracticeQuestionReportDto;
import com.aronalvarenga.rtts.modules.traininginstitute.web.SubmitPracticeQuestionsRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.UpdateMilestoneRequest;
import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class InstituteSessionServiceTest {

    @Mock
    private InstituteSessionRepository instituteSessionRepository;
    @Mock
    private InstituteSessionMaterialRepository instituteSessionMaterialRepository;
    @Mock
    private TrainingRepository trainingRepository;
    @Mock
    private TrainingInstituteRepository trainingInstituteRepository;
    @Mock
    private InstituteSessionPracticeQuestionRepository practiceQuestionRepository;
    @Mock
    private InstituteSessionPracticeSubmissionRepository practiceSubmissionRepository;
    @Mock
    private RepresentativeRepository representativeRepository;
    @Mock
    private GeminiQuestionGenerationService geminiService;

    @InjectMocks
    private InstituteSessionService service;

    private UUID userId;
    private UUID instituteProfileId;
    private TrainingInstitute instituteProfile;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        instituteProfileId = UUID.randomUUID();
        instituteProfile = org.mockito.Mockito.mock(TrainingInstitute.class);
        org.mockito.Mockito.lenient().when(instituteProfile.getId()).thenReturn(instituteProfileId);
    }

    @Test
    void listForInstituteReturnsSessions() {
        when(trainingInstituteRepository.findByUserId(userId)).thenReturn(Optional.of(instituteProfile));
        InstituteSession session = org.mockito.Mockito.mock(InstituteSession.class);
        when(instituteSessionRepository.findAllByInstituteProfileId(instituteProfileId)).thenReturn(List.of(session));

        List<InstituteSession> result = service.listForInstitute(userId);

        assertEquals(1, result.size());
        assertEquals(session, result.get(0));
    }

    @Test
    void createForInstituteRejectsEndTimeBeforeStartTime() {
        CreateInstituteSessionRequest request = new CreateInstituteSessionRequest(
            UUID.randomUUID(),
            "Review",
            LocalDate.now(),
            LocalTime.of(16, 0),
            LocalTime.of(15, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/abc",
            "Notes",
            30,
            true
        );

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
            () -> service.createForInstitute(userId, request));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertTrue(ex.getReason().contains("start time must be before end time"));
    }

    @Test
    void createForInstituteRejectsInvalidParticipants() {
        CreateInstituteSessionRequest request = new CreateInstituteSessionRequest(
            UUID.randomUUID(),
            "Review",
            LocalDate.now(),
            LocalTime.of(10, 0),
            LocalTime.of(11, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/abc",
            "Notes",
            0,
            true
        );

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
            () -> service.createForInstitute(userId, request));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void createForInstituteRejectsUnownedTraining() {
        UUID trainingId = UUID.randomUUID();
        CreateInstituteSessionRequest request = new CreateInstituteSessionRequest(
            trainingId,
            "Review",
            LocalDate.now(),
            LocalTime.of(10, 0),
            LocalTime.of(11, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/abc",
            "Notes",
            40,
            true
        );

        when(trainingInstituteRepository.findByUserId(userId)).thenReturn(Optional.of(instituteProfile));
        Training training = org.mockito.Mockito.mock(Training.class);
        when(training.getTrainingInstituteProfileId()).thenReturn(UUID.randomUUID()); // other institute
        when(trainingRepository.findById(trainingId)).thenReturn(Optional.of(training));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
            () -> service.createForInstitute(userId, request));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }

    @Test
    void createForInstituteSavesSessionWithIncrementalSessionNumber() {
        UUID trainingId = UUID.randomUUID();
        CreateInstituteSessionRequest request = new CreateInstituteSessionRequest(
            trainingId,
            "Review Session",
            LocalDate.now(),
            LocalTime.of(10, 0),
            LocalTime.of(11, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/abc",
            "Notes",
            45,
            true
        );

        when(trainingInstituteRepository.findByUserId(userId)).thenReturn(Optional.of(instituteProfile));
        Training training = org.mockito.Mockito.mock(Training.class);
        when(training.getId()).thenReturn(trainingId);
        when(training.getTrainingInstituteProfileId()).thenReturn(instituteProfileId);
        when(trainingRepository.findById(trainingId)).thenReturn(Optional.of(training));
        when(instituteSessionRepository.findMaxSessionNumberByInstituteProfileId(instituteProfileId)).thenReturn(82);
        when(instituteSessionRepository.save(any(InstituteSession.class))).thenAnswer(i -> i.getArgument(0));

        InstituteSession created = service.createForInstitute(userId, request);

        assertNotNull(created);
        assertEquals(83, created.getSessionNumber());
        assertEquals("Review Session", created.getTitle());
        assertEquals("ACTIVE", created.getStatus());
        assertTrue(created.isActive());
        assertTrue(created.isPrepared());
        assertFalse(created.isInstructorReady());
        assertFalse(created.isInstructorJoined());
    }

    @Test
    void completeSessionMarksCompleted() {
        UUID sessionId = UUID.randomUUID();
        when(trainingInstituteRepository.findByUserId(userId)).thenReturn(Optional.of(instituteProfile));
        InstituteSession session = new InstituteSession(
            org.mockito.Mockito.mock(Training.class),
            83,
            "Title",
            LocalDate.now(),
            LocalTime.of(9, 0),
            LocalTime.of(10, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/abc",
            "Notes",
            40,
            true
        );
        when(instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId))
            .thenReturn(Optional.of(session));
        org.mockito.Mockito.lenient().when(instituteSessionRepository.save(any(InstituteSession.class))).thenAnswer(i -> i.getArgument(0));

        InstituteSession result = service.completeSession(userId, sessionId);

        assertEquals("COMPLETED", result.getStatus());
        assertFalse(result.isActive());
        assertNotNull(result.getCompletedAt());
    }

    @Test
    void reactivateSessionMarksActive() {
        UUID sessionId = UUID.randomUUID();
        when(trainingInstituteRepository.findByUserId(userId)).thenReturn(Optional.of(instituteProfile));
        InstituteSession session = new InstituteSession(
            org.mockito.Mockito.mock(Training.class),
            83,
            "Title",
            LocalDate.now(),
            LocalTime.of(9, 0),
            LocalTime.of(10, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/abc",
            "Notes",
            40,
            false
        );
        session.markCompleted();
        when(instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId))
            .thenReturn(Optional.of(session));
        org.mockito.Mockito.lenient().when(instituteSessionRepository.save(any(InstituteSession.class))).thenAnswer(i -> i.getArgument(0));

        InstituteSession result = service.reactivateSession(userId, sessionId);

        assertEquals("ACTIVE", result.getStatus());
        assertTrue(result.isActive());
        assertNull(result.getCompletedAt());
    }

    @Test
    void updateMilestoneUpdatesFlags() {
        UUID sessionId = UUID.randomUUID();
        when(trainingInstituteRepository.findByUserId(userId)).thenReturn(Optional.of(instituteProfile));
        InstituteSession session = new InstituteSession(
            org.mockito.Mockito.mock(Training.class),
            83,
            "Title",
            LocalDate.now(),
            LocalTime.of(9, 0),
            LocalTime.of(10, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/abc",
            "Notes",
            40,
            true
        );
        when(instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId))
            .thenReturn(Optional.of(session));
        org.mockito.Mockito.lenient().when(instituteSessionRepository.save(any(InstituteSession.class))).thenAnswer(i -> i.getArgument(0));

        service.updateMilestone(userId, sessionId, new UpdateMilestoneRequest("instructorReady", true));
        assertTrue(session.isInstructorReady());

        service.updateMilestone(userId, sessionId, new UpdateMilestoneRequest("instructorJoined", true));
        assertTrue(session.isInstructorJoined());

        assertThrows(ResponseStatusException.class,
            () -> service.updateMilestone(userId, sessionId, new UpdateMilestoneRequest("unknownMilestone", true)));
    }

    @Test
    void attachMaterialAddsMaterial() {
        UUID sessionId = UUID.randomUUID();
        when(trainingInstituteRepository.findByUserId(userId)).thenReturn(Optional.of(instituteProfile));
        InstituteSession session = new InstituteSession(
            org.mockito.Mockito.mock(Training.class),
            83,
            "Title",
            LocalDate.now(),
            LocalTime.of(9, 0),
            LocalTime.of(10, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/abc",
            "Notes",
            40,
            true
        );
        when(instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId))
            .thenReturn(Optional.of(session));
        org.mockito.Mockito.lenient().when(instituteSessionRepository.save(any(InstituteSession.class))).thenAnswer(i -> i.getArgument(0));

        AttachMaterialRequest request = new AttachMaterialRequest("Handout.pdf", "https://example.com/handout.pdf");
        InstituteSession result = service.attachMaterial(userId, sessionId, request);

        assertEquals(1, result.getMaterials().size());
        assertEquals("Handout.pdf", result.getMaterials().get(0).getName());
        verify(instituteSessionMaterialRepository).save(any(InstituteSessionMaterial.class));
    }

    @Test
    void deleteSessionDeletesEntity() {
        UUID sessionId = UUID.randomUUID();
        when(trainingInstituteRepository.findByUserId(userId)).thenReturn(Optional.of(instituteProfile));
        InstituteSession session = org.mockito.Mockito.mock(InstituteSession.class);
        when(instituteSessionRepository.findByIdAndInstituteProfileId(sessionId, instituteProfileId))
            .thenReturn(Optional.of(session));

        service.deleteSession(userId, sessionId);

        verify(instituteSessionRepository).delete(session);
    }

    @Test
    void recordPracticeSubmissionCalculatesScoreAndSaves() {
        UUID sessionId = UUID.randomUUID();
        UUID repId = UUID.randomUUID();
        InstituteSession session = org.mockito.Mockito.mock(InstituteSession.class);
        Training training = org.mockito.Mockito.mock(Training.class);
        Representative rep = org.mockito.Mockito.mock(Representative.class);

        when(instituteSessionRepository.findById(sessionId)).thenReturn(Optional.of(session));
        when(representativeRepository.findById(repId)).thenReturn(Optional.of(rep));
        when(practiceSubmissionRepository.findBySessionIdAndRepresentativeId(sessionId, repId)).thenReturn(Optional.empty());
        when(session.getTraining()).thenReturn(training);
        when(rep.getFullName()).thenReturn("John Doe");
        when(rep.getEmail()).thenReturn("john@example.com");
        when(session.getTitle()).thenReturn("Session 1");
        when(training.getTitle()).thenReturn("Compliance 101");
        when(practiceSubmissionRepository.save(any(InstituteSessionPracticeSubmission.class))).thenAnswer(i -> i.getArgument(0));

        SubmitPracticeQuestionsRequest req = new SubmitPracticeQuestionsRequest(java.util.Map.of("1", "A"), 4, 5);
        PracticeQuestionReportDto report = service.recordPracticeSubmission(sessionId, repId, req);

        assertNotNull(report);
        assertEquals("John Doe", report.userName());
        assertEquals("Compliance 101", report.training());
        assertEquals(4, report.score());
        assertEquals(5, report.totalQuestions());
        assertEquals(80, report.scorePercent());
        assertEquals("EXCELLENT", report.status());
        verify(practiceSubmissionRepository).save(any(InstituteSessionPracticeSubmission.class));
    }

    @Test
    void getInstitutePracticeReportsReturnsAllSubmissions() {
        when(trainingInstituteRepository.findByUserId(userId)).thenReturn(Optional.of(instituteProfile));
        UUID sessionId = UUID.randomUUID();
        InstituteSession session = org.mockito.Mockito.mock(InstituteSession.class);
        Training training = org.mockito.Mockito.mock(Training.class);
        Representative rep = org.mockito.Mockito.mock(Representative.class);

        when(session.getId()).thenReturn(sessionId);
        when(session.getTitle()).thenReturn("Session 1");
        when(session.getTraining()).thenReturn(training);
        when(training.getTitle()).thenReturn("Compliance 101");
        when(rep.getFullName()).thenReturn("Alice Smith");
        when(rep.getEmail()).thenReturn("alice@example.com");

        when(instituteSessionRepository.findAllByInstituteProfileId(instituteProfileId)).thenReturn(List.of(session));

        InstituteSessionPracticeSubmission sub = new InstituteSessionPracticeSubmission(
            session,
            training,
            rep,
            5,
            5,
            100,
            java.time.Instant.now()
        );
        when(practiceSubmissionRepository.findBySessionIdInOrderBySubmittedAtDesc(List.of(sessionId)))
            .thenReturn(List.of(sub));

        List<PracticeQuestionReportDto> reports = service.getInstitutePracticeReports(userId);
        assertEquals(1, reports.size());
        assertEquals("Alice Smith", reports.get(0).userName());
        assertEquals("Compliance 101", reports.get(0).training());
        assertEquals(100, reports.get(0).scorePercent());
    }
}
