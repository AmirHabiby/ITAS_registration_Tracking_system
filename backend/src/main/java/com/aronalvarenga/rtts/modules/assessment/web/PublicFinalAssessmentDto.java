package com.aronalvarenga.rtts.modules.assessment.web;

import java.time.Instant;
import java.util.UUID;

public record PublicFinalAssessmentDto(
    UUID id,
    UUID trainingId,
    String title,
    String instructions,
    int version,
    int durationMinutes,
    int attemptLimit,
    long attemptsUsed,
    UUID activeAttemptId,
    UUID latestAttemptId,
    boolean canStart,
    Instant availableFrom,
    Instant availableUntil
) {}
