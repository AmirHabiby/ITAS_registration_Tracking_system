package com.aronalvarenga.rtts.modules.traininginstitute.web;

import jakarta.validation.constraints.Min;
import java.util.Map;

public record SubmitPracticeQuestionsRequest(
    Map<String, String> userAnswers,
    @Min(0) int score,
    @Min(1) int totalQuestions
) {}

