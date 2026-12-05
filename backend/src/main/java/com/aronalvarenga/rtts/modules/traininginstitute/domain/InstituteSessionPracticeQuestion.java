package com.aronalvarenga.rtts.modules.traininginstitute.domain;

import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "training_institute_session_practice_questions")
public class InstituteSessionPracticeQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private InstituteSession session;

    @Column(name = "session_id", insertable = false, updatable = false, nullable = false)
    private UUID sessionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "material_id")
    private InstituteSessionMaterial material;

    @Column(name = "material_id", insertable = false, updatable = false)
    private UUID materialId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "training_id", nullable = false)
    private Training training;

    @Column(name = "training_id", insertable = false, updatable = false, nullable = false)
    private UUID trainingId;

    @Column(name = "question_number", nullable = false)
    private int questionNumber;

    @Column(name = "question_text", nullable = false, columnDefinition = "TEXT")
    private String questionText;

    @Column(name = "option_a", nullable = false, columnDefinition = "TEXT")
    private String optionA;

    @Column(name = "option_b", nullable = false, columnDefinition = "TEXT")
    private String optionB;

    @Column(name = "option_c", nullable = false, columnDefinition = "TEXT")
    private String optionC;

    @Column(name = "option_d", nullable = false, columnDefinition = "TEXT")
    private String optionD;

    @Column(name = "correct_option", nullable = false, length = 10)
    private String correctOption; // "A", "B", "C", "D"

    @Column(name = "hint", columnDefinition = "TEXT")
    private String hint;

    @Column(name = "explanation", columnDefinition = "TEXT")
    private String explanation;

    @Column(name = "published", nullable = false)
    private boolean published = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected InstituteSessionPracticeQuestion() {
    }

    public InstituteSessionPracticeQuestion(
        InstituteSession session,
        InstituteSessionMaterial material,
        Training training,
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
    ) {
        this.session = session;
        this.sessionId = session != null ? session.getId() : null;
        this.material = material;
        this.materialId = material != null ? material.getId() : null;
        this.training = training;
        this.trainingId = training != null ? training.getId() : null;
        this.questionNumber = questionNumber;
        this.questionText = questionText;
        this.optionA = optionA;
        this.optionB = optionB;
        this.optionC = optionC;
        this.optionD = optionD;
        this.correctOption = correctOption != null ? correctOption.trim().toUpperCase() : "A";
        this.hint = hint;
        this.explanation = explanation;
        this.published = published;
    }

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public InstituteSession getSession() {
        return session;
    }

    public void setSession(InstituteSession session) {
        this.session = session;
        this.sessionId = session != null ? session.getId() : null;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public InstituteSessionMaterial getMaterial() {
        return material;
    }

    public void setMaterial(InstituteSessionMaterial material) {
        this.material = material;
        this.materialId = material != null ? material.getId() : null;
    }

    public UUID getMaterialId() {
        return materialId;
    }

    public Training getTraining() {
        return training;
    }

    public void setTraining(Training training) {
        this.training = training;
        this.trainingId = training != null ? training.getId() : null;
    }

    public UUID getTrainingId() {
        return trainingId;
    }

    public int getQuestionNumber() {
        return questionNumber;
    }

    public void setQuestionNumber(int questionNumber) {
        this.questionNumber = questionNumber;
    }

    public String getQuestionText() {
        return questionText;
    }

    public void setQuestionText(String questionText) {
        this.questionText = questionText;
    }

    public String getOptionA() {
        return optionA;
    }

    public void setOptionA(String optionA) {
        this.optionA = optionA;
    }

    public String getOptionB() {
        return optionB;
    }

    public void setOptionB(String optionB) {
        this.optionB = optionB;
    }

    public String getOptionC() {
        return optionC;
    }

    public void setOptionC(String optionC) {
        this.optionC = optionC;
    }

    public String getOptionD() {
        return optionD;
    }

    public void setOptionD(String optionD) {
        this.optionD = optionD;
    }

    public String getCorrectOption() {
        return correctOption;
    }

    public void setCorrectOption(String correctOption) {
        this.correctOption = correctOption != null ? correctOption.trim().toUpperCase() : "A";
    }

    public String getHint() {
        return hint;
    }

    public void setHint(String hint) {
        this.hint = hint;
    }

    public String getExplanation() {
        return explanation;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }

    public boolean isPublished() {
        return published;
    }

    public void setPublished(boolean published) {
        this.published = published;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
