package com.aronalvarenga.rtts.modules.dashboard.web;

import com.aronalvarenga.rtts.identity.domain.UserAccountRepository;
import com.aronalvarenga.rtts.modules.dashboard.application.DashboardService;
import com.aronalvarenga.rtts.modules.dashboard.application.SystemAnnouncementService;
import com.aronalvarenga.rtts.modules.dashboard.domain.SystemAnnouncement;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;
    private final SystemAnnouncementService announcementService;
    private final UserAccountRepository userAccountRepository;

    public DashboardController(
        DashboardService dashboardService,
        SystemAnnouncementService announcementService,
        UserAccountRepository userAccountRepository
    ) {
        this.dashboardService = dashboardService;
        this.announcementService = announcementService;
        this.userAccountRepository = userAccountRepository;
    }

    @GetMapping("/announcement")
    @PreAuthorize("isAuthenticated()")
    public List<SystemAnnouncementDto> announcement() {
        return announcementService.listAnnouncements().stream()
            .map(announcement -> new SystemAnnouncementDto(
                announcement.getId(),
                announcement.getText(),
                announcement.getCreatedAt()
            ))
            .toList();
    }

    @PostMapping("/announcement")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    public SystemAnnouncementDto createAnnouncement(
        @Valid @RequestBody CreateSystemAnnouncementRequest request
    ) {
        SystemAnnouncement announcement = announcementService.createAnnouncement(request.text());
        return new SystemAnnouncementDto(announcement.getId(), announcement.getText(), announcement.getCreatedAt());
    }

    @DeleteMapping("/announcement/{id}")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAnnouncement(@PathVariable UUID id) {
        announcementService.deleteAnnouncement(id);
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    public AdminDashboardResponseDto adminDashboard() {
        return dashboardService.adminDashboard();
    }

    @GetMapping(value = "/admin/export-summary", produces = "text/csv")
    @PreAuthorize("hasRole('SYSTEM_ADMIN')")
    public ResponseEntity<byte[]> exportAdminSummaryCsv() {
        byte[] csv = dashboardService.exportAdminSummaryCsv();
        String filename = "itas-admin-summary-" + LocalDate.now() + ".csv";
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .contentType(MediaType.parseMediaType("text/csv"))
            .body(csv);
    }

    @GetMapping("/delegator")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','DELEGATOR')")
    public DelegatorDashboardResponseDto delegatorDashboard() {
        return dashboardService.delegatorDashboard();
    }

    @GetMapping("/institute")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','TRAINING_INSTITUTE')")
    public InstituteDashboardResponseDto instituteDashboard() {
        return dashboardService.instituteDashboard();
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','REPRESENTATIVE','DELEGATOR','TRAINING_INSTITUTE','FIRM_ADMIN')")
    public Object me(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = userAccountRepository.findByUsername(jwt.getSubject())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"))
            .getId();
        com.aronalvarenga.rtts.identity.domain.UserAccount user = userAccountRepository.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        
        return switch(user.getRole()) {
            case SYSTEM_ADMIN -> adminDashboard();
            case DELEGATOR -> delegatorDashboard();
            case TRAINING_INSTITUTE -> instituteDashboard();
            case REPRESENTATIVE -> dashboardService.representativeDashboard(userId);
            case FIRM_ADMIN -> dashboardService.firmAdminDashboard(userId);
        };
    }

    // Keep legacy endpoint for backward compatibility
    @GetMapping("/representative")
    @PreAuthorize("hasAnyRole('SYSTEM_ADMIN','REPRESENTATIVE')")
    public RepresentativeDashboardResponseDto representativeDashboard(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = userAccountRepository.findByUsername(jwt.getSubject())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"))
            .getId();
        return dashboardService.representativeDashboard(userId);
    }
}
