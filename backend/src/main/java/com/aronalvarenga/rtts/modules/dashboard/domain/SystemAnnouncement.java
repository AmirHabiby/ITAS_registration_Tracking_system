package com.aronalvarenga.rtts.modules.dashboard.domain;

import com.aronalvarenga.rtts.shared.domain.AuditableEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "system_announcements")
public class SystemAnnouncement extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "announcement_text", nullable = false, columnDefinition = "TEXT")
    private String text;

    protected SystemAnnouncement() {
    }

    public SystemAnnouncement(String text) {
        updateText(text);
    }

    public void updateText(String text) {
        if (text == null) {
            throw new IllegalArgumentException("Announcement text is required");
        }
        this.text = text;
    }

    public UUID getId() {
        return id;
    }

    public String getText() {
        return text;
    }
}
