package com.aronalvarenga.rtts.modules.certificates;

import com.aronalvarenga.rtts.identity.domain.UserAccountRepository;
import com.aronalvarenga.rtts.modules.certificates.application.CertificateService;
import com.aronalvarenga.rtts.modules.representatives.domain.RepresentativeRepository;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/certificates")
@PreAuthorize("hasRole('REPRESENTATIVE')")
public class CertificateController {

    private final CertificateService certificateService;
    private final UserAccountRepository userAccountRepository;
    private final RepresentativeRepository representativeRepository;

    public CertificateController(
        CertificateService certificateService,
        UserAccountRepository userAccountRepository,
        RepresentativeRepository representativeRepository
    ) {
        this.certificateService = certificateService;
        this.userAccountRepository = userAccountRepository;
        this.representativeRepository = representativeRepository;
    }

    @GetMapping("/{trainingId}")
    public ResponseEntity<byte[]> downloadCertificate(
        @PathVariable UUID trainingId,
        @AuthenticationPrincipal Jwt jwt
    ) {
        UUID userId = userAccountRepository.findByUsername(jwt.getSubject())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Authenticated user not found"))
            .getId();
        UUID representativeId = representativeRepository.findByUserId(userId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.FORBIDDEN, "Representative profile is not available"))
            .getId();

        CertificateService.CertificatePdf certificate =
            certificateService.generateForCompletedTraining(representativeId, trainingId);
        ContentDisposition disposition = ContentDisposition.attachment()
            .filename(certificate.filename(), StandardCharsets.UTF_8)
            .build();
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
            .body(certificate.content());
    }
}
