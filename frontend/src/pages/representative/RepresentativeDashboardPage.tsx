import {
  BankOutlined,
  BookOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  SafetyCertificateOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import { Card, Col, Row } from "antd";
import { useEffect, useState } from "react";
import { RoleDashboardSidebar } from "../../components/RoleDashboardSidebar";
import { apiClient } from "../../services/apiClient";

type Dashboard = {
  availableTrainings: number;
  myPendingRequests: number;
  myApprovedTrainings: number;
  myCompletedTrainings: number;
  currentRepresentativeStatus: string;
  firmName: string | null;
};

export function RepresentativeDashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);

  useEffect(() => {
    void apiClient
      .get<Dashboard>("/api/representatives/me/dashboard")
      .then((response) => setData(response.data));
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
    },
    {
      key: "availableTrainings",
      label: "Available Trainings",
      value: dashboard.availableTrainings,
      icon: <BookOutlined />,
      accentColor: "#ffd666",
      accentBorder: "rgba(255, 214, 102, 0.45)",
      iconBg: "rgba(255, 214, 102, 0.22)",
    },
    {
      key: "myPendingRequests",
      label: "My Pending Requests",
      value: dashboard.myPendingRequests,
      icon: <ClockCircleOutlined />,
      accentColor: "#ff9c6e",
      accentBorder: "rgba(255, 156, 110, 0.45)",
      iconBg: "rgba(255, 156, 110, 0.22)",
    },
    {
      key: "myApprovedTrainings",
      label: "My Approved Trainings",
      value: dashboard.myApprovedTrainings,
      icon: <CheckCircleOutlined />,
      accentColor: "#95de64",
      accentBorder: "rgba(149, 222, 100, 0.45)",
      iconBg: "rgba(149, 222, 100, 0.22)",
    },
    {
      key: "myCompletedTrainings",
      label: "My Completed Trainings",
      value: dashboard.myCompletedTrainings,
      icon: <TrophyOutlined />,
      accentColor: "#87e8de",
      accentBorder: "rgba(135, 232, 222, 0.45)",
      iconBg: "rgba(135, 232, 222, 0.22)",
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
    },
  ];

  return (
    <Row gutter={16} className="dashboard-cards-row role-dashboard-cards">
      {metrics.map((metric) => (
        <Col span={8} key={metric.key} className="role-dashboard-metric-column">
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
      <RoleDashboardSidebar />
    </Row>
  );
}
