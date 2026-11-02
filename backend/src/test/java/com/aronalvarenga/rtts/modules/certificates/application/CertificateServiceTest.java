package com.aronalvarenga.rtts.modules.certificates.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.aronalvarenga.rtts.modules.enrollments.domain.Enrollment;
import com.aronalvarenga.rtts.modules.enrollments.domain.EnrollmentRepository;
import com.aronalvarenga.rtts.modules.enrollments.domain.EnrollmentStatus;
import com.aronalvarenga.rtts.modules.representatives.domain.Representative;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import com.lowagie.text.pdf.PdfName;
import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class CertificateServiceTest {

    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private RepresentativeRepository representativeRepository;
    @Mock private TrainingRepository trainingRepository;

    private CertificateService service;
    private UUID representativeId;
    private UUID trainingId;
    private Enrollment enrollment;
    private Representative representative;
    private Training training;

    @BeforeEach
    void setUp() {
        service = new CertificateService(enrollmentRepository, representativeRepository, trainingRepository);
        representativeId = UUID.randomUUID();
        trainingId = UUID.randomUUID();

        enrollment = new Enrollment(representativeId, trainingId);
        enrollment.setStatus(EnrollmentStatus.COMPLETED);
        enrollment.setPassed(true);
        enrollment.setAssessedAt(Instant.parse("2026-10-13T09:00:00Z"));

        representative = new Representative("Alex Representative", "alex@example.test");
        representative.setId(representativeId);
        training = new Training(
            UUID.randomUUID(), "Verified Training", "Training description",
            LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 13), 20);
        training.setId(trainingId);

        when(enrollmentRepository.findByRepresentativeIdAndTrainingId(representativeId, trainingId))
            .thenReturn(Optional.of(enrollment));
    }

    @Test
    void generatesCertificateWithEnrollmentAndProfileData() throws IOException {
        when(representativeRepository.findById(representativeId)).thenReturn(Optional.of(representative));
        when(trainingRepository.findById(trainingId)).thenReturn(Optional.of(training));

        CertificateService.CertificatePdf certificate =
            service.generateForCompletedTraining(representativeId, trainingId);

        assertEquals("%PDF", new String(certificate.content(), 0, 4, StandardCharsets.US_ASCII));
        assertEquals("certificate-Verified-Training.pdf", certificate.filename());
        PdfReader reader = new PdfReader(certificate.content());
        String pdfText = new PdfTextExtractor(reader).getTextFromPage(1);
        assertEquals(1, reader.getNumberOfPages());
        assertTrue(reader.getPageSizeWithRotation(1).getWidth() > reader.getPageSizeWithRotation(1).getHeight());
        assertTrue(reader.getPageN(1).getAsDict(PdfName.RESOURCES).getAsDict(PdfName.XOBJECT).size() > 0);
        assertTrue(pdfText.contains("CERTIFICATE"));
        assertTrue(pdfText.contains("OF AWARD"));
        assertTrue(pdfText.contains("PROUDLY PRESENTED TO"));
        assertTrue(pdfText.contains("Alex Representative"));
        assertTrue(pdfText.contains("Verified Training"));
        assertTrue(pdfText.contains("October 13, 2026"));
        assertTrue(pdfText.contains("2026 - 27"));
        assertTrue(pdfText.contains("AWARD"));
        assertTrue(pdfText.contains("SIGN"));
        verify(enrollmentRepository).findByRepresentativeIdAndTrainingId(representativeId, trainingId);
    }

    @Test
    void rejectsTrainingThatHasNotBeenPassedAndCompleted() {
        enrollment.setPassed(false);

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateForCompletedTraining(representativeId, trainingId));

        assertEquals(409, exception.getStatusCode().value());
    }

    @Test
    void rejectsTrainingNotOwnedByTheRepresentative() {
        when(enrollmentRepository.findByRepresentativeIdAndTrainingId(representativeId, trainingId))
            .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.generateForCompletedTraining(representativeId, trainingId));

        assertEquals(404, exception.getStatusCode().value());
    }
}
