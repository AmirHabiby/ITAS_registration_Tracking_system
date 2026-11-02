import {
  BankOutlined,
  BookOutlined,
  DeleteOutlined,
  MailOutlined,
  PlusOutlined,
  SolutionOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Button,
  Calendar,
  Card,
  Col,
  Input,
  List,
  Row,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient } from "../../services/apiClient";
import { portalService, type Institute, type SystemAnnouncement } from "../../services/portalService";

type Dashboard = {
  totalRepresentatives: number;
  totalDelegators: number;
  totalTrainingInstitutes: number;
  totalTrainings: number;
  totalTrainedRepresentatives: number;
  totalAgents: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
};

const genderCounts = {
  male: 37,
  female: 63,
};

const monthlyActiveUsers = [
  { week: "Week 1", users: 118 },
  { week: "Week 2", users: 156 },
  { week: "Week 3", users: 143 },
  { week: "Week 4", users: 204 },
  { week: "Week 5", users: 231 },
];

const DEFAULT_INSTITUTES: Institute[] = [
  { id: "inst-1", name: "National Tax Administration Academy", contactEmail: "admin@ntaa.gov.org", active: true },
  { id: "inst-2", name: "Federal Institute of Taxation & Compliance", contactEmail: "contact@fitc-edu.org", active: true },
  { id: "inst-3", name: "Chartered Center for ITAS Certification", contactEmail: "support@itas-center.org", active: true },
  { id: "inst-4", name: "East Africa Public Finance Training Institute", contactEmail: "info@eapfti.org", active: true },
];

export function AdminDashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [announcements, setAnnouncements] = useState<SystemAnnouncement[]>([]);
  const [announcementDraft, setAnnouncementDraft] = useState("");
  const [announcementLoading, setAnnouncementLoading] = useState(true);
  const [announcementSaving, setAnnouncementSaving] = useState(false);
  const [deletingAnnouncementId, setDeletingAnnouncementId] = useState<string | null>(null);
  const [announcementError, setAnnouncementError] = useState<string | null>(null);
  const [institutes, setInstitutes] = useState<Institute[]>(DEFAULT_INSTITUTES);

  useEffect(() => {
    void apiClient
      .get<Dashboard>("/api/dashboard/admin")
      .then((response) => setData(response.data));

    portalService
      .listInstitutes()
      .then((response) => {
        if (response.data && response.data.length > 0) {
          setInstitutes(response.data);
        }
      })
      .catch(() => {
        // fallback used on error
      });
  }, []);

  function loadAnnouncements(isMounted = true) {
    portalService
      .getSystemAnnouncement()
      .then((response) => {
        if (isMounted) setAnnouncements(response.data);
      })
      .catch(() => {
        if (isMounted) setAnnouncementError("Unable to load the system notifications.");
      })
      .finally(() => {
        if (isMounted) setAnnouncementLoading(false);
      });
  }

  useEffect(() => {
    let active = true;
    loadAnnouncements(active);

    function onAnnouncementCreated() {
      if (active) loadAnnouncements(active);
    }
    window.addEventListener("rtts:announcement-created", onAnnouncementCreated);

    return () => {
      active = false;
      window.removeEventListener("rtts:announcement-created", onAnnouncementCreated);
    };
  }, []);

  async function saveAnnouncement() {
    const text = announcementDraft.trim();
    if (!text) return;
    setAnnouncementSaving(true);
    setAnnouncementError(null);
    try {
      const response = await portalService.createSystemAnnouncement(text);
      setAnnouncements((current) => [response.data, ...current]);
      setAnnouncementDraft("");
      message.success("Notification saved.");
    } catch {
      setAnnouncementError("Unable to save the system notification. Please try again.");
    } finally {
      setAnnouncementSaving(false);
    }
  }

  async function deleteAnnouncement(id: string) {
    setDeletingAnnouncementId(id);
    setAnnouncementError(null);
    try {
      await portalService.deleteSystemAnnouncement(id);
      setAnnouncements((current) => current.filter((announcement) => announcement.id !== id));
      message.success("Notification removed.");
    } catch {
      setAnnouncementError("Unable to remove the notification. Please try again.");
    } finally {
      setDeletingAnnouncementId(null);
    }
  }

  const dashboard =
    data ??
    ({
      totalRepresentatives: 0,
      totalDelegators: 0,
      totalTrainingInstitutes: 0,
      totalTrainings: 0,
      totalTrainedRepresentatives: 0,
      totalAgents: 0,
      pendingRequests: 0,
      approvedRequests: 0,
      rejectedRequests: 0,
    } satisfies Dashboard);

  const totalGenderCount = genderCounts.male + genderCounts.female;
  const chartWidth = 500;
  const chartHeight = 200;
  const chartPadding = { top: 16, right: 18, bottom: 36, left: 42 };
  const chartPlotWidth = chartWidth - chartPadding.left - chartPadding.right;
  const chartPlotHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const chartMaximum = Math.ceil(Math.max(...monthlyActiveUsers.map(({ users }) => users)) / 50) * 50;
  const chartPoints = monthlyActiveUsers.map(({ users }, index) => ({
    x: chartPadding.left + (chartPlotWidth * index) / (monthlyActiveUsers.length - 1),
    y: chartPadding.top + chartPlotHeight * (1 - users / chartMaximum),
  }));
  const chartPolyline = chartPoints.map(({ x, y }) => `${x},${y}`).join(" ");

  const areaPolygonPoints = [
    `${chartPoints[0].x},${chartHeight - chartPadding.bottom}`,
    ...chartPoints.map(({ x, y }) => `${x},${y}`),
    `${chartPoints[chartPoints.length - 1].x},${chartHeight - chartPadding.bottom}`,
  ].join(" ");

  const metrics = [
    {
      key: "totalRepresentatives",
      label: "Total Representatives",
      value: dashboard.totalRepresentatives,
      caption: "Registered tax representatives",
      icon: <TeamOutlined />,
      accentColor: "#69c0ff",
      accentBorder: "rgba(105, 192, 255, 0.45)",
      iconBg: "rgba(105, 192, 255, 0.22)",
      iconColor: "#ffffff",
    },
    {
      key: "totalDelegators",
      label: "Total Delegators",
      value: dashboard.totalDelegators,
      caption: "Authorized delegation principals",
      icon: <SolutionOutlined />,
      accentColor: "#d3adf7",
      accentBorder: "rgba(211, 173, 247, 0.45)",
      iconBg: "rgba(211, 173, 247, 0.22)",
      iconColor: "#ffffff",
    },
    {
      key: "totalTrainingInstitutes",
      label: "Total Training Institutes",
      value: dashboard.totalTrainingInstitutes,
      caption: "Accredited educational partners",
      icon: <BankOutlined />,
      accentColor: "#87e8de",
      accentBorder: "rgba(135, 232, 222, 0.45)",
      iconBg: "rgba(135, 232, 222, 0.22)",
      iconColor: "#ffffff",
    },
    {
      key: "totalTrainings",
      label: "Total Trainings",
      value: dashboard.totalTrainings,
      caption: "System-wide published courses",
      icon: <BookOutlined />,
      accentColor: "#ffd666",
      accentBorder: "rgba(255, 214, 102, 0.45)",
      iconBg: "rgba(255, 214, 102, 0.22)",
      iconColor: "#ffffff",
    },
  ];

  return (
    <div className="admin-dashboard-container" style={{ paddingBottom: 32 }}>
      {/* Executive Hero Banner */}
      <div className="admin-dashboard-hero">
        <div className="admin-hero-left" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div className="admin-hero-badge" style={{ marginBottom: 2, width: "fit-content" }}>
            <span className="admin-hero-status-dot" />
            <span>System Administrator Command Center</span>
          </div>
          <Typography.Title level={3} className="admin-hero-title" style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
            System Administration & Operational Command
          </Typography.Title>
          <Typography.Text className="admin-hero-subtitle" style={{ margin: 0, fontSize: 12.5, color: "#64748b" }}>
            Enterprise governance, tax agent delegation telemetry, and institutional oversight.
          </Typography.Text>
        </div>
        <div className="admin-hero-actions">
          <Link to="/admin/users">
            <Button
              type="primary"
              icon={<UserOutlined />}
              className="admin-action-btn-primary"
            >
              Manage User
            </Button>
          </Link>
          <Link to="/admin/firms">
            <Button
              icon={<BankOutlined />}
              className="admin-action-btn-secondary"
            >
              Manage Firm
            </Button>
          </Link>
          <Link to="/admin/create-trainings">
            <Button
              icon={<PlusOutlined />}
              className="admin-action-btn-secondary"
            >
              New Training
            </Button>
          </Link>
        </div>
      </div>

      {/* Main 3-Column Dashboard Grid */}
      <Row gutter={16} className="dashboard-cards-row admin-dashboard-cards">
        {metrics.map((metric, index) => (
          <Col
            span={8}
            key={metric.key}
            className={index % 2 === 0 ? "admin-dashboard-card-column-1" : "admin-dashboard-card-column-2"}
          >
            <Card
              className="admin-dashboard-metric-card"
              style={{
                borderColor: metric.accentBorder,
                borderLeftColor: metric.accentColor,
              }}
            >
              <div className="admin-dashboard-metric-inner">
                <div className="admin-dashboard-metric-info">
                  <span className="admin-dashboard-metric-label">{metric.label}</span>
                  <span className="admin-dashboard-metric-number">{metric.value.toLocaleString()}</span>
                  <span className="admin-metric-subtext">{metric.caption}</span>
                </div>
                <div
                  className="admin-dashboard-metric-icon-circle"
                  style={{
                    backgroundColor: metric.iconBg,
                    color: metric.iconColor,
                  }}
                >
                  {metric.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}

        {/* Column 1, Row 3: Registered by gender */}
        <Col span={8} className="admin-dashboard-gender-column">
          <Card
            title={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>Registered by gender</span>
                <Tag color="blue" style={{ borderRadius: 10, fontSize: 11, fontWeight: 600 }}>
                  National Register
                </Tag>
              </div>
            }
            className="admin-dashboard-chart-card admin-dashboard-gender-card"
          >
            <div className="admin-dashboard-gender-chart">
              <svg
                className="admin-dashboard-gender-donut"
                viewBox="0 0 180 180"
                role="img"
                aria-label={`Registered representatives: ${genderCounts.male} male and ${genderCounts.female} female`}
              >
                <circle className="admin-dashboard-donut-track" cx="90" cy="90" r="64" />
                <circle
                  className="admin-dashboard-donut-male"
                  cx="90"
                  cy="90"
                  r="64"
                  strokeDasharray={`${(genderCounts.male / totalGenderCount) * 402.12} 402.12`}
                  transform="rotate(-90 90 90)"
                />
                <circle
                  className="admin-dashboard-donut-female"
                  cx="90"
                  cy="90"
                  r="64"
                  strokeDasharray={`${(genderCounts.female / totalGenderCount) * 402.12} 402.12`}
                  strokeDashoffset={`${-((genderCounts.male / totalGenderCount) * 402.12)}`}
                  transform="rotate(-90 90 90)"
                />
                <text className="admin-dashboard-donut-total" x="90" y="88" textAnchor="middle">
                  {totalGenderCount.toLocaleString()}
                </text>
                <text className="admin-dashboard-donut-caption" x="90" y="108" textAnchor="middle">
                  registered
                </text>
              </svg>
              <div className="admin-dashboard-gender-legend" aria-label="Gender counts">
                <div className="admin-dashboard-legend-item">
                  <span className="admin-dashboard-legend-dot admin-dashboard-legend-dot-male" />
                  <span>Male</span>
                  <strong>
                    {genderCounts.male.toLocaleString()} ({Math.round((genderCounts.male / totalGenderCount) * 100)}%)
                  </strong>
                </div>
                <div className="admin-dashboard-legend-item">
                  <span className="admin-dashboard-legend-dot admin-dashboard-legend-dot-female" />
                  <span>Female</span>
                  <strong>
                    {genderCounts.female.toLocaleString()} ({Math.round((genderCounts.female / totalGenderCount) * 100)}%)
                  </strong>
                </div>
              </div>
            </div>
            <p className="admin-dashboard-chart-note">Verified national candidate register</p>
          </Card>
        </Col>

        {/* Column 2, Row 3: Active users this month */}
        <Col span={8} className="admin-dashboard-active-column">
          <Card
            title={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>Active users this month</span>
                <Tag color="green" style={{ borderRadius: 10, fontSize: 11, fontWeight: 600 }}>
                  +18.2% Growth
                </Tag>
              </div>
            }
            className="admin-dashboard-chart-card admin-dashboard-active-card"
          >
            <svg
              className="admin-dashboard-active-chart"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label="Weekly active users this month: 118, 156, 143, 204, and 231"
            >
              <defs>
                <linearGradient id="adminActiveGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0e79bf" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#0e79bf" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {[0, 1, 2, 3].map((step) => {
                const y = chartPadding.top + (chartPlotHeight * step) / 3;
                const value = chartMaximum - (chartMaximum * step) / 3;
                return (
                  <g key={step}>
                    <line
                      className="admin-dashboard-chart-gridline"
                      x1={chartPadding.left}
                      x2={chartWidth - chartPadding.right}
                      y1={y}
                      y2={y}
                      strokeDasharray="4 4"
                    />
                    <text className="admin-dashboard-chart-axis-label" x={chartPadding.left - 8} y={y + 4} textAnchor="end">
                      {Math.round(value)}
                    </text>
                  </g>
                );
              })}
              <polygon points={areaPolygonPoints} fill="url(#adminActiveGradient)" />
              <polyline className="admin-dashboard-active-line" points={chartPolyline} />
              {chartPoints.map(({ x, y }, index) => (
                <g key={monthlyActiveUsers[index].week}>
                  <circle className="admin-dashboard-active-point" cx={x} cy={y} r="5" />
                  <text className="admin-dashboard-chart-axis-label" x={x} y={chartHeight - 10} textAnchor="middle">
                    {`W${index + 1}`}
                  </text>
                </g>
              ))}
            </svg>
            <p className="admin-dashboard-chart-note">852 total active user sessions across 5 weekly intervals</p>
          </Card>
        </Col>

        {/* Column 3, Rows 1-3: Calendar & Notification Hub */}
        <Col span={8} className="admin-dashboard-third-column">
          <Card title="Calendar" className="admin-dashboard-calendar-card">
            <Calendar className="admin-dashboard-calendar" fullscreen={false} />
          </Card>
          <Card title="Notification" className="admin-dashboard-notification-card">
            {announcementError && <Alert type="error" showIcon message={announcementError} />}
            <Input.TextArea
              aria-label="System-wide notification"
              value={announcementDraft}
              onChange={(event) => setAnnouncementDraft(event.target.value)}
              placeholder="Write a notification to display on every role's main dashboard."
              maxLength={2000}
              showCount
              rows={4}
              disabled={announcementLoading || announcementSaving}
            />
            <Button
              className="admin-dashboard-notification-save"
              type="primary"
              loading={announcementSaving}
              disabled={announcementLoading || !announcementDraft.trim()}
              onClick={() => void saveAnnouncement()}
            >
              Save notification
            </Button>
            <List
              className="dashboard-notification-list"
              size="small"
              loading={announcementLoading}
              locale={{ emptyText: "No notifications posted yet." }}
              dataSource={announcements}
              renderItem={(announcement) => (
                <List.Item
                  key={announcement.id}
                  actions={[
                    <Button
                      key="delete"
                      type="text"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      loading={deletingAnnouncementId === announcement.id}
                      onClick={() => void deleteAnnouncement(announcement.id)}
                      aria-label="Delete notification"
                    />,
                  ]}
                >
                  <span className="dashboard-notification-list-text">{announcement.text}</span>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      {/* Accredited Institutions & Educational Partners Section */}
      <Card
        className="admin-programs-card"
        title={
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <Space align="center" size={10}>
              <BankOutlined style={{ color: "#0e79bf", fontSize: 17 }} />
              <Typography.Text strong style={{ fontSize: 15, color: "#0f172a" }}>
                Accredited Educational Institutions & Partner Registry
              </Typography.Text>
              <Tag color="blue" style={{ borderRadius: 12, fontWeight: 600 }}>
                {institutes.length} Institutions
              </Tag>
            </Space>
            <Link to="/admin/institutes">
              <Button type="link" size="small" style={{ fontWeight: 600, color: "#0e79bf", padding: 0 }}>
                Manage Institutions &rarr;
              </Button>
            </Link>
          </div>
        }
      >
        <Table<Institute>
          dataSource={institutes}
          rowKey="id"
          pagination={false}
          columns={[
            {
              title: "Institution Name",
              dataIndex: "name",
              key: "name",
              render: (name: string) => (
                <Space size={8}>
                  <BankOutlined style={{ color: "#0e79bf", fontSize: 15 }} />
                  <Typography.Text strong style={{ color: "#0f172a", fontSize: 13.5 }}>
                    {name}
                  </Typography.Text>
                </Space>
              ),
            },
            {
              title: "Contact Email",
              dataIndex: "contactEmail",
              key: "contactEmail",
              render: (email: string) => (
                <Space size={6} style={{ color: "#475569", fontSize: 13 }}>
                  <MailOutlined style={{ color: "#94a3b8" }} />
                  <span>{email}</span>
                </Space>
              ),
            },
            {
              title: "Accreditation Status",
              key: "status",
              render: () => (
                <Tag color="green" style={{ borderRadius: 10, fontWeight: 600 }}>
                  Certified Partner
                </Tag>
              ),
            },
            {
              title: "Curriculum Scope",
              key: "scope",
              render: () => (
                <Tag color="blue" style={{ borderRadius: 6, fontSize: 11.5 }}>
                  ITAS & Tax Compliance
                </Tag>
              ),
            },
            {
              title: "Action",
              key: "action",
              align: "right",
              render: () => (
                <Link to="/admin/create-trainings">
                  <Button
                    size="small"
                    type="primary"
                    style={{
                      backgroundColor: "#ea580c",
                      borderColor: "#ea580c",
                      borderRadius: 6,
                      fontWeight: 600,
                      fontSize: 12,
                    }}
                  >
                    Assign Training
                  </Button>
                </Link>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
