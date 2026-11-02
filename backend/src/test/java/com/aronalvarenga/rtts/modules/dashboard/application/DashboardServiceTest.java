package com.aronalvarenga.rtts.modules.dashboard.application;

import com.aronalvarenga.rtts.identity.domain.UserAccountRepository;
import com.aronalvarenga.rtts.identity.domain.UserRole;
import com.aronalvarenga.rtts.modules.agentdelegation.domain.AgentDelegationRepository;
import com.aronalvarenga.rtts.modules.agentdelegation.domain.AgentDelegationStatus;
import com.aronalvarenga.rtts.modules.agentdelegation.domain.Firm;
import com.aronalvarenga.rtts.modules.agentdelegation.domain.FirmAgentAssignmentRepository;
import com.aronalvarenga.rtts.modules.agentdelegation.domain.FirmDelegationRepository;
import com.aronalvarenga.rtts.modules.agentdelegation.domain.FirmRepository;
import com.aronalvarenga.rtts.modules.dashboard.domain.AuditLogRepository;
import com.aronalvarenga.rtts.modules.enrollments.domain.EnrollmentRepository;
import com.aronalvarenga.rtts.modules.firm.domain.FirmAdminProfileRepository;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeStatus;
import com.aronalvarenga.rtts.modules.requests.domain.TrainingRequestRepository;
import com.aronalvarenga.rtts.modules.requests.domain.TrainingRequestStatus;
import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private UserAccountRepository userAccountRepository;
    @Mock
    private RepresentativeRepository representativeRepository;
    @Mock
    private TrainingRepository trainingRepository;
    @Mock
    private TrainingRequestRepository trainingRequestRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;
    @Mock
    private AuditLogRepository auditLogRepository;
    @Mock
    private AgentDelegationRepository agentDelegationRepository;
    @Mock
    private FirmAdminProfileRepository firmAdminProfileRepository;
    @Mock
    private FirmAgentAssignmentRepository firmAgentAssignmentRepository;
    @Mock
    private FirmDelegationRepository firmDelegationRepository;
    @Mock
    private FirmRepository firmRepository;

    private DashboardService dashboardService;

    @BeforeEach
    void setUp() {
        dashboardService = new DashboardService(
            userAccountRepository,
            representativeRepository,
            trainingRepository,
            trainingRequestRepository,
            enrollmentRepository,
            auditLogRepository,
            agentDelegationRepository,
            firmAdminProfileRepository,
            firmAgentAssignmentRepository,
            firmDelegationRepository,
            firmRepository
        );
    }

    @Test
    void exportAdminSummaryCsv_generatesValidCsvContent() {
        when(representativeRepository.count()).thenReturn(10L);
        when(userAccountRepository.countByRole(UserRole.DELEGATOR)).thenReturn(3L);
        when(userAccountRepository.countByRole(UserRole.TRAINING_INSTITUTE)).thenReturn(2L);
        when(trainingRepository.count()).thenReturn(5L);
        when(representativeRepository.countByStatus(RepresentativeStatus.TRAINED)).thenReturn(4L);
        when(agentDelegationRepository.countByStatus(AgentDelegationStatus.ACTIVE)).thenReturn(3L);
        when(trainingRequestRepository.countByStatus(TrainingRequestStatus.PENDING)).thenReturn(1L);
        when(trainingRequestRepository.countByStatus(TrainingRequestStatus.APPROVED)).thenReturn(6L);
        when(trainingRequestRepository.countByStatus(TrainingRequestStatus.REJECTED)).thenReturn(2L);

        Firm firm = new Firm("Test Firm", "test@firm.com", "Test Description");
        when(firmRepository.findAll()).thenReturn(List.of(firm));

        Training training = new Training(
            UUID.randomUUID(),
            "Advanced Securities",
            "Training description",
            LocalDate.of(2026, 11, 1),
            LocalDate.of(2026, 11, 30),
            50
        );
        when(trainingRepository.findAll()).thenReturn(List.of(training));

        byte[] csvBytes = dashboardService.exportAdminSummaryCsv();
        assertThat(csvBytes).isNotEmpty();

        String csv = new String(csvBytes, StandardCharsets.UTF_8);
        assertThat(csv).contains("ITAS REGISTRATION & TRAINING TRACKING SYSTEM - SYSTEM SUMMARY REPORT");
        assertThat(csv).contains("--- EXECUTIVE SUMMARY METRICS ---");
        assertThat(csv).contains("Total Representatives,10");
        assertThat(csv).contains("Total Delegators,3");
        assertThat(csv).contains("--- REGISTERED FIRMS ---");
        assertThat(csv).contains("Test Firm");
        assertThat(csv).contains("--- TRAININGS OVERVIEW ---");
        assertThat(csv).contains("Advanced Securities");
    }
}

