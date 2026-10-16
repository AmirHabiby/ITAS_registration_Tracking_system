package com.aronalvarenga.rtts.modules.dashboard.application;

import com.aronalvarenga.rtts.modules.dashboard.domain.SystemAnnouncement;
import com.aronalvarenga.rtts.modules.dashboard.domain.SystemAnnouncementRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Service
public class SystemAnnouncementService {

    private final SystemAnnouncementRepository announcementRepository;

    public SystemAnnouncementService(SystemAnnouncementRepository announcementRepository) {
        this.announcementRepository = announcementRepository;
    }

    @Transactional(readOnly = true)
    public List<SystemAnnouncement> listAnnouncements() {
        return announcementRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public SystemAnnouncement createAnnouncement(String text) {
        return announcementRepository.save(new SystemAnnouncement(text));
    }

    @Transactional
    public void deleteAnnouncement(UUID id) {
        if (!announcementRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found");
        }
        announcementRepository.deleteById(id);
    }
}
