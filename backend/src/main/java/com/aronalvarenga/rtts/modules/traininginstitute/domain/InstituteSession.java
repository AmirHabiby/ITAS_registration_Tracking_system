package com.aronalvarenga.rtts.modules.traininginstitute.domain;

import com.aronalvarenga.rtts.modules.trainings.domain.Training;
import com.aronalvarenga.rtts.shared.domain.AuditableEntity;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "training_institute_sessions")
public class InstituteSession extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "session_number", nullable = false)
    private int sessionNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "training_id", nullable = false)
    private Training training;

    @Column(name = "training_id", insertable = false, updatable = false, nullable = false)
    private UUID trainingId;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(name = "session_date", nullable = false)
    private LocalDate sessionDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "time_zone", nullable = false, length = 60)
    private String timeZone = "Africa/Addis_Ababa";

    @Column(name = "meeting_url", nullable = false, length = 1000)
    private String meetingUrl;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "expected_participants", nullable = false)
    private int expectedParticipants = 45;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false, length = 40)
    private String status = "ACTIVE";

    @Column(nullable = false)
    private boolean prepared = true;

    @Column(name = "instructor_ready", nullable = false)
    private boolean instructorReady = false;

    @Column(name = "instructor_joined", nullable = false)
    private boolean instructorJoined = false;

    @Column(name = "completed_at")
    private Instant completedAt;

    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt ASC")
    private List<InstituteSessionMaterial> materials = new ArrayList<>();

    protected InstituteSession() {
    }

    public InstituteSession(
        Training training,
        int sessionNumber,
        String title,
        LocalDate sessionDate,
        LocalTime startTime,
        LocalTime endTime,
        String timeZone,
        String meetingUrl,
        String notes,
        int expectedParticipants,
        boolean active
    ) {
        this.training = training;
        this.trainingId = training.getId();
        this.sessionNumber = sessionNumber;
        this.title = title;
        this.sessionDate = sessionDate;
        this.startTime = startTime;
        this.endTime = endTime;
        this.timeZone = (timeZone != null && !timeZone.isBlank()) ? timeZone : "Africa/Addis_Ababa";
        this.meetingUrl = meetingUrl;
        this.notes = notes;
        this.expectedParticipants = expectedParticipants > 0 ? expectedParticipants : 45;
        this.active = active;
        this.status = active ? "ACTIVE" : "DRAFT";
        this.prepared = true;
        this.instructorReady = false;
        this.instructorJoined = false;
    }

    public void markCompleted() {
        this.status = "COMPLETED";
        this.active = false;
        this.completedAt = Instant.now();
    }

    public void reactivate() {
        this.status = "ACTIVE";
        this.active = true;
        this.completedAt = null;
    }

    public void addMaterial(InstituteSessionMaterial material) {
        materials.add(material);
        material.setSession(this);
    }

    public void removeMaterial(InstituteSessionMaterial material) {
        materials.remove(material);
        material.setSession(null);
    }

    public UUID getId() {
        return id;
    }

    public int getSessionNumber() {
        return sessionNumber;
    }

    public void setSessionNumber(int sessionNumber) {
        this.sessionNumber = sessionNumber;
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

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public LocalDate getSessionDate() {
        return sessionDate;
    }

    public void setSessionDate(LocalDate sessionDate) {
        this.sessionDate = sessionDate;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }

    public String getTimeZone() {
        return timeZone;
    }

    public void setTimeZone(String timeZone) {
        this.timeZone = timeZone;
    }

    public String getMeetingUrl() {
        return meetingUrl;
    }

    public void setMeetingUrl(String meetingUrl) {
        this.meetingUrl = meetingUrl;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public int getExpectedParticipants() {
        return expectedParticipants;
    }

    public void setExpectedParticipants(int expectedParticipants) {
        this.expectedParticipants = expectedParticipants;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
        if (!"COMPLETED".equals(this.status)) {
            this.status = active ? "ACTIVE" : "DRAFT";
        }
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public boolean isPrepared() {
        return prepared;
    }

    public void setPrepared(boolean prepared) {
        this.prepared = prepared;
    }

    public boolean isInstructorReady() {
        return instructorReady;
    }

    public void setInstructorReady(boolean instructorReady) {
        this.instructorReady = instructorReady;
    }

    public boolean isInstructorJoined() {
        return instructorJoined;
    }

    public void setInstructorJoined(boolean instructorJoined) {
        this.instructorJoined = instructorJoined;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }

    public List<InstituteSessionMaterial> getMaterials() {
        return materials;
    }

    public void setMaterials(List<InstituteSessionMaterial> materials) {
        this.materials = materials;
    }
}

