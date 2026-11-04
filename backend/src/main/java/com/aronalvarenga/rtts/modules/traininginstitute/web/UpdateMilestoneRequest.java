package com.aronalvarenga.rtts.modules.traininginstitute.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record UpdateMilestoneRequest(
    @NotBlank(message = "Milestone identifier is required")
    String milestone,

    @NotNull(message = "Milestone value is required")
    Boolean value
) {
}

