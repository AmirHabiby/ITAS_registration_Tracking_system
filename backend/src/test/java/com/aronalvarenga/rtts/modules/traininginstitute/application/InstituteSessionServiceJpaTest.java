package com.aronalvarenga.rtts.modules.traininginstitute.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import com.aronalvarenga.rtts.modules.institutes.domain.TrainingInstitute;
import com.aronalvarenga.rtts.modules.institutes.domain.TrainingInstituteRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSession;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionMaterialRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionRepository;
import com.aronalvarenga.rtts.modules.traininginstitute.web.AttachMaterialRequest;
import com.aronalvarenga.rtts.modules.traininginstitute.web.InstituteSessionMapper;
import com.aronalvarenga.rtts.modules.traininginstitute.web.InstituteSessionResponseDto;
import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;

import org.springframework.test.context.bean.override.mockito.MockitoBean;

@DataJpaTest
@TestPropertySource(properties = {
    "spring.flyway.enabled=false",
    "spring.jpa.hibernate.ddl-auto=create-drop"
})
@Import(InstituteSessionService.class)
class InstituteSessionServiceJpaTest {

    @MockitoBean
    private GeminiQuestionGenerationService geminiService;

    @Autowired
    private InstituteSessionService service;

    @Autowired
    private TrainingInstituteRepository trainingInstituteRepository;

    @Autowired
    private TrainingRepository trainingRepository;

    @Autowired
    private InstituteSessionRepository instituteSessionRepository;

    @Autowired
    private EntityManager entityManager;

    @Test
    void attachMaterialPersistsAndMapsCleanly() {
        UUID userId = UUID.randomUUID();
        TrainingInstitute institute = new TrainingInstitute("Test Institute", "test@institute.com");
        // set userId via reflection
        try {
            var field = TrainingInstitute.class.getDeclaredField("userId");
            field.setAccessible(true);
            field.set(institute, userId);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        trainingInstituteRepository.saveAndFlush(institute);

        Training training = new Training(
            institute.getId(),
            "Tax Course",
            "Description",
            LocalDate.now(),
            LocalDate.now().plusMonths(1),
            50
        );
        trainingRepository.saveAndFlush(training);

        InstituteSession session = new InstituteSession(
            training,
            83,
            "Session Title",
            LocalDate.now(),
            LocalTime.of(10, 0),
            LocalTime.of(11, 0),
            "Africa/Addis_Ababa",
            "https://meet.google.com/test",
            "Notes",
            45,
            true
        );
        instituteSessionRepository.saveAndFlush(session);

        entityManager.clear();

        AttachMaterialRequest request = new AttachMaterialRequest("Workbook.pdf", "https://example.com/workbook.pdf");
        InstituteSession updated = service.attachMaterial(userId, session.getId(), request);

        assertNotNull(updated);

        entityManager.flush();
        entityManager.clear();

        InstituteSessionResponseDto dto = InstituteSessionMapper.toDto(updated);
        assertNotNull(dto);
        assertEquals(1, dto.materials().size());
        assertEquals("Workbook.pdf", dto.materials().get(0).name());
    }
}

