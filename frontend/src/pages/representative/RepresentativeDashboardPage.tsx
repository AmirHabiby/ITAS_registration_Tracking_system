import {
  BankOutlined,
  BookOutlined,
  FireOutlined,
  RightOutlined,
  RiseOutlined,
  SafetyCertificateOutlined,
  TrophyOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import { Card, Col, Row, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RoleDashboardSidebar } from "../../components/RoleDashboardSidebar";
import { useAuth } from "../../hooks/useAuth";
import { apiClient } from "../../services/apiClient";
import { portalService, type InstituteSession } from "../../services/portalService";

type Dashboard = {
  availableTrainings: number;
  myPendingRequests: number;
  myApprovedTrainings: number;
  myCompletedTrainings: number;
  currentRepresentativeStatus: string;
  firmName: string | null;
};

// Realistic dummy data for trending ITAS training programs
const trendingTrainings = [
  { name: "ITAS Core Administration", count: 195, percent: 36, color: "#0e79bf", code: "ITAS-101" },
  { name: "VAT Compliance & E-Filing", count: 146, percent: 27, color: "#10b981", code: "VAT-204" },
  { name: "Customs & Tariff Procedures", count: 108, percent: 20, color: "#f59e0b", code: "CST-310" },
  { name: "Withholding Tax Auditing", count: 92, percent: 17, color: "#8b5cf6", code: "WHT-140" },
];

const totalTrainees = trendingTrainings.reduce((sum, item) => sum + item.count, 0);

// Weekly training hours progress data with focus topics
const weeklyTrainingProgress = [
  { week: "Week 1", label: "W1", hours: 4.5, focus: "Onboarding & Fundamentals" },
  { week: "Week 2", label: "W2", hours: 7.0, focus: "Tax Code & Portal Setup" },
  { week: "Week 3", label: "W3", hours: 6.0, focus: "Declarations & Filings" },
  { week: "Week 4", label: "W4", hours: 10.5, focus: "Auditing & Case Studies" },
  { week: "Week 5", label: "W5", hours: 13.0, focus: "Live Session Workshops" },
];

const totalTrainingHours = weeklyTrainingProgress.reduce((sum, item) => sum + item.hours, 0);

export function RepresentativeDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<Dashboard | null>(null);
  const [sessions, setSessions] = useState<InstituteSession[]>([]);
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  useEffect(() => {
    void apiClient
      .get<Dashboard>("/api/representatives/me/dashboard")
      .then((response) => setData(response.data));

    portalService
      .listRepresentativeSessions()
      .then((response) => {
        if (response.data) setSessions(response.data);
      })
      .catch(() => {
        // Fallback gracefully if sessions endpoint has transient error
      });
  }, []);

  const dashboard =
    data ??
    ({
      availableTrainings: 0,
      myPendingRequests: 0,
      myApprovedTrainings: 0,
      myCompletedTrainings: 0,
      currentRepresentativeStatus: "REGISTERED",
      firmName: null,
    } satisfies Dashboard);

  // Identify next upcoming session
  const upcomingSession =
    sessions.find((s) => s.status !== "COMPLETED") || (sessions.length > 0 ? sessions[0] : null);

  // Donut chart calculations (circumference for radius 64 is ~402.12)
  const donutCircumference = 402.12;
  let accumulatedOffset = 0;
  const donutSlices = trendingTrainings.map((item) => {
    const dashLength = (item.percent / 100) * donutCircumference;
    const strokeDashoffset = -accumulatedOffset;
    accumulatedOffset += dashLength;
    return {
      ...item,
      strokeDasharray: `${dashLength} ${donutCircumference}`,
      strokeDashoffset: `${strokeDashoffset}`,
    };
  });

  // Weekly progress area chart calculations
  const chartWidth = 500;
  const chartHeight = 200;
  const chartPadding = { top: 24, right: 20, bottom: 36, left: 44 };
  const chartPlotWidth = chartWidth - chartPadding.left - chartPadding.right;
  const chartPlotHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const chartMaximum = 16; // 16 hours max scale for weekly progress
  const chartPoints = weeklyTrainingProgress.map(({ hours }, index) => ({
    x: chartPadding.left + (chartPlotWidth * index) / (weeklyTrainingProgress.length - 1),
    y: chartPadding.top + chartPlotHeight * (1 - hours / chartMaximum),
    hours,
  }));
  const chartPolyline = chartPoints.map(({ x, y }) => `${x},${y}`).join(" ");

  const areaPolygonPoints = [
    `${chartPoints[0].x},${chartHeight - chartPadding.bottom}`,
    ...chartPoints.map(({ x, y }) => `${x},${y}`),
    `${chartPoints[chartPoints.length - 1].x},${chartHeight - chartPadding.bottom}`,
  ].join(" ");

  const metrics = [
    {
      key: "firm",
      label: "Assigned Firm",
      value: dashboard.firmName ?? "No firm assigned",
      icon: <BankOutlined />,
      accentColor: "#69c0ff",
      accentBorder: "rgba(105, 192, 255, 0.45)",
      iconBg: "rgba(105, 192, 255, 0.22)",
      isText: true,
      tag: "Enterprise Link",
      tagColor: "blue",
    },
    {
      key: "availableTrainings",
      label: "Available Trainings",
      value: dashboard.availableTrainings,
      icon: <BookOutlined />,
      accentColor: "#ffd666",
      accentBorder: "rgba(255, 214, 102, 0.45)",
      iconBg: "rgba(255, 214, 102, 0.22)",
      tag: "Enrollment Open",
      tagColor: "gold",
    },
    {
      key: "myCompletedTrainings",
      label: "My Completed Trainings",
      value: dashboard.myCompletedTrainings,
      icon: <TrophyOutlined />,
      accentColor: "#87e8de",
      accentBorder: "rgba(135, 232, 222, 0.45)",
      iconBg: "rgba(135, 232, 222, 0.22)",
      tag: "Accredited",
      tagColor: "cyan",
    },
    {
      key: "status",
      label: "Representative Status",
      value: (dashboard.currentRepresentativeStatus || "REGISTERED").replaceAll("_", " "),
      icon: <SafetyCertificateOutlined />,
      accentColor: "#d3adf7",
      accentBorder: "rgba(211, 173, 247, 0.45)",
      iconBg: "rgba(211, 173, 247, 0.22)",
      isText: true,
      tag: "Compliant & Active",
      tagColor: "purple",
    },
  ];

  return (
    <div className="rep-dashboard-alive-container">
      {/* Dynamic Alive Hero Banner */}
      <div className="rep-alive-hero">
        <div className="rep-alive-hero-left">
          <Typography.Title level={3} className="rep-alive-hero-title">
            Welcome back, {user?.displayName || "Representative"}!
          </Typography.Title>
        </div>

        <div className="rep-alive-hero-actions">
          <Link
            to="/representative/sessions"
            className="rep-alive-action-btn rep-alive-action-primary rep-alive-action-sessions"
            style={{ backgroundColor: "#BE5103", borderColor: "#BE5103" }}
          >
            <VideoCameraOutlined />
            <span>Online Sessions</span>
            <span className="rep-alive-live-badge">LIVE</span>
          </Link>
          <Link to="/representative/trainings" className="rep-alive-action-btn rep-alive-action-secondary">
            <BookOutlined />
            <span>Browse Trainings</span>
          </Link>
          <Link to="/representative/certificates" className="rep-alive-action-btn rep-alive-action-secondary">
            <TrophyOutlined />
            <span>Certificates</span>
          </Link>
        </div>
      </div>

      {/* Dynamic Upcoming Live Session Banner (Shown only when a session is scheduled) */}
      {upcomingSession && (
        <div className="rep-alive-session-strip">
          <div className="rep-alive-session-strip-left">
            <div className="rep-alive-camera-glow">
              <VideoCameraOutlined />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <strong style={{ color: "#0f172a", fontSize: 13.5 }}>
                  Upcoming Session: {upcomingSession.title}
                </strong>
                <Tag color="processing" style={{ borderRadius: 10, fontSize: 11 }}>
                  Scheduled
                </Tag>
              </div>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                {upcomingSession.trainingTitle || "ITAS Training Track"} • Date: {upcomingSession.sessionDate} at {upcomingSession.startTime}
              </span>
            </div>
          </div>
          <Link
            to="/representative/sessions"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 12.5,
              fontWeight: 700,
              color: "#BE5103",
            }}
          >
            Enter Session Room <RightOutlined style={{ fontSize: 10 }} />
          </Link>
        </div>
      )}

      {/* Main 3-Column Dashboard Grid */}
      <Row gutter={16} className="dashboard-cards-row admin-dashboard-cards role-dashboard-cards">
        {metrics.map((metric, index) => (
          <Col
            span={8}
            key={metric.key}
            className={index % 2 === 0 ? "admin-dashboard-card-column-1" : "admin-dashboard-card-column-2"}
          >
            <Card
              className="admin-dashboard-metric-card rep-alive-metric-card"
              style={{
                borderColor: metric.accentBorder,
                borderLeftColor: metric.accentColor,
              }}
            >
              <div className="admin-dashboard-metric-inner">
                <div className="admin-dashboard-metric-info">
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <span className="admin-dashboard-metric-label">{metric.label}</span>
                    {metric.tag && (
                      <Tag
                        color={metric.tagColor}
                        style={{
                          borderRadius: 8,
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "0 6px",
                          lineHeight: "16px",
                        }}
                      >
                        {metric.tag}
                      </Tag>
                    )}
                  </div>
                  <span className={`admin-dashboard-metric-number ${metric.isText ? "is-text" : ""}`}>
                    {typeof metric.value === "number" ? metric.value.toLocaleString() : metric.value}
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

        {/* Column 1, Row 3: Trending Trainings (Pie / Donut Chart) */}
        <Col span={8} className="admin-dashboard-gender-column">
          <Card
            title={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <FireOutlined style={{ color: "#0e79bf" }} />
                  <span>Trending Trainings</span>
                </span>
                <Tag color="blue" style={{ borderRadius: 10, fontSize: 11, fontWeight: 600 }}>
                  Top In-Demand
                </Tag>
              </div>
            }
            className="admin-dashboard-chart-card admin-dashboard-gender-card rep-alive-chart-card"
          >
            <div className="admin-dashboard-gender-chart">
              <svg
                className="admin-dashboard-gender-donut"
                viewBox="0 0 180 180"
                role="img"
                aria-label={`Trending trainings: ${trendingTrainings.map((t) => `${t.name} (${t.percent}%)`).join(", ")}`}
              >
                <defs>
                  <filter id="repDonutGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#0e79bf" floodOpacity="0.3" />
                  </filter>
                </defs>
                <circle className="admin-dashboard-donut-track" cx="90" cy="90" r="64" />
                {donutSlices.map((slice, index) => {
                  const isHovered = hoveredSlice === index;
                  return (
                    <circle
                      key={slice.name}
                      className="rep-alive-donut-slice"
                      cx="90"
                      cy="90"
                      r="64"
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={isHovered ? 24 : 20}
                      strokeDasharray={slice.strokeDasharray}
                      strokeDashoffset={slice.strokeDashoffset}
                      transform="rotate(-90 90 90)"
                      filter={isHovered ? "url(#repDonutGlow)" : undefined}
                      opacity={hoveredSlice === null || isHovered ? 1 : 0.65}
                      onMouseEnter={() => setHoveredSlice(index)}
                      onMouseLeave={() => setHoveredSlice(null)}
                    />
                  );
                })}
                {hoveredSlice !== null ? (
                  <>
                    <text
                      className="admin-dashboard-donut-total"
                      x="90"
                      y="82"
                      textAnchor="middle"
                      style={{ fill: trendingTrainings[hoveredSlice].color, fontSize: 22, fontWeight: 800 }}
                    >
                      {trendingTrainings[hoveredSlice].count}
                    </text>
                    <text
                      className="admin-dashboard-donut-caption"
                      x="90"
                      y="100"
                      textAnchor="middle"
                      style={{ fontWeight: 700, fill: "#0f172a" }}
                    >
                      {trendingTrainings[hoveredSlice].percent}% share
                    </text>
                    <text
                      className="admin-dashboard-donut-caption"
                      x="90"
                      y="114"
                      textAnchor="middle"
                      style={{ fontSize: 9, fill: "#64748b" }}
                    >
                      {trendingTrainings[hoveredSlice].code}
                    </text>
                  </>
                ) : (
                  <>
                    <text className="admin-dashboard-donut-total" x="90" y="87" textAnchor="middle">
                      {totalTrainees.toLocaleString()}
                    </text>
                    <text className="admin-dashboard-donut-caption" x="90" y="106" textAnchor="middle">
                      trainees enrolled
                    </text>
                  </>
                )}
              </svg>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  flex: 1,
                  minWidth: 0,
                  paddingLeft: 8,
                }}
                aria-label="Trending trainings legend"
              >
                {trendingTrainings.map((item, index) => {
                  const isHovered = hoveredSlice === index;
                  return (
                    <div
                      key={item.name}
                      className={`rep-alive-legend-row ${isHovered ? "is-active" : ""}`}
                      onMouseEnter={() => setHoveredSlice(index)}
                      onMouseLeave={() => setHoveredSlice(null)}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "3px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                          fontSize: "0.8rem",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "7px",
                            minWidth: 0,
                            overflow: "hidden",
                          }}
                        >
                          <span
                            style={{
                              width: "9px",
                              height: "9px",
                              borderRadius: "50%",
                              backgroundColor: item.color,
                              flexShrink: 0,
                              boxShadow: isHovered ? `0 0 6px ${item.color}` : "none",
                              transition: "box-shadow 0.2s ease",
                            }}
                          />
                          <span
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              color: isHovered ? "#0f172a" : "#596579",
                              fontWeight: isHovered ? 700 : 500,
                            }}
                            title={item.name}
                          >
                            {item.name}
                          </span>
                        </div>
                        <strong style={{ color: "#172b4d", fontSize: "0.82rem", flexShrink: 0 }}>
                          {item.percent}%
                        </strong>
                      </div>
                      <div
                        style={{
                          height: 3,
                          width: "100%",
                          background: "#f1f5f9",
                          borderRadius: 2,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${item.percent}%`,
                            background: item.color,
                            borderRadius: 2,
                            transition: "width 0.4s ease",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="admin-dashboard-chart-note">
              {hoveredSlice !== null
                ? `${trendingTrainings[hoveredSlice].name}: ${trendingTrainings[hoveredSlice].count} registered candidates`
                : "Hover segments for real-time enrollment analytics"}
            </p>
          </Card>
        </Col>

        {/* Column 2, Row 3: Weekly Training Progress (Area Line Chart) */}
        <Col span={8} className="admin-dashboard-active-column">
          <Card
            title={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <RiseOutlined style={{ color: "#0e79bf" }} />
                  <span>Weekly Training Progress</span>
                </span>
              </div>
            }
            className="admin-dashboard-chart-card admin-dashboard-active-card rep-alive-chart-card"
          >
            <svg
              className="admin-dashboard-active-chart"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label="Weekly training progress: 4.5h, 7.0h, 6.0h, 10.5h, and 13.0h"
            >
              <defs>
                <linearGradient id="repHoursGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0e79bf" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#0e79bf" stopOpacity="0.0" />
                </linearGradient>
                <filter id="repLineGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0e79bf" floodOpacity="0.4" />
                </filter>
              </defs>
              {[0, 1, 2, 3, 4].map((step) => {
                const y = chartPadding.top + (chartPlotHeight * step) / 4;
                const value = chartMaximum - (chartMaximum * step) / 4;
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
                    <text
                      className="admin-dashboard-chart-axis-label"
                      x={chartPadding.left - 8}
                      y={y + 4}
                      textAnchor="end"
                    >
                      {`${value}h`}
                    </text>
                  </g>
                );
              })}

              {/* Target 12h line */}
              <line
                x1={chartPadding.left}
                x2={chartWidth - chartPadding.right}
                y1={chartPadding.top + chartPlotHeight * (1 - 12 / chartMaximum)}
                y2={chartPadding.top + chartPlotHeight * (1 - 12 / chartMaximum)}
                stroke="#f59e0b"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity={0.65}
              />
              <text
                x={chartWidth - chartPadding.right}
                y={chartPadding.top + chartPlotHeight * (1 - 12 / chartMaximum) - 4}
                textAnchor="end"
                style={{ fill: "#d97706", fontSize: 9, fontWeight: 700 }}
              >
                Target 12h/wk
              </text>

              {/* Area & line */}
              <polygon points={areaPolygonPoints} fill="url(#repHoursGradient)" />
              <polyline
                className="admin-dashboard-active-line"
                points={chartPolyline}
                filter="url(#repLineGlow)"
              />

              {/* Vertical crosshair on hovered point */}
              {hoveredPoint !== null && (
                <line
                  x1={chartPoints[hoveredPoint].x}
                  x2={chartPoints[hoveredPoint].x}
                  y1={chartPadding.top}
                  y2={chartHeight - chartPadding.bottom}
                  stroke="#0e79bf"
                  strokeWidth="1.5"
                  strokeDasharray="2 2"
                  opacity={0.6}
                />
              )}

              {/* Data points */}
              {chartPoints.map(({ x, y, hours }, index) => {
                const isCurrentWeek = index === weeklyTrainingProgress.length - 1;
                const isHovered = hoveredPoint === index;
                return (
                  <g
                    key={weeklyTrainingProgress[index].week}
                    onMouseEnter={() => setHoveredPoint(index)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    style={{ cursor: "pointer" }}
                  >
                    {/* Animated pulse ring on active current week */}
                    {isCurrentWeek && (
                      <circle
                        className="rep-alive-point-pulse"
                        cx={x}
                        cy={y}
                        fill="none"
                        stroke="#0e79bf"
                        strokeWidth="2"
                      />
                    )}
                    {isHovered && (
                      <circle
                        cx={x}
                        cy={y}
                        r="11"
                        fill="#0e79bf"
                        fillOpacity="0.18"
                      />
                    )}
                    <circle
                      className="rep-alive-svg-point"
                      cx={x}
                      cy={y}
                      r={isHovered ? 7 : 5}
                      style={{
                        stroke: isHovered ? "#0284c7" : "#0e79bf",
                        fill: "#ffffff",
                        strokeWidth: isHovered ? 4 : 3,
                      }}
                    />
                    <text
                      x={x}
                      y={y - (isHovered ? 12 : 8)}
                      textAnchor="middle"
                      style={{
                        fill: isHovered ? "#0284c7" : "#0e79bf",
                        fontSize: isHovered ? 11 : 10,
                        fontWeight: 700,
                        transition: "y 0.2s ease, font-size 0.2s ease",
                      }}
                    >
                      {`${hours}h`}
                    </text>
                    <text
                      className="admin-dashboard-chart-axis-label"
                      x={x}
                      y={chartHeight - 12}
                      textAnchor="middle"
                      style={{
                        fontWeight: isHovered || isCurrentWeek ? 700 : 500,
                        fill: isHovered ? "#0e79bf" : undefined,
                      }}
                    >
                      {weeklyTrainingProgress[index].label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
              <p className="admin-dashboard-chart-note" style={{ margin: 0 }}>
                {hoveredPoint !== null ? (
                  <span>
                    <strong>{weeklyTrainingProgress[hoveredPoint].week}:</strong> {weeklyTrainingProgress[hoveredPoint].focus} ({weeklyTrainingProgress[hoveredPoint].hours} hrs)
                  </span>
                ) : (
                  <span>{`${totalTrainingHours.toFixed(1)} total hours logged • Current streak: 5 weeks active`}</span>
                )}
              </p>
              <span style={{ fontSize: 11, color: "#0e79bf", fontWeight: 700 }}>Active Track</span>
            </div>
          </Card>
        </Col>

        {/* Column 3, Rows 1-3: Role Dashboard Sidebar (Calendar + Notifications) */}
        <RoleDashboardSidebar />
      </Row>
    </div>
  );
}
