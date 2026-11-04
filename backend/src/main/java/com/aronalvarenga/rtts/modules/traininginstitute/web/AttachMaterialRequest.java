package com.aronalvarenga.rtts.modules.traininginstitute.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AttachMaterialRequest(
    @NotBlank(message = "Material name is required")
    @Size(max = 255, message = "Material name must not exceed 255 characters")
    String name,

    @NotBlank(message = "Material URL is required")
    @Pattern(regexp = "^https?://.+", message = "Material URL must be a valid HTTP or HTTPS URL")
    @Size(max = 1000, message = "Material URL must not exceed 1000 characters")
    String url
) {
}

