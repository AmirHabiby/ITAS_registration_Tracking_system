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
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.ColumnText;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfPageEventHelper;
import com.lowagie.text.pdf.PdfWriter;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.awt.Color;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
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
    private static final Color CHARCOAL = new Color(35, 35, 41);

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
        Document document = new Document(PageSize.A4.rotate(), 76, 76, 148, 168);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try {
            PdfWriter writer = PdfWriter.getInstance(document, output);
            writer.setPageEvent(new CertificatePageDecoration(date));
            document.open();

            Image logo = loadCertificateLogo();
            logo.scaleToFit(90, 90);
            logo.setAbsolutePosition(42, PageSize.A4.rotate().getHeight() - 131);
            document.add(logo);

            addCenteredParagraph(document, "CERTIFICATE",
                FontFactory.getFont(FontFactory.TIMES_BOLD, 30, CHARCOAL), 0, 0);
            addCenteredParagraph(document, "OF AWARD",
                FontFactory.getFont(FontFactory.HELVETICA, 17, CHARCOAL), 0, 22);
            addCenteredParagraph(document, "PROUDLY PRESENTED TO",
                FontFactory.getFont(FontFactory.HELVETICA, 10, MUTED), 0, 12);
            addCenteredParagraph(document, studentName,
                FontFactory.getFont(FontFactory.TIMES_ITALIC, 34, GOLD), 0, 12);
            addCenteredParagraph(document, "has successfully completed the training course",
                FontFactory.getFont(FontFactory.HELVETICA, 11, MUTED), 0, 3);
            addCenteredParagraph(document, courseName,
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 17, BLUE), 0, 0);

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
        private static final String AWARD_YEAR = "2026 - 27";
        private final String date;

        private CertificatePageDecoration(String date) {
            this.date = date;
        }

        @Override
        public void onEndPage(PdfWriter writer, Document document) {
            PdfContentByte background = writer.getDirectContentUnder();
            PdfContentByte canvas = writer.getDirectContent();
            float pageWidth = document.getPageSize().getWidth();
            float pageHeight = document.getPageSize().getHeight();

            background.saveState();
            drawHeaderBanner(background, pageWidth, pageHeight);
            drawFooterBanner(background, pageWidth);
            background.restoreState();

            canvas.saveState();
            canvas.setColorStroke(GOLD);
            canvas.setLineWidth(2.2f);
            canvas.rectangle(24, 24, pageWidth - 48, pageHeight - 48);
            canvas.stroke();

            canvas.setColorStroke(NAVY);
            canvas.setLineWidth(0.8f);
            canvas.moveTo(31, 31);
            canvas.lineTo(pageWidth - 31, 31);
            canvas.moveTo(31, pageHeight - 31);
            canvas.lineTo(pageWidth - 31, pageHeight - 31);
            canvas.stroke();

            drawAwardYear(canvas, pageWidth, pageHeight);
            drawDateAndSignature(canvas, pageWidth);
            drawAwardSeal(canvas, pageWidth / 2, 115);
            canvas.restoreState();
        }

        private void drawHeaderBanner(PdfContentByte canvas, float pageWidth, float pageHeight) {
            canvas.setColorFill(CHARCOAL);
            canvas.rectangle(0, pageHeight - 34, pageWidth, 34);
            canvas.fill();

            float centerX = pageWidth / 2;
            float tipY = pageHeight - 82;
            canvas.moveTo(centerX - 96, pageHeight - 34);
            canvas.lineTo(centerX, tipY);
            canvas.lineTo(centerX + 96, pageHeight - 34);
            canvas.closePath();
            canvas.fill();

            canvas.setColorFill(GOLD);
            drawPolygon(canvas, new float[] {
                centerX - 111, pageHeight - 34,
                centerX - 96, pageHeight - 34,
                centerX - 7, tipY,
                centerX - 21, tipY
            });
            drawPolygon(canvas, new float[] {
                centerX + 96, pageHeight - 34,
                centerX + 111, pageHeight - 34,
                centerX + 21, tipY,
                centerX + 7, tipY
            });
        }

        private void drawFooterBanner(PdfContentByte canvas, float pageWidth) {
            canvas.setColorFill(CHARCOAL);
            canvas.rectangle(0, 0, pageWidth, 64);
            canvas.fill();

            float centerX = pageWidth / 2;
            canvas.setColorFill(GOLD);
            drawPolygon(canvas, new float[] {centerX - 24, 117, centerX - 51, 117, centerX - 220, 0, centerX - 184, 0});
            drawPolygon(canvas, new float[] {centerX + 24, 117, centerX + 51, 117, centerX + 220, 0, centerX + 184, 0});
        }

        private void drawAwardYear(PdfContentByte canvas, float pageWidth, float pageHeight) {
            Font yearFont = FontFactory.getFont(FontFactory.HELVETICA, 10, GOLD);
            Font awardFont = FontFactory.getFont(FontFactory.HELVETICA, 9, GOLD);
            ColumnText.showTextAligned(canvas, Element.ALIGN_CENTER,
                new Phrase(AWARD_YEAR, yearFont), pageWidth - 61, pageHeight - 66, 0);
            ColumnText.showTextAligned(canvas, Element.ALIGN_CENTER,
                new Phrase("AWARD", awardFont), pageWidth - 61, pageHeight - 80, 0);
        }

        private void drawDateAndSignature(PdfContentByte canvas, float pageWidth) {
            Font dateFont = FontFactory.getFont(FontFactory.HELVETICA, 9, CHARCOAL);
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA, 8, MUTED);
            float dateX = pageWidth * 0.24f;
            float signatureX = pageWidth * 0.76f;
            for (float centerX : new float[] {dateX, signatureX}) {
                canvas.setColorStroke(CHARCOAL);
                canvas.setLineWidth(0.7f);
                canvas.moveTo(centerX - 52, 101);
                canvas.lineTo(centerX + 52, 101);
                canvas.stroke();
            }
            ColumnText.showTextAligned(canvas, Element.ALIGN_CENTER,
                new Phrase(date, dateFont), dateX, 108, 0);
            ColumnText.showTextAligned(canvas, Element.ALIGN_CENTER,
                new Phrase("DATE", labelFont), dateX, 84, 0);
            ColumnText.showTextAligned(canvas, Element.ALIGN_CENTER,
                new Phrase("SIGN", labelFont), signatureX, 84, 0);
        }

        private void drawAwardSeal(PdfContentByte canvas, float centerX, float centerY) {
            float[] outerSeal = new float[64];
            for (int point = 0; point < 32; point++) {
                double angle = -Math.PI / 2 + point * Math.PI / 16;
                float radius = point % 2 == 0 ? 46 : 40;
                outerSeal[point * 2] = centerX + (float) Math.cos(angle) * radius;
                outerSeal[point * 2 + 1] = centerY + (float) Math.sin(angle) * radius;
            }
            drawPolygon(canvas, outerSeal);
            canvas.setColorFill(CHARCOAL);
            canvas.circle(centerX, centerY, 34);
            canvas.fill();
            canvas.setColorStroke(GOLD);
            canvas.setLineWidth(1.2f);
            canvas.circle(centerX, centerY, 29);
            canvas.stroke();
            drawLaurel(canvas, centerX - 17, centerY, -1);
            drawLaurel(canvas, centerX + 17, centerY, 1);

            Font sealFont = FontFactory.getFont(FontFactory.TIMES_ROMAN, 9, GOLD);
            ColumnText.showTextAligned(canvas, Element.ALIGN_CENTER,
                new Phrase("SEAL", sealFont), centerX, centerY - 4, 0);
        }

        private void drawLaurel(PdfContentByte canvas, float centerX, float centerY, int direction) {
            canvas.setColorFill(GOLD);
            for (int index = 0; index < 5; index++) {
                float y = centerY - 14 + index * 7;
                float x = centerX + direction * index * 1.4f;
                canvas.ellipse(x - 2.4f, y - 4, x + 2.4f, y + 4);
                canvas.fill();
            }
        }

        private void drawPolygon(PdfContentByte canvas, float[] points) {
            canvas.moveTo(points[0], points[1]);
            for (int index = 2; index < points.length; index += 2) {
                canvas.lineTo(points[index], points[index + 1]);
            }
            canvas.closePath();
            canvas.fill();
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
