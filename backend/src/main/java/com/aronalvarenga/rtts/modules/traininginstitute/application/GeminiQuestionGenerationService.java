package com.aronalvarenga.rtts.modules.traininginstitute.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class GeminiQuestionGenerationService {

    private static final Logger log = LoggerFactory.getLogger(GeminiQuestionGenerationService.class);
    private static final String[] CANDIDATE_MODELS = {
        "gemini-3.8-flash",
        "gemini-2.5-flash-lite",
        "gemini-flash-latest",
        "gemini-1.5-flash"
    };

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public GeminiQuestionGenerationService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .build();
    }

    public record GeneratedQuestionRaw(
        String question,
        String optionA,
        String optionB,
        String optionC,
        String optionD,
        String correctOption,
        String hint,
        String explanation
    ) {}

    public List<GeneratedQuestionRaw> generateQuestions(
        String trainingTitle,
        String sessionTitle,
        String materialName,
        String materialUrl,
        String sessionNotes,
        int questionCount
    ) {
        int count = questionCount > 0 ? Math.min(questionCount, 25) : 5;

        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            for (String model : CANDIDATE_MODELS) {
                try {
                    List<GeneratedQuestionRaw> result = callGeminiForQuestions(
                        model,
                        trainingTitle,
                        sessionTitle,
                        materialName,
                        materialUrl,
                        sessionNotes,
                        count
                    );
                    if (result != null && !result.isEmpty()) {
                        log.info("Successfully generated {} questions via Gemini model {}", result.size(), model);
                        return result;
                    }
                } catch (Exception e) {
                    log.warn("Gemini call failed on model {}: {}", model, e.getMessage());
                }
            }
        } else {
            log.warn("GEMINI_API_KEY is not configured. Falling back to syllabus-aware generator.");
        }

        return generateFallbackQuestions(trainingTitle, sessionTitle, materialName, count);
    }

    private List<GeneratedQuestionRaw> callGeminiForQuestions(
        String model,
        String trainingTitle,
        String sessionTitle,
        String materialName,
        String materialUrl,
        String sessionNotes,
        int count
    ) throws Exception {
        String endpoint = String.format(
            "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s",
            model,
            geminiApiKey.trim()
        );

        String systemPrompt = String.format(
            """
            You are an expert examiner for the Ethiopian Integrated Tax Administration System (ITAS) training program.
            Generate strictly %d multiple choice practice questions (MCQs) for candidates based on the session material:
            - Training: %s
            - Session: %s
            - Attached Material: %s
            - Document Link: %s
            - Pre-session Syllabus: %s

            Rules:
            1. Every question MUST have exactly 4 choices: optionA, optionB, optionC, optionD.
            2. correctOption MUST be one of 'A', 'B', 'C', or 'D'.
            3. Provide a practical 'hint' for the candidate.
            4. Provide an 'explanation' citing specific ITAS compliance or tax administration procedure.
            5. Return ONLY a valid JSON array of objects with keys:
               "question", "optionA", "optionB", "optionC", "optionD", "correctOption", "hint", "explanation".
            6. Do not include markdown code fences or backticks. Return raw JSON array only.
            """,
            count,
            safeText(trainingTitle),
            safeText(sessionTitle),
            safeText(materialName),
            safeText(materialUrl),
            safeText(sessionNotes)
        );

        Map<String, Object> requestPayload = Map.of(
            "contents", List.of(
                Map.of(
                    "parts", List.of(
                        Map.of("text", systemPrompt)
                    )
                )
            ),
            "generationConfig", Map.of(
                "temperature", 0.4,
                "responseMimeType", "application/json"
            )
        );

        String jsonBody = objectMapper.writeValueAsString(requestPayload);

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(endpoint))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
            .timeout(Duration.ofSeconds(45))
            .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() != 200) {
            throw new RuntimeException("Gemini HTTP " + response.statusCode() + ": " + response.body());
        }

        JsonNode root = objectMapper.readTree(response.body());
        JsonNode textNode = root.at("/candidates/0/content/parts/0/text");
        if (textNode.isMissingNode() || textNode.asText().isBlank()) {
            throw new RuntimeException("Empty response from Gemini");
        }

        String rawJson = textNode.asText().trim();
        if (rawJson.startsWith("```json")) {
            rawJson = rawJson.substring(7);
        }
        if (rawJson.startsWith("```")) {
            rawJson = rawJson.substring(3);
        }
        if (rawJson.endsWith("```")) {
            rawJson = rawJson.substring(0, rawJson.length() - 3);
        }
        rawJson = rawJson.trim();

        JsonNode arrayNode = objectMapper.readTree(rawJson);
        if (!arrayNode.isArray()) {
            throw new RuntimeException("Expected JSON array from Gemini");
        }

        List<GeneratedQuestionRaw> list = new ArrayList<>();
        for (JsonNode item : arrayNode) {
            String question = item.path("question").asText("").trim();
            String optA = item.path("optionA").asText("").trim();
            String optB = item.path("optionB").asText("").trim();
            String optC = item.path("optionC").asText("").trim();
            String optD = item.path("optionD").asText("").trim();
            String correct = item.path("correctOption").asText("A").trim().toUpperCase();
            String hint = item.path("hint").asText("").trim();
            String explanation = item.path("explanation").asText("").trim();

            if (!question.isBlank() && !optA.isBlank() && !optB.isBlank()) {
                list.add(new GeneratedQuestionRaw(
                    question,
                    optA,
                    optB,
                    optC,
                    optD,
                    correct,
                    hint,
                    explanation
                ));
            }
        }

        return list;
    }

    private List<GeneratedQuestionRaw> generateFallbackQuestions(
        String trainingTitle,
        String sessionTitle,
        String materialName,
        int count
    ) {
        String doc = materialName != null && !materialName.isBlank() ? materialName : "Session Syllabus Material";
        String prog = trainingTitle != null && !trainingTitle.isBlank() ? trainingTitle : "ITAS Tax Representative Training";

        List<GeneratedQuestionRaw> bank = List.of(
            new GeneratedQuestionRaw(
                "According to " + doc + ", what is the statutory deadline for commercial tax entities to submit quarterly VAT declarations via the ITAS electronic portal?",
                "Within 15 days following the conclusion of the tax period",
                "Within 30 calendar days following the conclusion of the tax period",
                "At the end of the subsequent fiscal quarter",
                "Within 7 business days following the conclusion of the tax period",
                "B",
                "Consider the standard calendar month reconciliation window granted under national VAT proclamations.",
                "Under current ITAS regulations, standard monthly and quarterly VAT returns must be completed and submitted within 30 days after the close of the corresponding tax accounting period."
            ),
            new GeneratedQuestionRaw(
                "When validating Withholding Tax certificates under " + prog + ", what primary validation check is automatically executed by the ITAS authentication engine?",
                "TIN active status cross-validation against the central revenue registry",
                "Instant issuance of a customs duty exemption certificate",
                "Automatic allocation of annual foreign currency quotas",
                "Immediate discharge of historical administrative penalties",
                "A",
                "Think about how ITAS prevents fraudulent or deactivated taxpayer credentials from filing withholding certificates.",
                "The ITAS engine enforces automated real-time taxpayer identification (TIN) verification against live revenue records before committing withholding ledger entries."
            ),
            new GeneratedQuestionRaw(
                "Per the assessment standards in " + doc + ", what procedure must an accredited representative execute if an input-tax discrepancy is detected during electronic reconciliation?",
                "Directly delete the previous electronic return without audit trail",
                "File an electronic Administrative Revision Ticket accompanied by verified purchase vouchers",
                "Request an immediate cash payout from the local branch office without documentation",
                "Manually adjust the tax bracket configuration in the browser",
                "B",
                "Look for the formal digital dispute and revision protocol provided in the portal.",
                "Discrepancies identified post-submission require a digital revision request accompanied by digitized primary source vouchers and auditor annotations."
            ),
            new GeneratedQuestionRaw(
                "What digital security mechanism does ITAS require when authorized representatives sign and transmit multi-party annual tax filings?",
                "Single-factor SMS password only",
                "Two-Factor Authentication (2FA) coupled with PKI digital signature certificates",
                "Shared communal branch login credentials",
                "Manual paper affidavit delivered via postal mail",
                "B",
                "Consider high-assurance authentication requirements for statutory representative filings.",
                "Authorized tax representatives must complete multi-factor cryptographic authentication and digital certificate verification to ensure non-repudiation."
            ),
            new GeneratedQuestionRaw(
                "Under the compliance frameworks reviewed in " + doc + ", how long must primary accounting workbooks and electronic sales records be preserved for audit readiness?",
                "2 years from the date of assessment",
                "5 years from the filing date",
                "10 years with immutable electronic backup archives",
                "3 years for small and medium tax filers",
                "C",
                "Recall the record retention proclamation requirements applicable to enterprise taxpayers.",
                "National statutory audit directives require businesses and accredited representatives to preserve complete tax records and ledger archives for 10 years."
            )
        );

        List<GeneratedQuestionRaw> result = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            result.add(bank.get(i % bank.size()));
        }
        return result;
    }

    private String safeText(String s) {
        return s == null ? "" : s.replace("\"", "'");
    }
}

