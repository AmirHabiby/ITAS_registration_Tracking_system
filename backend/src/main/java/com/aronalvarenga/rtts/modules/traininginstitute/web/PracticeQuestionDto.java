package com.aronalvarenga.rtts.modules.traininginstitute.web;

import java.util.UUID;

public record PracticeQuestionDto(
    UUID id,
    UUID sessionId,
    UUID materialId,
    UUID trainingId,
    int questionNumber,
    String questionText,
    String optionA,
    String optionB,
    String optionC,
    String optionD,
    String correctOption,
    String hint,
    String explanation,
    boolean published
) {}

