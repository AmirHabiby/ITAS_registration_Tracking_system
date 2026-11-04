package com.aronalvarenga.rtts.modules.traininginstitute.web;

import java.time.Instant;
import java.util.UUID;

public record InstituteSessionMaterialDto(
    UUID id,
    String name,
    String url,
    Instant createdAt
) {
}

