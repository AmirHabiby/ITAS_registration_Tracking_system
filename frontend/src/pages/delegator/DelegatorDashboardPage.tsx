import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Card, Col, Row, Space } from "antd";
import { useEffect, useState } from "react";
import { RoleDashboardSidebar } from "../../components/RoleDashboardSidebar";
import { apiClient } from "../../services/apiClient";
import { DelegatorAssessmentOutcomes } from "./DelegatorAssessmentOutcomes";

type Dashboard = {
  pendingTrainingRequests: number;
  approvedTrainingRequests: number;
  rejectedTrainingRequests: number;
  trainedRepresentatives: number;
  delegatedAgents: number;
};

export function DelegatorDashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);

  useEffect(() => {
    void apiClient
      .get<Dashboard>("/api/dashboard/delegator")
      .then((response) => setData(response.data));
  }, []);

  const dashboard =
    data ??
    ({
      pendingTrainingRequests: 0,
      approvedTrainingRequests: 0,
      rejectedTrainingRequests: 0,
      trainedRepresentatives: 0,
      delegatedAgents: 0,
    } satisfies Dashboard);

  const metrics = [
    {
      key: "pendingTrainingRequests",
      label: "Pending Requests",
      value: dashboard.pendingTrainingRequests,
      icon: <ClockCircleOutlined />,
      accentColor: "#ff9c6e",
      accentBorder: "rgba(255, 156, 110, 0.45)",
      iconBg: "rgba(255, 156, 110, 0.22)",
    },
    {
      key: "approvedTrainingRequests",
      label: "Approved Requests",
      value: dashboard.approvedTrainingRequests,
      icon: <CheckCircleOutlined />,
      accentColor: "#95de64",
      accentBorder: "rgba(149, 222, 100, 0.45)",
      iconBg: "rgba(149, 222, 100, 0.22)",
    },
    {
      key: "rejectedTrainingRequests",
      label: "Rejected Requests",
      value: dashboard.rejectedTrainingRequests,
      icon: <CloseCircleOutlined />,
      accentColor: "#ff7875",
      accentBorder: "rgba(255, 120, 117, 0.45)",
      iconBg: "rgba(255, 120, 117, 0.22)",
    },
    {
      key: "trainedRepresentatives",
      label: "Trained Representatives",
      value: dashboard.trainedRepresentatives,
      icon: <TeamOutlined />,
      accentColor: "#69c0ff",
      accentBorder: "rgba(105, 192, 255, 0.45)",
      iconBg: "rgba(105, 192, 255, 0.22)",
    },
    {
      key: "delegatedAgents",
      label: "Delegated Agents",
      value: dashboard.delegatedAgents,
      icon: <SafetyCertificateOutlined />,
      accentColor: "#d3adf7",
      accentBorder: "rgba(211, 173, 247, 0.45)",
      iconBg: "rgba(211, 173, 247, 0.22)",
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <Row gutter={16} className="dashboard-cards-row role-dashboard-cards">
        {metrics.map((metric) => (
          <Col xs={24} sm={12} lg={8} key={metric.key} className="role-dashboard-metric-column">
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
      <DelegatorAssessmentOutcomes />
    </Space>
  );
}
