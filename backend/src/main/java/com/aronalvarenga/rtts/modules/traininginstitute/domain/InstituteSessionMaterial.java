package com.aronalvarenga.rtts.modules.traininginstitute.domain;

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
@Table(name = "training_institute_session_materials")
public class InstituteSessionMaterial {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false)
    private InstituteSession session;

    @Column(name = "session_id", insertable = false, updatable = false, nullable = false)
    private UUID sessionId;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(nullable = false, length = 1000)
    private String url;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected InstituteSessionMaterial() {
    }

    public InstituteSessionMaterial(String name, String url) {
        this.name = name;
        this.url = url;
    }

    public InstituteSessionMaterial(InstituteSession session, String name, String url) {
        this.session = session;
        this.sessionId = session != null ? session.getId() : null;
        this.name = name;
        this.url = url;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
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

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

