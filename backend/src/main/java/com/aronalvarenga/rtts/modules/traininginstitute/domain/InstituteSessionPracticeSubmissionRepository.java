package com.aronalvarenga.rtts.modules.traininginstitute.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InstituteSessionPracticeSubmissionRepository extends JpaRepository<InstituteSessionPracticeSubmission, UUID> {
    List<InstituteSessionPracticeSubmission> findBySessionIdOrderBySubmittedAtDesc(UUID sessionId);
    List<InstituteSessionPracticeSubmission> findBySessionIdInOrderBySubmittedAtDesc(List<UUID> sessionIds);
    Optional<InstituteSessionPracticeSubmission> findBySessionIdAndRepresentativeId(UUID sessionId, UUID representativeId);
}

