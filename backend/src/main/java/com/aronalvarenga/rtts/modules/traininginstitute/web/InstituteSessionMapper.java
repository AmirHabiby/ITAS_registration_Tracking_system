package com.aronalvarenga.rtts.modules.traininginstitute.web;

import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSession;
import com.aronalvarenga.rtts.modules.traininginstitute.domain.InstituteSessionMaterial;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

public final class InstituteSessionMapper {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);

    private InstituteSessionMapper() {
    }

    public static InstituteSessionResponseDto toDto(InstituteSession session) {
        if (session == null) {
            return null;
        }

        String trainingTitle = session.getTraining() != null ? session.getTraining().getTitle() : null;
        String timeBlock = formatTimeBlock(session.getStartTime(), session.getEndTime());

        InstituteSessionChecklistDto checklist = new InstituteSessionChecklistDto(
            session.isPrepared(),
            session.isInstructorReady(),
            session.isInstructorJoined()
        );

        List<InstituteSessionMaterialDto> materials = session.getMaterials() != null
            ? session.getMaterials().stream().map(InstituteSessionMapper::toMaterialDto).toList()
            : Collections.emptyList();

        return new InstituteSessionResponseDto(
            session.getId(),
            session.getSessionNumber(),
            session.getTrainingId(),
            trainingTitle,
            session.getTitle(),
            session.getSessionDate(),
            session.getStartTime(),
            session.getEndTime(),
            session.getTimeZone(),
            timeBlock,
            session.getMeetingUrl(),
            session.getNotes(),
            session.getExpectedParticipants(),
            session.isActive(),
            session.getStatus(),
            checklist,
            session.getCompletedAt(),
            session.getCreatedAt(),
            materials
        );
    }

    public static InstituteSessionMaterialDto toMaterialDto(InstituteSessionMaterial material) {
        if (material == null) {
            return null;
        }
        return new InstituteSessionMaterialDto(
            material.getId(),
            material.getName(),
            material.getUrl(),
            material.getCreatedAt()
        );
    }

    public static String formatTimeBlock(LocalTime start, LocalTime end) {
        if (start == null && end == null) {
            return "";
        }
        if (start != null && end == null) {
            return start.format(TIME_FORMATTER);
        }
        if (start == null) {
            return end.format(TIME_FORMATTER);
        }
        return start.format(TIME_FORMATTER) + " - " + end.format(TIME_FORMATTER);
    }
}

