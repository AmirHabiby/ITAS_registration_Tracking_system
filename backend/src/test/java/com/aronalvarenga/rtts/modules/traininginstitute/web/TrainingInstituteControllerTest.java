package com.aronalvarenga.rtts.modules.traininginstitute.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.aronalvarenga.rtts.identity.domain.UserAccount;
import com.aronalvarenga.rtts.identity.domain.UserAccountRepository;
import com.aronalvarenga.rtts.modules.enrollments.application.EnrollmentService;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.application.InstituteSessionService;
import com.aronalvarenga.rtts.modules.traininginstitute.application.InstituteTrainingDeletionService;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSession;
import com.aronalvarenga.rtts.modules.trainings.application.TrainingService;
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
import org.springframework.security.oauth2.jwt.Jwt;

@ExtendWith(MockitoExtension.class)
class TrainingInstituteControllerTest {

    @Mock
    private TrainingService trainingService;
    @Mock
    private EnrollmentService enrollmentService;
    @Mock
    private UserAccountRepository userAccountRepository;
    @Mock
    private RepresentativeRepository representativeRepository;
    @Mock
    private TrainingRepository trainingRepository;
    @Mock
    private InstituteTrainingDeletionService instituteTrainingDeletionService;
    @Mock
    private InstituteSessionService instituteSessionService;

    @InjectMocks
    private TrainingInstituteController controller;

    private UUID userId;
    private Jwt jwt;
    private UserAccount userAccount;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        jwt = org.mockito.Mockito.mock(Jwt.class);
        when(jwt.getSubject()).thenReturn("testuser");

        userAccount = org.mockito.Mockito.mock(UserAccount.class);
        when(userAccount.getId()).thenReturn(userId);
        when(userAccountRepository.findByUsername("testuser")).thenReturn(Optional.of(userAccount));
    }

    private InstituteSession createDummySession() {
        Training training = org.mockito.Mockito.mock(Training.class);
        when(training.getId()).thenReturn(UUID.randomUUID());
        when(training.getTitle()).thenReturn("Test Training");

        return new InstituteSession(
            training,
            83,
            "Fraction Review",
            LocalDate.of(2026, 11, 2),
            LocalTime.of(17, 0),
            LocalTime.of(18, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/test",
            "Notes here",
            45,
            true
        );
    }

    @Test
    void createSessionDelegatesToService() {
        CreateInstituteSessionRequest request = new CreateInstituteSessionRequest(
            UUID.randomUUID(),
            "Fraction Review",
            LocalDate.of(2026, 11, 2),
            LocalTime.of(17, 0),
            LocalTime.of(18, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/test",
            "Notes here",
            45,
            true
        );

        InstituteSession dummy = createDummySession();
        when(instituteSessionService.createForInstitute(eq(userId), any())).thenReturn(dummy);

        InstituteSessionResponseDto response = controller.createSession(request, jwt);

        assertNotNull(response);
        assertEquals(83, response.sessionNumber());
        assertEquals("Fraction Review", response.title());
        assertEquals("Test Training", response.trainingTitle());
        assertEquals("5:00 PM - 6:00 PM", response.timeBlock());
    }

    @Test
    void listSessionsDelegatesToService() {
        InstituteSession dummy = createDummySession();
        when(instituteSessionService.listForInstitute(userId)).thenReturn(List.of(dummy));

        List<InstituteSessionResponseDto> list = controller.listSessions(jwt);

        assertEquals(1, list.size());
        assertEquals(83, list.get(0).sessionNumber());
    }

    @Test
    void completeSessionDelegatesToService() {
        UUID sessionId = UUID.randomUUID();
        InstituteSession dummy = createDummySession();
        dummy.markCompleted();
        when(instituteSessionService.completeSession(userId, sessionId)).thenReturn(dummy);

        InstituteSessionResponseDto response = controller.completeSession(sessionId, jwt);

        assertEquals("COMPLETED", response.status());
    }

    @Test
    void reactivateSessionDelegatesToService() {
        UUID sessionId = UUID.randomUUID();
        InstituteSession dummy = createDummySession();
        when(instituteSessionService.reactivateSession(userId, sessionId)).thenReturn(dummy);

        InstituteSessionResponseDto response = controller.reactivateSession(sessionId, jwt);

        assertEquals("ACTIVE", response.status());
    }

    @Test
    void updateMilestoneDelegatesToService() {
        UUID sessionId = UUID.randomUUID();
        UpdateMilestoneRequest request = new UpdateMilestoneRequest("instructorReady", true);
        InstituteSession dummy = createDummySession();
        dummy.setInstructorReady(true);
        when(instituteSessionService.updateMilestone(userId, sessionId, request)).thenReturn(dummy);

        InstituteSessionResponseDto response = controller.updateMilestone(sessionId, request, jwt);

        assertNotNull(response.checklist());
        assertEquals(true, response.checklist().instructorReady());
    }

    @Test
    void attachMaterialDelegatesToService() {
        UUID sessionId = UUID.randomUUID();
        AttachMaterialRequest request = new AttachMaterialRequest("Slides.pdf", "https://example.com/slides.pdf");
        InstituteSession dummy = createDummySession();
        when(instituteSessionService.attachMaterial(userId, sessionId, request)).thenReturn(dummy);

        InstituteSessionResponseDto response = controller.attachMaterial(sessionId, request, jwt);

        assertNotNull(response);
    }

    @Test
    void deleteSessionDelegatesToService() {
        UUID sessionId = UUID.randomUUID();

        controller.deleteSession(sessionId, jwt);

        verify(instituteSessionService).deleteSession(userId, sessionId);
    }
}

