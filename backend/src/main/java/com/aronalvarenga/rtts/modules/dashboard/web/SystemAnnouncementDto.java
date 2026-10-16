package com.aronalvarenga.rtts.modules.dashboard.web;

import java.time.Instant;
import java.util.UUID;

public record SystemAnnouncementDto(UUID id, String text, Instant createdAt) {
}
