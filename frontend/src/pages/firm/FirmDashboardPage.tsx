import {
  BookOutlined,
  CheckCircleOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import { Card, Col, Row } from "antd";
import { useEffect, useState } from "react";
import { RoleDashboardSidebar } from "../../components/RoleDashboardSidebar";
import { portalService, type FirmDashboard } from "../../services/portalService";

export function FirmDashboardPage() {
  const [data, setData] = useState<FirmDashboard | null>(null);
  useEffect(() => {
    void portalService.firmDashboard().then((response) => setData(response.data));
  }, []);

  const dashboard =
    data ??
    ({
      totalStaff: 0,
      trainedStaff: 0,
      staffInTraining: 0,
      assignedStaff: 0,
      availableTrainedStaff: 0,
      delegated: false,
    } satisfies FirmDashboard);

  const metrics = [
    {
      key: "totalStaff",
      label: "Total Staff",
      value: dashboard.totalStaff,
      icon: <TeamOutlined />,
      accentColor: "#69c0ff",
      accentBorder: "rgba(105, 192, 255, 0.45)",
      iconBg: "rgba(105, 192, 255, 0.22)",
    },
    {
      key: "trainedStaff",
      label: "Trained Staff",
      value: dashboard.trainedStaff,
      icon: <CheckCircleOutlined />,
      accentColor: "#95de64",
      accentBorder: "rgba(149, 222, 100, 0.45)",
      iconBg: "rgba(149, 222, 100, 0.22)",
    },
    {
      key: "staffInTraining",
      label: "In Training",
      value: dashboard.staffInTraining,
      icon: <BookOutlined />,
      accentColor: "#ffd666",
      accentBorder: "rgba(255, 214, 102, 0.45)",
      iconBg: "rgba(255, 214, 102, 0.22)",
    },
    {
      key: "assignedStaff",
      label: "Assigned Staff",
      value: dashboard.assignedStaff,
      icon: <SafetyCertificateOutlined />,
      accentColor: "#d3adf7",
      accentBorder: "rgba(211, 173, 247, 0.45)",
      iconBg: "rgba(211, 173, 247, 0.22)",
    },
    {
      key: "availableTrainedStaff",
      label: "Available Trained",
      value: dashboard.availableTrainedStaff,
      icon: <TrophyOutlined />,
      accentColor: "#87e8de",
      accentBorder: "rgba(135, 232, 222, 0.45)",
      iconBg: "rgba(135, 232, 222, 0.22)",
    },
  ];

  return (
    <>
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
                  <span className="admin-dashboard-metric-number">
                    {metric.value.toLocaleString()}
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
      <div
        className={`firm-delegation-status ${dashboard.delegated ? "is-active" : "is-inactive"}`}
        role="status"
        aria-live="polite"
      >
        <span className="firm-delegation-status__dot" aria-hidden="true" />
        <span className="firm-delegation-status__copy">
          <strong>{dashboard.delegated ? "Firm delegated" : "No active delegation"}</strong>
          <small>
            {dashboard.delegated
              ? "Delegation is currently available"
              : "Waiting for a delegator assignment"}
          </small>
        </span>
      </div>
    </>
  );
}
