import { Calendar, Card, Col } from "antd";
import { SystemAnnouncement } from "./SystemAnnouncement";

export function RoleDashboardSidebar({ className = "" }: { className?: string }) {
  return (
    <Col span={8} className={`role-dashboard-third-column admin-dashboard-third-column ${className}`.trim()}>
      <Card title="Calendar" className="role-dashboard-calendar-card admin-dashboard-calendar-card">
        <Calendar className="admin-dashboard-calendar" fullscreen={false} />
      </Card>
      <Card title="Notification" className="role-dashboard-notification-card admin-dashboard-notification-card">
        <SystemAnnouncement />
      </Card>
    </Col>
  );
}
