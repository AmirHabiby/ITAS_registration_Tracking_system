package com.aronalvarenga.rtts.modules.traininginstitute.web;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

public record CreateInstituteSessionRequest(
    @NotNull(message = "Training ID is required")
    UUID trainingId,

    @NotBlank(message = "Session title is required")
    @Size(max = 255, message = "Session title must not exceed 255 characters")
    String title,

    @NotNull(message = "Session date is required")
    LocalDate sessionDate,

    @NotNull(message = "Start time is required")
    LocalTime startTime,

    @NotNull(message = "End time is required")
    LocalTime endTime,

    String timeZone,

    @NotBlank(message = "Meeting link is required")
    @Pattern(regexp = "^https?://.+", message = "Meeting URL must be a valid HTTP or HTTPS URL")
    @Size(max = 1000, message = "Meeting URL must not exceed 1000 characters")
    String meetingUrl,

    String notes,

    @Min(value = 1, message = "Expected participants must be a positive number")
    Integer expectedParticipants,

    Boolean makeActive
) {
}

