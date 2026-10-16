package com.aronalvarenga.rtts.modules.certificates.application;

import com.aronalvarenga.rtts.modules.enrollments.domain.Enrollment;
import com.aronalvarenga.rtts.modules.enrollments.domain.EnrollmentRepository;
import com.aronalvarenga.rtts.modules.enrollments.domain.EnrollmentStatus;
import com.aronalvarenga.rtts.modules.representatives.domain.Representative;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import com.aronalvarenga.rtts.modules.trainings.domain.TrainingRepository;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfPageEventHelper;
import com.lowagie.text.pdf.PdfWriter;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.awt.Color;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CertificateService {

    private static final Color NAVY = new Color(24, 54, 86);
    private static final Color BLUE = new Color(32, 112, 160);
    private static final Color GOLD = new Color(186, 145, 65);
    private static final Color MUTED = new Color(103, 116, 128);

    private static final DateTimeFormatter CERTIFICATE_DATE_FORMAT =
        DateTimeFormatter.ofPattern("MMMM d, yyyy", Locale.ENGLISH).withZone(ZoneOffset.UTC);

    private final EnrollmentRepository enrollmentRepository;
    private final RepresentativeRepository representativeRepository;
    private final TrainingRepository trainingRepository;

    public CertificateService(
        EnrollmentRepository enrollmentRepository,
        RepresentativeRepository representativeRepository,
        TrainingRepository trainingRepository
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.representativeRepository = representativeRepository;
        this.trainingRepository = trainingRepository;
    }

    @Transactional(readOnly = true)
    public CertificatePdf generateForCompletedTraining(UUID representativeId, UUID trainingId) {
        Enrollment enrollment = enrollmentRepository.findByRepresentativeIdAndTrainingId(representativeId, trainingId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Completed training enrollment not found"));
        if (enrollment.getStatus() != EnrollmentStatus.COMPLETED
            || !Boolean.TRUE.equals(enrollment.getPassed())
            || enrollment.getAssessedAt() == null) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "A passed final assessment result is required for a certificate");
        }

        Representative representative = representativeRepository.findById(representativeId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Representative profile not found"));
        Training training = trainingRepository.findById(trainingId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Training not found"));
        String date = CERTIFICATE_DATE_FORMAT.format(enrollment.getAssessedAt());
        return new CertificatePdf(
            createPdf(representative.getFullName(), training.getTitle(), date),
            filename(training.getTitle()));
    }

    private byte[] createPdf(String studentName, String courseName, String date) {
        Document document = new Document(PageSize.A4.rotate(), 76, 76, 60, 74);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try {
            PdfWriter writer = PdfWriter.getInstance(document, output);
            writer.setPageEvent(new CertificatePageDecoration());
            document.open();

            Image logo = loadCertificateLogo();
            logo.scaleToFit(90, 90);
            logo.setAbsolutePosition(42, PageSize.A4.rotate().getHeight() - 131);
            document.add(logo);

            addCenteredParagraph(document, "CERTIFICATE OF COMPLETION",
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, BLUE), 16, 22);
            addCenteredParagraph(document, "CERTIFICATE OF ACHIEVEMENT",
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 30, GOLD), 0, 14);
            addCenteredParagraph(document, "This certificate is proudly presented to",
                FontFactory.getFont(FontFactory.HELVETICA, 15, MUTED), 0, 12);
            addCenteredParagraph(document, studentName,
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 28, GOLD), 0, 10);
            addCenteredParagraph(document, "in recognition of successfully completing",
                FontFactory.getFont(FontFactory.HELVETICA, 14, MUTED), 0, 10);
            addCenteredParagraph(document, courseName,
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 21, BLUE), 0, 18);
            addCenteredParagraph(document, "Date awarded",
                FontFactory.getFont(FontFactory.HELVETICA, 10, MUTED), 0, 4);
            addCenteredParagraph(document, date,
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, NAVY), 0, 0);

            document.close();
            return output.toByteArray();
        } catch (DocumentException exception) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Unable to generate certificate PDF", exception);
        } finally {
            if (document.isOpen()) {
                document.close();
            }
        }
    }

    private Image loadCertificateLogo() {
        try (InputStream logoStream = CertificateService.class.getResourceAsStream("/certificates/itas-logo.png")) {
            if (logoStream == null) {
                throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Certificate logo resource is missing");
            }
            return Image.getInstance(logoStream.readAllBytes());
        } catch (IOException exception) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Unable to load certificate logo", exception);
        } catch (DocumentException exception) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Unable to process certificate logo", exception);
        }
    }

    private void addCenteredParagraph(Document document, String text, Font font, float spacingBefore, float spacingAfter)
        throws DocumentException {
        Paragraph paragraph = new Paragraph(text, font);
        paragraph.setAlignment(Element.ALIGN_CENTER);
        paragraph.setSpacingBefore(spacingBefore);
        paragraph.setSpacingAfter(spacingAfter);
        document.add(paragraph);
    }

    private static final class CertificatePageDecoration extends PdfPageEventHelper {

        @Override
        public void onEndPage(PdfWriter writer, Document document) {
            PdfContentByte canvas = writer.getDirectContentUnder();
            float pageWidth = document.getPageSize().getWidth();
            float pageHeight = document.getPageSize().getHeight();

            canvas.saveState();
            canvas.setColorStroke(GOLD);
            canvas.setLineWidth(2.2f);
            canvas.rectangle(24, 24, pageWidth - 48, pageHeight - 48);
            canvas.stroke();

            canvas.setColorStroke(NAVY);
            canvas.setLineWidth(0.8f);
            canvas.rectangle(31, 31, pageWidth - 62, pageHeight - 62);
            canvas.stroke();

            canvas.setColorFill(GOLD);
            canvas.circle(pageWidth / 2, 44, 4);
            canvas.fill();
            canvas.setColorStroke(GOLD);
            canvas.setLineWidth(0.9f);
            canvas.moveTo(pageWidth / 2 - 34, 44);
            canvas.lineTo(pageWidth / 2 - 10, 44);
            canvas.moveTo(pageWidth / 2 + 10, 44);
            canvas.lineTo(pageWidth / 2 + 34, 44);
            canvas.stroke();
            canvas.restoreState();
        }
    }

    private String filename(String courseName) {
        String safeCourseName = courseName.trim().replaceAll("[^A-Za-z0-9._-]+", "-");
        if (safeCourseName.isEmpty()) {
            safeCourseName = "training";
        }
        return "certificate-" + safeCourseName + ".pdf";
    }

    public record CertificatePdf(byte[] content, String filename) {}
}
