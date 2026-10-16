CREATE TABLE system_announcements (
    id UUID PRIMARY KEY,
    announcement_text TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

INSERT INTO system_announcements (id, announcement_text, created_at, updated_at)
SELECT gen_random_uuid(), announcement_text, now(), now()
FROM system_announcement
WHERE announcement_text IS NOT NULL AND trim(announcement_text) <> '';

DROP TABLE system_announcement;
