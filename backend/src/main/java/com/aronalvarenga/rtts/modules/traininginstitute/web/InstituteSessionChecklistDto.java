package com.aronalvarenga.rtts.modules.traininginstitute.web;

public record InstituteSessionChecklistDto(
    boolean prepared,
    boolean instructorReady,
    boolean instructorJoined
) {
}

