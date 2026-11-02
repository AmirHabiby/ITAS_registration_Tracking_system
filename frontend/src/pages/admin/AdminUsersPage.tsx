import {
  ClockCircleOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Alert, Button, Card, Col, Popconfirm, Row, Space, Table, Tag, message } from "antd";
import { useEffect, useState } from "react";
import { apiClient } from "../../services/apiClient";
import { portalService, type User } from "../../services/portalService";

type AdminDashboardMetrics = {
  totalTrainedRepresentatives: number;
  totalAgents: number;
  pendingRequests: number;
};

const userPageMetricKeys = [
  "totalTrainedRepresentatives",
  "totalAgents",
  "pendingRequests",
] as const satisfies readonly (keyof AdminDashboardMetrics)[];

function deleteErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string; detail?: string } } }).response;
    if (response?.data?.detail) return response.data.detail;
    if (response?.data?.message) return response.data.message;
  }
  return "Unable to delete user.";
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  async function loadUsers() {
    try {
      setError(null);
      setUsers((await portalService.listUsers()).data);
    } catch {
      setError("Unable to load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadUsers(); }, []);

  useEffect(() => {
    let active = true;
    apiClient.get<AdminDashboardMetrics>("/api/dashboard/admin")
      .then((response) => {
        if (active) setMetrics(response.data);
      })
      .catch(() => {
        if (active) setMetricsError("Unable to load user dashboard metrics.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function setEnabled(user: User, enabled: boolean) {
    setUpdatingId(user.id);
    try {
      await portalService.setUserEnabled(user.id, enabled);
      message.success(`User ${enabled ? "activated" : "deactivated"}.`);
      await loadUsers();
    } catch {
      message.error("Unable to update user status.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function deleteUser(user: User) {
    setDeletingId(user.id);
    try {
      await portalService.deleteUser(user.id);
      message.success(`User "${user.username}" and their associated account data were deleted.`);
      await loadUsers();
    } catch (error) {
      message.error(deleteErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      {metricsError && <Alert message={metricsError} type="error" showIcon />}
      {metrics && (() => {
        const userCards = [
          {
            key: "totalTrainedRepresentatives",
            label: "Trained Representatives",
            value: metrics.totalTrainedRepresentatives,
            icon: <TeamOutlined />,
            accentColor: "#69c0ff",
            accentBorder: "rgba(105, 192, 255, 0.45)",
            iconBg: "rgba(105, 192, 255, 0.22)",
          },
          {
            key: "totalAgents",
            label: "Total Agents",
            value: metrics.totalAgents,
            icon: <SafetyCertificateOutlined />,
            accentColor: "#d3adf7",
            accentBorder: "rgba(211, 173, 247, 0.45)",
            iconBg: "rgba(211, 173, 247, 0.22)",
          },
          {
            key: "pendingRequests",
            label: "Pending Requests",
            value: metrics.pendingRequests,
            icon: <ClockCircleOutlined />,
            accentColor: "#ff9c6e",
            accentBorder: "rgba(255, 156, 110, 0.45)",
            iconBg: "rgba(255, 156, 110, 0.22)",
          },
        ];

        return (
          <Row gutter={16} className="dashboard-cards-row admin-dashboard-cards admin-users-metrics">
            {userCards.map((item, index) => (
              <Col
                span={8}
                key={item.key}
                className={
                  index === 0
                    ? "admin-dashboard-card-column-1"
                    : index === 1
                      ? "admin-dashboard-card-column-2"
                      : "admin-users-metric-column-3"
                }
              >
                <Card
                  className="admin-dashboard-metric-card"
                  style={{
                    borderColor: item.accentBorder,
                    borderLeftColor: item.accentColor,
                  }}
                >
                  <div className="admin-dashboard-metric-inner">
                    <div className="admin-dashboard-metric-info">
                      <span className="admin-dashboard-metric-label">{item.label}</span>
                      <span className="admin-dashboard-metric-number">
                        {item.value.toLocaleString()}
                      </span>
                    </div>
                    <div
                      className="admin-dashboard-metric-icon-circle"
                      style={{
                        backgroundColor: item.iconBg,
                        color: "#ffffff",
                      }}
                    >
                      {item.icon}
                    </div>
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        );
      })()}
      {error && <Alert message={error} type="error" showIcon />}
      <Table loading={loading} dataSource={users} rowKey="id" columns={[
        { title: "Username", dataIndex: "username" },
        { title: "Display name", dataIndex: "displayName" },
        { title: "Role", render: (_, user) => <Tag>{user.role}</Tag> },
        { title: "Status", render: (_, user) => <Tag color={user.enabled ? "green" : "red"}>{user.enabled ? "Enabled" : "Disabled"}</Tag> },
        { title: "Action", render: (_, user) => (
          <Space>
            <Button
              loading={updatingId === user.id}
              disabled={updatingId !== null || deletingId !== null}
              onClick={() => void setEnabled(user, !user.enabled)}
            >
              {updatingId === user.id ? (user.enabled ? "Deactivating..." : "Activating...") : user.enabled ? "Deactivate account" : "Activate account"}
            </Button>
            <Popconfirm
              title={`Delete ${user.username}?`}
              description="This permanently deletes the account and its associated profile data, enrollments, and delegations."
              okText="Delete"
              okButtonProps={{ danger: true, loading: deletingId === user.id }}
              cancelButtonProps={{ disabled: deletingId !== null }}
              onConfirm={() => deleteUser(user)}
              disabled={updatingId !== null || deletingId !== null}
            >
              <Button danger loading={deletingId === user.id} disabled={updatingId !== null || deletingId !== null}>
                Delete
              </Button>
            </Popconfirm>
          </Space>
        ) },
      ]} />
    </Space>
  );
}
