package com.aronalvarenga.rtts.modules.representative.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.aronalvarenga.rtts.identity.domain.UserAccount;
import com.aronalvarenga.rtts.identity.domain.UserAccountRepository;
import com.aronalvarenga.rtts.identity.domain.UserRole;
import com.aronalvarenga.rtts.modules.dashboard.application.DashboardService;
import com.aronalvarenga.rtts.modules.enrollments.domain.Enrollment;
import com.aronalvarenga.rtts.modules.enrollments.domain.EnrollmentRepository;
import com.aronalvarenga.rtts.modules.representative.application.RepresentativeTrainingMaterialService;
import com.aronalvarenga.rtts.modules.representatives.domain.Representative;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import com.aronalvarenga.rtts.modules.requests.application.TrainingRequestService;
import com.aronalvarenga.rtts.modules.requests.domain.TrainingRequestEntity;
import com.aronalvarenga.rtts.modules.requests.domain.TrainingRequestRepository;
import com.aronalvarenga.rtts.modules.requests.domain.TrainingRequestStatus;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSession;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionRepository;
import com.aronalvarenga.rtts.modules.trainings.application.TrainingService;
import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collections;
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
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class RepresentativePortalControllerTest {

    @Mock
    private TrainingService trainingService;
    @Mock
    private RepresentativeTrainingMaterialService representativeTrainingMaterialService;
    @Mock
    private TrainingRequestService trainingRequestService;
    @Mock
    private DashboardService dashboardService;
    @Mock
    private UserAccountRepository userAccountRepository;
    @Mock
    private RepresentativeRepository representativeRepository;
    @Mock
    private TrainingRequestRepository trainingRequestRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;
    @Mock
    private InstituteSessionRepository instituteSessionRepository;

    @InjectMocks
    private RepresentativePortalController controller;

    private UUID userId;
    private UUID representativeId;
    private Jwt jwt;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        representativeId = UUID.randomUUID();

        jwt = Jwt.withTokenValue("token")
            .header("alg", "none")
            .claim("sub", "representative_user")
            .build();

        UserAccount userAccount = new UserAccount("representative_user", "hash", UserRole.REPRESENTATIVE, "Rep User");
        ReflectionTestUtils.setField(userAccount, "id", userId);
        when(userAccountRepository.findByUsername("representative_user")).thenReturn(Optional.of(userAccount));

        Representative representative = new Representative("Rep Name", "rep@example.com");
        ReflectionTestUtils.setField(representative, "id", representativeId);
        when(representativeRepository.findByUserId(userId)).thenReturn(Optional.of(representative));
    }

    @Test
    void sessions_returnsEmptyListWhenNoApprovedTrainings() {
        when(trainingRequestRepository.findByRepresentativeIdOrderByRequestedAtDesc(representativeId))
            .thenReturn(Collections.emptyList());
        when(enrollmentRepository.findByRepresentativeIdOrderByAssessedAtDesc(representativeId))
            .thenReturn(Collections.emptyList());

        var result = controller.sessions(jwt);

        assertNotNull(result);
        assertTrue(result.isEmpty());
        verify(instituteSessionRepository, never()).findAllPublishedByTrainingIdIn(any());
    }

    @Test
    void sessions_returnsSessionsForApprovedTrainings() {
        UUID trainingId1 = UUID.randomUUID();
        UUID trainingId2 = UUID.randomUUID();

        TrainingRequestEntity approvedRequest = new TrainingRequestEntity(representativeId, trainingId1);
        approvedRequest.setStatus(TrainingRequestStatus.APPROVED);

        Enrollment enrollment = new Enrollment(representativeId, trainingId2);

        when(trainingRequestRepository.findByRepresentativeIdOrderByRequestedAtDesc(representativeId))
            .thenReturn(List.of(approvedRequest));
        when(enrollmentRepository.findByRepresentativeIdOrderByAssessedAtDesc(representativeId))
            .thenReturn(List.of(enrollment));

        Training training = new Training(
            UUID.randomUUID(),
            "Advanced Java Certification",
            "Deep dive",
            LocalDate.of(2026, 11, 1),
            LocalDate.of(2026, 12, 1),
            50
        );
        ReflectionTestUtils.setField(training, "id", trainingId1);

        InstituteSession session = new InstituteSession(
            training,
            1,
            "Orientation & Setup",
            LocalDate.of(2026, 11, 5),
            LocalTime.of(17, 0),
            LocalTime.of(18, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/abc-defg-hij",
            "Intro session syllabus",
            45,
            true
        );
        ReflectionTestUtils.setField(session, "id", UUID.randomUUID());

        when(instituteSessionRepository.findAllPublishedByTrainingIdIn(argThat(list ->
            list.contains(trainingId1) && list.contains(trainingId2) && list.size() == 2
        ))).thenReturn(List.of(session));

        var result = controller.sessions(jwt);

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Orientation & Setup", result.get(0).title());
        assertEquals("Advanced Java Certification", result.get(0).trainingTitle());
        assertEquals("https://meet.google.com/abc-defg-hij", result.get(0).meetingUrl());
        assertEquals(1, result.get(0).sessionNumber());
    }
}
