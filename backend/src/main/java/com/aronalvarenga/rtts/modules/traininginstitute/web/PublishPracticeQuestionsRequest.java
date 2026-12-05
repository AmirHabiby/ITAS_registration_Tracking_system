package com.aronalvarenga.rtts.modules.traininginstitute.web;

import jakarta.validation.constraints.NotEmpty;
import java.util.List;
import java.util.UUID;

public record PublishPracticeQuestionsRequest(
    @NotEmpty List<PracticeQuestionItemDto> questions
) {
    public record PracticeQuestionItemDto(
        UUID id,
        int questionNumber,
        String questionText,
        String optionA,
        String optionB,
        String optionC,
        String optionD,
        String correctOption,
        String hint,
        String explanation
    ) {}
}

