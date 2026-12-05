package com.aronalvarenga.rtts.modules.traininginstitute.web;

import java.time.Instant;
import java.util.UUID;

public record PracticeQuestionReportDto(
    UUID id,
    UUID representativeId,
    String userName,
    String userEmail,
    UUID trainingId,
    String training,
    UUID sessionId,
    String session,
    int score,
    int totalQuestions,
    int scorePercent,
    String formattedScore,
    Instant submittedAt,
    String status
) {}

