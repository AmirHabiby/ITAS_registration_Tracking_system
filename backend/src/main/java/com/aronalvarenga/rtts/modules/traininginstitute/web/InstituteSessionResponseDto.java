package com.aronalvarenga.rtts.modules.traininginstitute.web;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public record InstituteSessionResponseDto(
    UUID id,
    int sessionNumber,
    UUID trainingId,
    String trainingTitle,
    String title,
    LocalDate sessionDate,
    LocalTime startTime,
    LocalTime endTime,
    String timeZone,
    String timeBlock,
    String meetingUrl,
    String notes,
    int expectedParticipants,
    boolean active,
    String status,
    InstituteSessionChecklistDto checklist,
    Instant completedAt,
    Instant createdAt,
    List<InstituteSessionMaterialDto> materials
) {
}

