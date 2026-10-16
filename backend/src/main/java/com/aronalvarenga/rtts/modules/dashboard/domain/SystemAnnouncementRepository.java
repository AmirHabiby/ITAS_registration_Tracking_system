package com.aronalvarenga.rtts.modules.dashboard.domain;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SystemAnnouncementRepository extends JpaRepository<SystemAnnouncement, UUID> {

    List<SystemAnnouncement> findAllByOrderByCreatedAtDesc();
}
