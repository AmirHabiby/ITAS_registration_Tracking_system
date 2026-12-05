package com.aronalvarenga.rtts.modules.traininginstitute.web;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record GeneratePracticeQuestionsRequest(
    @Min(1) @Max(30) Integer questionCount,
    String customTopicPrompt
) {
    public int resolvedQuestionCount() {
        return questionCount != null && questionCount > 0 ? questionCount : 5;
    }
}

