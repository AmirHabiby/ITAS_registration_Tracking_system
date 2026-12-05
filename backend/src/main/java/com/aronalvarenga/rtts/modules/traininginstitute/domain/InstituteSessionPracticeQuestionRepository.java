package com.aronalvarenga.rtts.modules.traininginstitute.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface InstituteSessionPracticeQuestionRepository extends JpaRepository<InstituteSessionPracticeQuestion, UUID> {
    List<InstituteSessionPracticeQuestion> findBySessionIdOrderByQuestionNumberAsc(UUID sessionId);
    List<InstituteSessionPracticeQuestion> findBySessionIdAndPublishedTrueOrderByQuestionNumberAsc(UUID sessionId);
    List<InstituteSessionPracticeQuestion> findByTrainingIdAndPublishedTrueOrderByQuestionNumberAsc(UUID trainingId);
    void deleteBySessionId(UUID sessionId);
}

