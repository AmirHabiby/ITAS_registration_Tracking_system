import { Alert, List } from "antd";
import { useEffect, useState } from "react";
import { portalService, type SystemAnnouncement as SystemAnnouncementType } from "../services/portalService";

export function SystemAnnouncement() {
  const [announcements, setAnnouncements] = useState<SystemAnnouncementType[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    portalService.getSystemAnnouncement()
      .then((response) => {
        if (active) setAnnouncements(response.data);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return <Alert type="error" showIcon message="Unable to load system notifications." />;
  }
  if (!announcements?.length) {
    return (
      <Alert
        className="system-announcement system-announcement--empty"
        type="info"
        showIcon
        message="No current system notification"
        description="There are no system-wide announcements right now."
      />
    );
  }

  return (
    <List
      className="dashboard-notification-list"
      size="small"
      dataSource={announcements}
      renderItem={(announcement) => (
        <List.Item key={announcement.id}>
          <span className="dashboard-notification-list-text">{announcement.text}</span>
        </List.Item>
      )}
    />
  );
}
