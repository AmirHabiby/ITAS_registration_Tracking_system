package com.aronalvarenga.rtts.modules.traininginstitute.domain;

import com.aronalvarenga.rtts.modules.representatives.domain.Representative;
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
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "training_institute_session_practice_submissions")
public class InstituteSessionPracticeSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private InstituteSession session;

    @Column(name = "session_id", insertable = false, updatable = false, nullable = false)
    private UUID sessionId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "training_id", nullable = false)
    private Training training;

    @Column(name = "training_id", insertable = false, updatable = false, nullable = false)
    private UUID trainingId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "representative_id", nullable = false)
    private Representative representative;

    @Column(name = "representative_id", insertable = false, updatable = false, nullable = false)
    private UUID representativeId;

    @Column(nullable = false)
    private int score;

    @Column(name = "total_questions", nullable = false)
    private int totalQuestions;

    @Column(nullable = false)
    private int percentage;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt = Instant.now();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected InstituteSessionPracticeSubmission() {
    }

    public InstituteSessionPracticeSubmission(
        InstituteSession session,
        Training training,
        Representative representative,
        int score,
        int totalQuestions,
        int percentage,
        Instant submittedAt
    ) {
        this.session = session;
        this.sessionId = session != null ? session.getId() : null;
        this.training = training;
        this.trainingId = training != null ? training.getId() : null;
        this.representative = representative;
        this.representativeId = representative != null ? representative.getId() : null;
        this.score = score;
        this.totalQuestions = totalQuestions;
        this.percentage = percentage;
        this.submittedAt = submittedAt != null ? submittedAt : Instant.now();
        this.createdAt = Instant.now();
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (submittedAt == null) {
            submittedAt = Instant.now();
        }
    }

    public UUID getId() {
        return id;
    }

    public InstituteSession getSession() {
        return session;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public Training getTraining() {
        return training;
    }

    public UUID getTrainingId() {
        return trainingId;
    }

    public Representative getRepresentative() {
        return representative;
    }

    public UUID getRepresentativeId() {
        return representativeId;
    }

    public int getScore() {
        return score;
    }

    public int getTotalQuestions() {
        return totalQuestions;
    }

    public int getPercentage() {
        return percentage;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

