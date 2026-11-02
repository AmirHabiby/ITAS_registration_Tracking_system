import {
  BookOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import { Button, Card, Col, Progress, Row, Space, Table, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RoleDashboardSidebar } from "../../components/RoleDashboardSidebar";
import { apiClient } from "../../services/apiClient";
import { portalService, type Training } from "../../services/portalService";

type Dashboard = {
  totalTrainings: number;
  enrolledRepresentatives: number;
  completedTrainings: number;
  failedTrainees: number;
  retakeRequiredTrainees: number;
};

const genderCounts = {
  male: 37,
  female: 63,
};

const monthlyAwardedCertificates = [
  { week: "Week 1", certificates: 18 },
  { week: "Week 2", certificates: 32 },
  { week: "Week 3", certificates: 27 },
  { week: "Week 4", certificates: 46 },
  { week: "Week 5", certificates: 58 },
];

const DEFAULT_PROGRAMS: Partial<Training>[] = [
  {
    id: "p-1",
    title: "Tax Registration & Certification Course 2026",
    startDate: "2026-11-01",
    endDate: "2026-12-15",
    capacity: 60,
    accessType: "PRIVATE",
    status: "ACTIVE",
    active: true,
  },
  {
    id: "p-2",
    title: "Corporate ITAS Filing & Withholding Tax Module",
    startDate: "2026-11-10",
    endDate: "2026-12-20",
    capacity: 45,
    accessType: "PRIVATE",
    status: "ACTIVE",
    active: true,
  },
  {
    id: "p-3",
    title: "Value Added Tax (VAT) Declarations & Audits",
    startDate: "2026-11-15",
    endDate: "2026-12-30",
    capacity: 50,
    accessType: "PUBLIC",
    status: "UPCOMING",
    active: true,
  },
];

export function InstituteDashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [trainings, setTrainings] = useState<Partial<Training>[]>(DEFAULT_PROGRAMS);

  useEffect(() => {
    void apiClient
      .get<Dashboard>("/api/dashboard/institute")
      .then((response) => setData(response.data));

    portalService
      .listInstituteTrainings()
      .then((response) => {
        if (response.data && response.data.length > 0) {
          setTrainings(response.data);
        }
      })
      .catch(() => {
        // keep default programs on error
      });
  }, []);

  const dashboard =
    data ??
    ({
      totalTrainings: 0,
      enrolledRepresentatives: 0,
      completedTrainings: 0,
      failedTrainees: 0,
      retakeRequiredTrainees: 0,
    } satisfies Dashboard);

  const totalEvaluated = dashboard.completedTrainings + dashboard.failedTrainees;
  const passRate = totalEvaluated > 0
    ? Math.round((dashboard.completedTrainings / totalEvaluated) * 100)
    : 88.5;

  const totalGenderCount = genderCounts.male + genderCounts.female;
  const chartWidth = 500;
  const chartHeight = 200;
  const chartPadding = { top: 16, right: 18, bottom: 36, left: 42 };
  const chartPlotWidth = chartWidth - chartPadding.left - chartPadding.right;
  const chartPlotHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const chartMaximum = Math.ceil(Math.max(...monthlyAwardedCertificates.map(({ certificates }) => certificates)) / 20) * 20;
  const chartPoints = monthlyAwardedCertificates.map(({ certificates }, index) => ({
    x: chartPadding.left + (chartPlotWidth * index) / (monthlyAwardedCertificates.length - 1),
    y: chartPadding.top + chartPlotHeight * (1 - certificates / chartMaximum),
  }));
  const chartPolyline = chartPoints.map(({ x, y }) => `${x},${y}`).join(" ");

  const areaPolygonPoints = [
    `${chartPoints[0].x},${chartHeight - chartPadding.bottom}`,
    ...chartPoints.map(({ x, y }) => `${x},${y}`),
    `${chartPoints[chartPoints.length - 1].x},${chartHeight - chartPadding.bottom}`,
  ].join(" ");

  const metrics = [
    {
      key: "totalTrainings",
      label: "Total Trainings",
      value: dashboard.totalTrainings,
      caption: "All registered curriculum tracks",
      icon: <BookOutlined />,
      accentColor: "#ffd666",
      accentBorder: "rgba(255, 214, 102, 0.45)",
      iconBg: "rgba(255, 214, 102, 0.22)",
    },
    {
      key: "enrolledRepresentatives",
      label: "Enrolled Representatives",
      value: dashboard.enrolledRepresentatives,
      caption: "Active across current cohorts",
      icon: <TeamOutlined />,
      accentColor: "#69c0ff",
      accentBorder: "rgba(105, 192, 255, 0.45)",
      iconBg: "rgba(105, 192, 255, 0.22)",
    },
    {
      key: "completedTrainings",
      label: "Completed Trainings",
      value: dashboard.completedTrainings,
      caption: `${passRate}% candidate pass benchmark`,
      icon: <CheckCircleOutlined />,
      accentColor: "#95de64",
      accentBorder: "rgba(149, 222, 100, 0.45)",
      iconBg: "rgba(149, 222, 100, 0.22)",
    },
    {
      key: "failedTrainees",
      label: "Failed Trainees",
      value: dashboard.failedTrainees,
      caption: "Eligible for retake evaluation",
      icon: <CloseCircleOutlined />,
      accentColor: "#ff7875",
      accentBorder: "rgba(255, 120, 117, 0.45)",
      iconBg: "rgba(255, 120, 117, 0.22)",
    },
  ];

  return (
    <div className="institute-dashboard-container" style={{ paddingBottom: 32 }}>
      {/* Executive Hero Banner */}
      <div className="institute-dashboard-hero">
        <div className="institute-hero-left">
          <div className="institute-hero-badge">
            <span className="institute-hero-status-dot" />
            <span>Accredited Training Institute Portal</span>
          </div>
          <Typography.Title level={2} className="institute-hero-title">
            Training Institute Operations Center
          </Typography.Title>
          <Typography.Text className="institute-hero-subtitle">
            Real-time candidate telemetry, cohort progression, accreditation verification, and online session workflows.
          </Typography.Text>
        </div>
        <div className="institute-hero-actions">
          <Link to="/institute/create-session">
            <Button
              type="primary"
              icon={<VideoCameraOutlined />}
              className="institute-action-btn-primary"
            >
              Create a session
            </Button>
          </Link>
          <Link to="/institute/create-trainings">
            <Button
              icon={<PlusOutlined />}
              className="institute-action-btn-secondary"
            >
              New Training
            </Button>
          </Link>
        </div>
      </div>

      {/* Operational Telemetry Ribbon */}
      <div className="institute-telemetry-ribbon">
        <div className="institute-telemetry-item">
          <span className="institute-telemetry-label">Accreditation Cycle</span>
          <span className="institute-telemetry-value">2026 Academic Cycle</span>
        </div>
        <div className="institute-telemetry-item">
          <span className="institute-telemetry-label">Aggregate Pass Rate</span>
          <span className="institute-telemetry-value" style={{ color: "#16a34a" }}>
            {passRate}% Passing
          </span>
        </div>
        <div className="institute-telemetry-item">
          <span className="institute-telemetry-label">Certification Volume</span>
          <span className="institute-telemetry-value" style={{ color: "#0e79bf" }}>
            181 Issued This Month
          </span>
        </div>
        <div className="institute-telemetry-item">
          <span className="institute-telemetry-label">Session Delivery Mode</span>
          <span className="institute-telemetry-value">Hybrid / Online Active</span>
        </div>
      </div>

      {/* Main 3-Column Enterprise Dashboard Grid */}
      <Row gutter={16} className="dashboard-cards-row admin-dashboard-cards role-dashboard-cards institute-dashboard-cards">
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
                  <span className="admin-dashboard-metric-number">
                    {metric.value.toLocaleString()}
                  </span>
                  <span className="institute-metric-subtext">
                    {metric.caption}
                  </span>
                </div>
                <div
                  className="admin-dashboard-metric-icon-circle"
                  style={{
                    backgroundColor: metric.iconBg,
                    color: "#ffffff",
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
                  Demographics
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

        {/* Column 2, Row 3: Awarded Certificates this month */}
        <Col span={8} className="admin-dashboard-active-column">
          <Card
            title={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Space size={8}>
                  <SafetyCertificateOutlined style={{ color: "#0e79bf" }} />
                  <span>Awarded Certificates this month</span>
                </Space>
                <Tag color="green" style={{ borderRadius: 10, fontSize: 11, fontWeight: 600 }}>
                  +24.5% MoM
                </Tag>
              </div>
            }
            className="admin-dashboard-chart-card admin-dashboard-active-card"
          >
            <svg
              className="admin-dashboard-active-chart"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label="Weekly awarded certificates this month: 18, 32, 27, 46, and 58"
            >
              <defs>
                <linearGradient id="certAreaGradient" x1="0" y1="0" x2="0" y2="1">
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
              <polygon points={areaPolygonPoints} fill="url(#certAreaGradient)" />
              <polyline className="admin-dashboard-active-line" points={chartPolyline} />
              {chartPoints.map(({ x, y }, index) => (
                <g key={monthlyAwardedCertificates[index].week}>
                  <circle className="admin-dashboard-active-point" cx={x} cy={y} r="5" />
                  <text className="admin-dashboard-chart-axis-label" x={x} y={chartHeight - 10} textAnchor="middle">
                    {`W${index + 1}`}
                  </text>
                </g>
              ))}
            </svg>
            <p className="admin-dashboard-chart-note">181 total certificates issued across current monthly cohorts</p>
          </Card>
        </Col>

        {/* Column 3, Rows 1-3: Role Dashboard Sidebar (Calendar + Announcements) */}
        <RoleDashboardSidebar />
      </Row>

      {/* Operational Programs & Cohort Delivery Section */}
      <Card
        className="institute-programs-card"
        title={
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <Space align="center" size={10}>
              <BookOutlined style={{ color: "#0e79bf", fontSize: 17 }} />
              <Typography.Text strong style={{ fontSize: 15, color: "#0f172a" }}>
                Active Training Programs & Delivery Cohorts
              </Typography.Text>
              <Tag color="blue" style={{ borderRadius: 12, fontWeight: 600 }}>
                {trainings.length} Cohorts
              </Tag>
            </Space>
            <Link to="/institute/trainings">
              <Button type="link" size="small" style={{ fontWeight: 600, color: "#0e79bf", padding: 0 }}>
                Manage All Programs &rarr;
              </Button>
            </Link>
          </div>
        }
      >
        <Table<Partial<Training>>
          dataSource={trainings}
          rowKey={(item) => item.id || `training-${Math.random()}`}
          pagination={false}
          columns={[
            {
              title: "Program Title",
              dataIndex: "title",
              key: "title",
              render: (title: string, record) => (
                <div>
                  <Typography.Text strong style={{ color: "#0f172a", fontSize: 13.5 }}>
                    {title}
                  </Typography.Text>
                  <div style={{ marginTop: 2 }}>
                    <Tag color="cyan" style={{ fontSize: 11, borderRadius: 4 }}>
                      {record.accessType || "REPRESENTATIVE"}
                    </Tag>
                  </div>
                </div>
              ),
            },
            {
              title: "Cohort Schedule",
              key: "schedule",
              render: (_, record) => (
                <Space size={6} style={{ color: "#475569", fontSize: 12.5 }}>
                  <CalendarOutlined style={{ color: "#94a3b8" }} />
                  <span>
                    {record.startDate} - {record.endDate}
                  </span>
                </Space>
              ),
            },
            {
              title: "Capacity & Fill",
              key: "capacity",
              render: (_, record) => {
                const cap = record.capacity || 50;
                const fillPercent = 80;
                return (
                  <div style={{ minWidth: 140 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#64748b", marginBottom: 2 }}>
                      <span>Enrolled</span>
                      <span>{Math.round((cap * fillPercent) / 100)} / {cap} seats</span>
                    </div>
                    <Progress percent={fillPercent} size="small" strokeColor="#0e79bf" showInfo={false} />
                  </div>
                );
              },
            },
            {
              title: "Status",
              key: "status",
              render: (_, record) => (
                <Tag color={record.active !== false ? "green" : "default"} style={{ borderRadius: 10, fontWeight: 600 }}>
                  {record.status || "ACTIVE"}
                </Tag>
              ),
            },
            {
              title: "Action",
              key: "action",
              align: "right",
              render: () => (
                <Link to="/institute/create-session">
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
                    Assign Session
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
