package com.aronalvarenga.rtts.modules.dashboard.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateSystemAnnouncementRequest(
    @NotBlank
    @Size(max = 2000)
    String text
) {
}
