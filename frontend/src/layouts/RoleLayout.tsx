import {
  Alert,
  Avatar,
  Badge,
  Button,
  Divider,
  Dropdown,
  Form,
  Image,
  Input,
  Layout,
  Menu,
  Modal,
  Popover,
  Space,
  Tag,
  Typography,
  Upload,
  message,
} from "antd";
import {
  BankOutlined,
  BellOutlined,
  DashboardOutlined,
  DownloadOutlined,
  FileDoneOutlined,
  FileSearchOutlined,
  FileTextOutlined,
  InfoCircleOutlined,
  LockOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  NotificationOutlined,
  PlusCircleOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
  SolutionOutlined,
  TeamOutlined,
  TrophyOutlined,
  UserOutlined,
  UserSwitchOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { apiClient } from "../services/apiClient";
import { assessmentService } from "../services/assessmentService";
import { portalService } from "../services/portalService";
import logo from "../assets/logo_no_bg.png";

const { Header, Sider, Content } = Layout;

type NotificationSummary = {
  count: number;
  message: string;
  path: string;
};



type MenuSectionItem = {
  key: string;
  label: string;
  path: string;
  icon: React.ReactNode;
  showBadge?: boolean;
  tag?: string;
};

type RoleMenuSection = {
  title: string;
  items: MenuSectionItem[];
};

type RoleConfig = {
  portalTitle: string;
  subtitle: string;
  roleBadge: string;
  roleIcon: React.ReactNode;
  versionTag: string;
};

function getRoleConfig(role: string = ""): RoleConfig {
  switch (role) {
    case "SYSTEM_ADMIN":
      return {
        portalTitle: "ITAS PORTAL",
        subtitle: "Admin Console",
        roleBadge: "SYSTEM ADMIN",
        roleIcon: <SafetyCertificateOutlined style={{ fontSize: 11 }} />,
        versionTag: "PROD",
      };
    case "REPRESENTATIVE":
      return {
        portalTitle: "ITAS ACADEMY",
        subtitle: "Trainee Portal",
        roleBadge: "REPRESENTATIVE",
        roleIcon: <TeamOutlined style={{ fontSize: 11 }} />,
        versionTag: "LEARNER",
      };
    case "DELEGATOR":
      return {
        portalTitle: "ITAS DELEGATOR",
        subtitle: "Management Console",
        roleBadge: "DELEGATOR",
        roleIcon: <SolutionOutlined style={{ fontSize: 11 }} />,
        versionTag: "MANAGER",
      };
    case "TRAINING_INSTITUTE":
      return {
        portalTitle: "ITAS INSTITUTE",
        subtitle: "Faculty Portal",
        roleBadge: "INSTITUTE",
        roleIcon: <BankOutlined style={{ fontSize: 11 }} />,
        versionTag: "FACULTY",
      };
    case "FIRM_ADMIN":
      return {
        portalTitle: "ITAS FIRM",
        subtitle: "Enterprise Portal",
        roleBadge: "FIRM ADMIN",
        roleIcon: <ShopOutlined style={{ fontSize: 11 }} />,
        versionTag: "CORP",
      };
    default:
      return {
        portalTitle: "ITAS PORTAL",
        subtitle: "Dashboard",
        roleBadge: role || "USER",
        roleIcon: <UserOutlined style={{ fontSize: 11 }} />,
        versionTag: "LIVE",
      };
  }
}

const ROLE_MENU_SECTIONS: Record<string, RoleMenuSection[]> = {
  SYSTEM_ADMIN: [
    {
      title: "Overview",
      items: [
        {
          key: "/admin/dashboard",
          label: "Dashboard",
          path: "/admin/dashboard",
          icon: <DashboardOutlined />,
          showBadge: true,
        },
      ],
    },
    {
      title: "Access and Users",
      items: [
        {
          key: "/admin/users",
          label: "Users",
          path: "/admin/users",
          icon: <UserOutlined />,
        },
        {
          key: "/admin/representatives",
          label: "Representatives",
          path: "/admin/representatives",
          icon: <TeamOutlined />,
        },
        {
          key: "/admin/delegators",
          label: "Delegators",
          path: "/admin/delegators",
          icon: <SolutionOutlined />,
        },
      ],
    },
    {
      title: "Programs and Entities",
      items: [
        {
          key: "/admin/create-training",
          label: "Create Trainings",
          path: "/admin/create-training",
          icon: <PlusCircleOutlined />,
          tag: "New",
        },
        {
          key: "/admin/training-institutes",
          label: "Training Institutes",
          path: "/admin/training-institutes",
          icon: <BankOutlined />,
        },
        {
          key: "/admin/firms",
          label: "Firms",
          path: "/admin/firms",
          icon: <ShopOutlined />,
        },
      ],
    },
  ],

  REPRESENTATIVE: [
    {
      title: "Overview",
      items: [
        {
          key: "/representative/dashboard",
          label: "Dashboard",
          path: "/representative/dashboard",
          icon: <DashboardOutlined />,
        },
      ],
    },
    {
      title: "Learning and Sessions",
      items: [
        {
          key: "/representative/trainings",
          label: "Trainings",
          path: "/representative/trainings",
          icon: <BankOutlined />,
        },
        {
          key: "/representative/sessions",
          label: "Online sessions",
          path: "/representative/sessions",
          icon: <VideoCameraOutlined />,
          tag: "Live",
        },
        {
          key: "/representative/assessments",
          label: "Online Assessments",
          path: "/representative/assessments",
          icon: <FileSearchOutlined />,
        },
      ],
    },
    {
      title: "Records and Progress",
      items: [
        {
          key: "/representative/my-requests",
          label: "My Requests",
          path: "/representative/my-requests",
          icon: <FileTextOutlined />,
          showBadge: true,
        },
        {
          key: "/representative/my-results",
          label: "My Results",
          path: "/representative/my-results",
          icon: <TrophyOutlined />,
        },
      ],
    },
  ],

  DELEGATOR: [
    {
      title: "Overview",
      items: [
        {
          key: "/delegator/dashboard",
          label: "Dashboard",
          path: "/delegator/dashboard",
          icon: <DashboardOutlined />,
        },
      ],
    },
    {
      title: "Requests and Candidates",
      items: [
        {
          key: "/delegator/training-requests",
          label: "Training Requests",
          path: "/delegator/training-requests",
          icon: <FileTextOutlined />,
          showBadge: true,
        },
        {
          key: "/delegator/trained-representatives",
          label: "Trained Representatives",
          path: "/delegator/trained-representatives",
          icon: <TeamOutlined />,
        },
      ],
    },
    {
      title: "Staff and Delegation",
      items: [
        {
          key: "/delegator/agents",
          label: "Agents",
          path: "/delegator/agents",
          icon: <UserSwitchOutlined />,
        },
      ],
    },
  ],

  TRAINING_INSTITUTE: [
    {
      title: "Overview",
      items: [
        {
          key: "/institute/dashboard",
          label: "Dashboard",
          path: "/institute/dashboard",
          icon: <DashboardOutlined />,
        },
      ],
    },
    {
      title: "Courses and Sessions",
      items: [
        {
          key: "/institute/trainings",
          label: "Trainings",
          path: "/institute/trainings",
          icon: <BankOutlined />,
        },
        {
          key: "/institute/create-trainings",
          label: "Create Trainings",
          path: "/institute/create-trainings",
          icon: <PlusCircleOutlined />,
          tag: "New",
        },
        {
          key: "/institute/create-session",
          label: "Create a session",
          path: "/institute/create-session",
          icon: <VideoCameraOutlined />,
          tag: "Live",
        },
      ],
    },
    {
      title: "Trainees and Grading",
      items: [
        {
          key: "/institute/enrollments",
          label: "Enrollments",
          path: "/institute/enrollments",
          icon: <SolutionOutlined />,
        },
        {
          key: "/institute/assessments",
          label: "Assessments",
          path: "/institute/assessments",
          icon: <FileDoneOutlined />,
          showBadge: true,
        },
      ],
    },
  ],

  FIRM_ADMIN: [
    {
      title: "Overview",
      items: [
        {
          key: "/firm/dashboard",
          label: "Dashboard",
          path: "/firm/dashboard",
          icon: <DashboardOutlined />,
        },
      ],
    },
    {
      title: "Corporate Staff",
      items: [
        {
          key: "/firm/staff",
          label: "Staff Directory",
          path: "/firm/staff",
          icon: <TeamOutlined />,
        },
      ],
    },
  ],
};

const menus: Record<
  string,
  { key: string; label: string; path: string; icon: React.ReactNode }[]
> = {
  SYSTEM_ADMIN: [
    { key: "/admin/dashboard", label: "Dashboard", path: "/admin/dashboard", icon: <DashboardOutlined /> },
    { key: "/admin/create-training", label: "Create Training", path: "/admin/create-training", icon: <FileDoneOutlined /> },
    { key: "/admin/users", label: "Users", path: "/admin/users", icon: <UserOutlined /> },
    {
      key: "/admin/representatives",
      label: "Representatives",
      path: "/admin/representatives",
      icon: <TeamOutlined />,
    },
    {
      key: "/admin/delegators",
      label: "Delegators",
      path: "/admin/delegators",
      icon: <SolutionOutlined />,
    },
    {
      key: "/admin/training-institutes",
      label: "Training Institutes",
      path: "/admin/training-institutes",
      icon: <BankOutlined />,
    },
    { key: "/admin/firms", label: "Firms", path: "/admin/firms", icon: <ShopOutlined /> },
  ],
  REPRESENTATIVE: [
    {
      key: "/representative/dashboard",
      label: "Dashboard",
      path: "/representative/dashboard",
      icon: <DashboardOutlined />,
    },
    {
      key: "/representative/trainings",
      label: "Trainings",
      path: "/representative/trainings",
      icon: <BankOutlined />,
    },
    {
      key: "/representative/my-requests",
      label: "My Requests",
      path: "/representative/my-requests",
      icon: <FileTextOutlined />,
    },
    {
      key: "/representative/sessions",
      label: "Online sessions",
      path: "/representative/sessions",
      icon: <VideoCameraOutlined />,
    },
    {
      key: "/representative/my-results",
      label: "My Results",
      path: "/representative/my-results",
      icon: <TrophyOutlined />,
    },
    {
      key: "/representative/assessments",
      label: "Online Assessments",
      path: "/representative/assessments",
      icon: <FileSearchOutlined />,
    },
  ],
  DELEGATOR: [
    {
      key: "/delegator/dashboard",
      label: "Dashboard",
      path: "/delegator/dashboard",
      icon: <DashboardOutlined />,
    },
    {
      key: "/delegator/training-requests",
      label: "Training Requests",
      path: "/delegator/training-requests",
      icon: <FileTextOutlined />,
    },
    {
      key: "/delegator/trained-representatives",
      label: "Trained Representatives",
      path: "/delegator/trained-representatives",
      icon: <TeamOutlined />,
    },
    {
      key: "/delegator/agents",
      label: "Agents",
      path: "/delegator/agents",
      icon: <UserSwitchOutlined />,
    },
  ],
  TRAINING_INSTITUTE: [
    {
      key: "/institute/dashboard",
      label: "Dashboard",
      path: "/institute/dashboard",
      icon: <DashboardOutlined />,
    },
    {
      key: "/institute/trainings",
      label: "Trainings",
      path: "/institute/trainings",
      icon: <BankOutlined />,
    },
    {
      key: "/institute/create-trainings",
      label: "Create Trainings",
      path: "/institute/create-trainings",
      icon: <FileDoneOutlined />,
    },
    {
      key: "/institute/create-session",
      label: "Create a session",
      path: "/institute/create-session",
      icon: <VideoCameraOutlined />,
    },
    {
      key: "/institute/enrollments",
      label: "Enrollments",
      path: "/institute/enrollments",
      icon: <SolutionOutlined />,
    },
    {
      key: "/institute/assessments",
      label: "Assessments",
      path: "/institute/assessments",
      icon: <FileDoneOutlined />,
    },
  ],
  FIRM_ADMIN: [
    { key: "/firm/dashboard", label: "Dashboard", path: "/firm/dashboard", icon: <DashboardOutlined /> },
    { key: "/firm/staff", label: "Staff", path: "/firm/staff", icon: <TeamOutlined /> },
  ],
};

export function RoleLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, refreshUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const items = useMemo(() => menus[user?.role ?? ""] ?? [], [user?.role]);
  const isAdmin = user?.role === "SYSTEM_ADMIN";
  const canUpdateProfile = ["SYSTEM_ADMIN", "REPRESENTATIVE", "DELEGATOR", "TRAINING_INSTITUTE", "FIRM_ADMIN"]
    .includes(user?.role ?? "");
  const [collapsed, setCollapsed] = useState(false);
  const [notificationSummary, setNotificationSummary] = useState<NotificationSummary>({
    count: 0,
    message: "No new notifications.",
    path: "/",
  });
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [notificationLoading, setNotificationLoading] = useState(true);

  // Profile and Popup States
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileImage, setProfileImage] = useState<File>();
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(null);
  const [profileForm] = Form.useForm<{ fullName: string }>();

  // Professional Modals in Profile Popup
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [systemInfoModalOpen, setSystemInfoModalOpen] = useState(false);

  // Quick Action States in Navbar
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [broadcastDraft, setBroadcastDraft] = useState("");
  const [broadcastSaving, setBroadcastSaving] = useState(false);
  const [exportingReport, setExportingReport] = useState(false);

  useEffect(() => {
    if (!profileImagePreview?.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(profileImagePreview);
  }, [profileImagePreview]);

  useEffect(() => {
    let active = true;

    async function loadNotifications() {
      if (!user) return;
      setNotificationLoading(true);
      setNotificationError(null);
      try {
        let summary: NotificationSummary;
        switch (user.role) {
          case "SYSTEM_ADMIN": {
            const response = await apiClient.get<{ pendingRequests: number }>("/api/dashboard/admin");
            summary = {
              count: response.data.pendingRequests,
              message: "training request(s) awaiting review",
              path: "/admin/dashboard",
            };
            break;
          }
          case "DELEGATOR": {
            const response = await apiClient.get<{ pendingTrainingRequests: number }>("/api/dashboard/delegator");
            summary = {
              count: response.data.pendingTrainingRequests,
              message: "training request(s) awaiting your decision",
              path: "/delegator/training-requests",
            };
            break;
          }
          case "REPRESENTATIVE": {
            const response = await apiClient.get<{ myPendingRequests: number }>("/api/dashboard/representative");
            summary = {
              count: response.data.myPendingRequests,
              message: "request(s) awaiting a response",
              path: "/representative/my-requests",
            };
            break;
          }
          case "TRAINING_INSTITUTE": {
            const [queue, attempts] = await Promise.all([
              assessmentService.listGradingQueue(),
              assessmentService.listCompletedAttempts(),
            ]);
            const needsGrading = queue.data.filter(
              (item) => item.writtenQuestionCount > item.gradedWrittenQuestionCount,
            ).length;
            const readyToRelease = attempts.data.filter((attempt) => attempt.finalized && !attempt.releasedAt).length;
            summary = {
              count: needsGrading + readyToRelease,
              message: "assessment(s) needing grading or result release",
              path: "/institute/assessments",
            };
            break;
          }
          default:
            summary = { count: 0, message: "No new notifications.", path: "/" };
        }
        if (active) setNotificationSummary(summary);
      } catch {
        if (active) setNotificationError("Unable to load notifications. Please try again.");
      } finally {
        if (active) setNotificationLoading(false);
      }
    }

    void loadNotifications();
    const refreshTimer = window.setInterval(() => void loadNotifications(), 60_000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
    };
  }, [user]);

  function signOut() {
    logout();
    void navigate("/login");
  }

  async function openProfileEditor() {
    if (profileLoading) return;
    setProfileImage(undefined);
    setProfileImagePreview(null);
    setProfileLoading(true);
    try {
      const response = await portalService.getOwnProfile();
      profileForm.setFieldsValue({ fullName: response.data.fullName });
      setProfileModalOpen(true);
    } catch {
      message.error("Unable to load your profile. Please try again.");
    } finally {
      setProfileLoading(false);
    }
  }

  async function saveProfile(values: { fullName: string }) {
    setProfileSaving(true);
    try {
      await portalService.updateOwnProfile(values.fullName, profileImage);
      setProfileModalOpen(false);
      setProfileImage(undefined);
      setProfileImagePreview(null);
      message.success("Profile updated.");
      try {
        await refreshUser();
      } catch {
        message.error("Profile saved, but the navbar could not refresh. Reload the page to see the latest details.");
      }
    } catch {
      message.error("Unable to update your profile. Please try again.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleNavbarExportSummary() {
    setExportingReport(true);
    try {
      const response = await portalService.exportAdminSummary();
      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `itas-system-summary-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      message.success("System summary report downloaded.");
    } catch {
      message.error("Unable to export system summary report.");
    } finally {
      setExportingReport(false);
    }
  }

  async function submitNavbarBroadcast() {
    const text = broadcastDraft.trim();
    if (!text) return;
    setBroadcastSaving(true);
    try {
      await portalService.createSystemAnnouncement(text);
      setBroadcastDraft("");
      setBroadcastModalOpen(false);
      message.success("Notification broadcasted successfully.");
      window.dispatchEvent(new CustomEvent("rtts:announcement-created"));
    } catch {
      message.error("Unable to broadcast notification. Please try again.");
    } finally {
      setBroadcastSaving(false);
    }
  }

  const notificationContent = notificationError
    ? <Typography.Text type="danger">{notificationError}</Typography.Text>
    : notificationLoading
      ? <Typography.Text type="secondary">Loading notifications…</Typography.Text>
      : notificationSummary.count === 0
        ? <Typography.Text type="secondary">{notificationSummary.message}</Typography.Text>
        : (
          <Space direction="vertical" size="small">
            <Typography.Text>
              {notificationSummary.count} {notificationSummary.message}
            </Typography.Text>
            <Button type="link" onClick={() => void navigate(notificationSummary.path)}>
              View items
            </Button>
          </Space>
        );

  const profileMenuContent = (
    <div
      className="admin-profile-dropdown-card"
      style={{
        width: 280,
        background: "rgba(255, 255, 255, 0.8)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        border: "1px solid rgba(255, 255, 255, 0.6)",
        borderRadius: 8,
        overflow: "hidden",
        boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.12)",
      }}
    >
      <div style={{ padding: "16px 16px 12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <Avatar
            size={48}
            src={user?.profileImageUrl ?? undefined}
            icon={<UserOutlined />}
            style={{ backgroundColor: "#0e79bf", flexShrink: 0 }}
          />
          <div style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <Typography.Text
              strong
              style={{
                fontSize: 14,
                display: "block",
                textOverflow: "ellipsis",
                overflow: "hidden",
                whiteSpace: "nowrap",
                marginBottom: 0,
                lineHeight: 1.3,
              }}
            >
              {user?.displayName || "User"}
            </Typography.Text>
            <div
              className="admin-profile-role-tag"
              style={{
                marginTop: 6,
                fontWeight: 600,
                fontSize: 12,
                color: "#0e79bf",
                display: "inline-flex",
                alignItems: "center",
                gap: 3,
                lineHeight: 1.2,
              }}
            >
              <SafetyCertificateOutlined style={{ color: "#0e79bf", fontSize: 12, margin: 0, padding: 0 }} />
              <span>{user?.role?.replaceAll("_", " ")}</span>
            </div>
          </div>
        </div>

        <Divider style={{ margin: "10px 0 12px" }} />

        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {canUpdateProfile && (
            <Button
              type="text"
              block
              className="admin-profile-menu-item"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 10,
                height: 38,
                padding: "0 10px",
                borderRadius: 6,
                textAlign: "left",
                color: "#334155",
                fontWeight: 500,
              }}
              onClick={() => {
                setProfileDropdownOpen(false);
                void openProfileEditor();
              }}
            >
              <span style={{ display: "inline-flex", width: 18, justifyContent: "center", color: "#0e79bf", fontSize: 16 }}>
                <UserOutlined />
              </span>
              <span>Update Profile</span>
            </Button>
          )}

          <Button
            type="text"
            block
            className="admin-profile-menu-item"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-start",
              gap: 10,
              height: 38,
              padding: "0 10px",
              borderRadius: 6,
              textAlign: "left",
              color: "#334155",
              fontWeight: 500,
            }}
            onClick={() => {
              setProfileDropdownOpen(false);
              setSecurityModalOpen(true);
            }}
          >
            <span style={{ display: "inline-flex", width: 18, justifyContent: "center", color: "#722ed1", fontSize: 16 }}>
              <LockOutlined />
            </span>
            <span>Account & Security</span>
          </Button>

          {user?.role === "SYSTEM_ADMIN" && (
            <Button
              type="text"
              block
              className="admin-profile-menu-item"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 10,
                height: 38,
                padding: "0 10px",
                borderRadius: 6,
                textAlign: "left",
                color: "#334155",
                fontWeight: 500,
              }}
              onClick={() => {
                setProfileDropdownOpen(false);
                setSystemInfoModalOpen(true);
              }}
            >
              <span style={{ display: "inline-flex", width: 18, justifyContent: "center", color: "#13c2c2", fontSize: 16 }}>
                <InfoCircleOutlined />
              </span>
              <span>System Info & Status</span>
            </Button>
          )}
        </div>
      </div>

      <Button
        block
        className="admin-profile-popup-signout"
        style={{
          width: "100%",
          height: 42,
          borderRadius: 0,
          backgroundColor: "#0e79bf",
          borderColor: "#0e79bf",
          color: "#ffffff",
          fontSize: 14,
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          border: "none",
          cursor: "pointer",
        }}
        icon={<LogoutOutlined />}
        onClick={() => {
          setProfileDropdownOpen(false);
          signOut();
        }}
      >
        Sign out
      </Button>
    </div>
  );

  return (
    <Layout className="role-layout-root">
      <Sider
        width={260}
        breakpoint="lg"
        collapsible
        collapsedWidth={0}
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={null}
        className="sidebar-layout admin-sidebar-alive role-sidebar-alive"
        theme="light"
      >
        {(() => {
          const roleConfig = getRoleConfig(user?.role);
          const sections = ROLE_MENU_SECTIONS[user?.role ?? ""] || [];

          if (sections.length === 0) {
            return (
              <>
                <div
                  style={{
                    color: "#0e79bf",
                    padding: "0 20px 20px",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <img src={logo} alt="Ministry of Revenues" style={{ height: 56, width: "auto" }} />
                  <div style={{ fontSize: 15, opacity: 0.7, fontWeight: 700, color: "#0e79bf" }}>
                    {user?.displayName}
                  </div>
                </div>
                <Menu
                  theme="light"
                  mode="inline"
                  selectedKeys={[location.pathname]}
                  items={items.map((item) => ({
                    key: item.key,
                    icon: item.icon,
                    label: <Link to={item.path} style={{ color: "inherit" }}>{item.label}</Link>,
                  }))}
                />
                <Button
                  className="role-layout-signout sign-out-button"
                  icon={<LogoutOutlined />}
                  onClick={signOut}
                >
                  Sign out
                </Button>
              </>
            );
          }

          return (
            <>
              {/* Alive Header */}
              <div className="admin-alive-header">
                <div className="admin-alive-brand-row">
                  <div className="admin-alive-logo-box">
                    <img src={logo} alt="Ministry of Revenues" className="admin-alive-logo-img" />
                  </div>
                  <div className="admin-alive-brand-text">
                    <div className="admin-alive-brand-title">{roleConfig.portalTitle}</div>
                    <div className="admin-alive-brand-subtitle">{roleConfig.subtitle}</div>
                  </div>
                </div>
              </div>

              {/* Alive Navigation Scroll Container */}
              <div className="admin-alive-nav-container">
                {sections.map((section) => (
                  <div key={section.title} className="admin-alive-section">
                    <div className="admin-alive-section-title">{section.title}</div>
                    {section.items.map((item) => {
                      const isExact = location.pathname === item.path;
                      const isNestedAttempt =
                        item.key === "/representative/assessments" &&
                        location.pathname.startsWith("/representative/assessment-attempts/");
                      const isNestedMaterial =
                        item.key === "/representative/trainings" &&
                        location.pathname.startsWith("/representative/trainings/");
                      const isActive = isExact || isNestedAttempt || isNestedMaterial;
                      const hasPending = Boolean(item.showBadge && notificationSummary.count > 0);

                      return (
                        <Link
                          key={item.key}
                          to={item.path}
                          className={`admin-alive-nav-item${isActive ? " active" : ""}`}
                          onClick={() => {
                            if (window.innerWidth < 992) {
                              setCollapsed(true);
                            }
                          }}
                        >
                          <div className="admin-alive-icon-box">{item.icon}</div>
                          <span className="admin-alive-nav-label">{item.label}</span>
                          {hasPending && (
                            <span className="admin-alive-badge">
                              <span className="admin-alive-badge-dot" />
                              {notificationSummary.count} alert{notificationSummary.count > 1 ? "s" : ""}
                            </span>
                          )}
                          {item.tag && <span className="admin-alive-tag-new">{item.tag}</span>}
                          {isActive && <span className="admin-alive-indicator" />}
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Alive Profile & Control Capsule Footer */}
              <div className="admin-alive-footer">
                <div
                  className="admin-alive-profile-card"
                  onClick={openProfileEditor}
                  style={{ cursor: "pointer" }}
                  title="Click to view/edit profile"
                >
                  <div className="admin-alive-avatar-wrap">
                    {user?.profileImageUrl ? (
                      <img
                        src={user.profileImageUrl}
                        alt={user.displayName}
                        className="admin-alive-avatar"
                        style={{ objectFit: "cover" }}
                      />
                    ) : (
                      <div className="admin-alive-avatar">
                        {user?.displayName ? user.displayName.charAt(0).toUpperCase() : roleConfig.roleBadge.charAt(0)}
                      </div>
                    )}
                    <span className="admin-alive-online-badge" />
                  </div>
                  <div className="admin-alive-user-info">
                    <div className="admin-alive-user-name">
                      {user?.displayName || roleConfig.roleBadge}
                    </div>
                    <div className="admin-alive-user-role">
                      {roleConfig.roleIcon}
                      {roleConfig.roleBadge}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="admin-alive-signout-btn"
                  onClick={signOut}
                >
                  <LogoutOutlined style={{ fontSize: 14 }} />
                  <span>Sign Out</span>
                </button>

                <div className="admin-alive-telemetry">
                  <span>ITAS Core v2.4</span>
                  <span>● Operational</span>
                </div>
              </div>
            </>
          );
        })()}
      </Sider>
      {!collapsed && (
        <button
          type="button"
          className="role-layout-overlay"
          aria-label="Close navigation menu"
          onClick={() => setCollapsed(true)}
        />
      )}
      <Layout className={`role-layout-main${collapsed ? " role-layout-main-collapsed" : ""}`}>
        <Header className="role-layout-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Button
              className="role-layout-menu-toggle"
              type="text"
              aria-label={collapsed ? "Open navigation menu" : "Collapse navigation menu"}
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed((current) => !current)}
            />

            {user?.role !== "SYSTEM_ADMIN" && (
              <Typography.Text strong>{user?.role?.replaceAll("_", " ")}</Typography.Text>
            )}

            {user?.role === "SYSTEM_ADMIN" && (
              <div className="admin-navbar-quick-actions">
                <Button
                  type="text"
                  className="admin-quick-action-btn"
                  icon={<PlusCircleOutlined />}
                  onClick={() => void navigate("/admin/create-training")}
                >
                  New Training
                </Button>
                <Button
                  type="text"
                  className="admin-quick-action-btn"
                  icon={<BankOutlined />}
                  onClick={() => void navigate("/admin/firms")}
                >
                  Register Firm
                </Button>
                <Button
                  type="text"
                  className="admin-quick-action-btn"
                  icon={<TeamOutlined />}
                  onClick={() => void navigate("/admin/users")}
                >
                  Manage Users
                </Button>
                <Button
                  type="text"
                  className="admin-quick-action-btn"
                  icon={<NotificationOutlined />}
                  onClick={() => setBroadcastModalOpen(true)}
                >
                  Broadcast Notice
                </Button>
                <Button
                  type="text"
                  className="admin-quick-action-btn"
                  icon={<DownloadOutlined />}
                  loading={exportingReport}
                  onClick={() => void handleNavbarExportSummary()}
                >
                  Export Report
                </Button>
              </div>
            )}
          </div>

          <Space size="middle" align="center">
            <Popover content={notificationContent} title="Notifications" trigger="click">
              <Badge count={notificationSummary.count} overflowCount={99} size="small" color="#0e79bf">
                <Button
                  type="text"
                  className="role-layout-icon-button"
                  aria-label={`Notifications: ${notificationSummary.count}`}
                  icon={<BellOutlined />}
                />
              </Badge>
            </Popover>

            <Dropdown
              dropdownRender={() => profileMenuContent}
              trigger={["click"]}
              open={profileDropdownOpen}
              onOpenChange={setProfileDropdownOpen}
              placement="bottomRight"
              overlayClassName="admin-transparent-dropdown"
              rootClassName="admin-transparent-dropdown"
            >
              <Button
                type="text"
                className="role-layout-avatar-button"
                aria-label="Open profile menu"
                title="Open profile menu"
              >
                <Avatar
                  size={40}
                  src={user?.profileImageUrl ?? undefined}
                  icon={<UserOutlined />}
                  style={{ cursor: "pointer", border: "2px solid #e6f4ff" }}
                />
              </Button>
            </Dropdown>
          </Space>
        </Header>

        {/* Update Profile Modal */}
        {canUpdateProfile && (
          <Modal
            title="Update profile"
            open={profileModalOpen}
            onCancel={() => {
              setProfileModalOpen(false);
              setProfileImage(undefined);
              setProfileImagePreview(null);
            }}
            footer={null}
            destroyOnClose
          >
            <Form
              form={profileForm}
              layout="vertical"
              disabled={profileLoading}
              onFinish={(values) => void saveProfile(values)}
            >
              <Form.Item
                name="fullName"
                label="Name"
                rules={[
                  { required: true, whitespace: true, message: "Enter your name." },
                  { max: 160, message: "Name must be 160 characters or fewer." },
                ]}
              >
                <Input />
              </Form.Item>
              <Form.Item label="Profile picture">
                <Space direction="vertical" size="middle">
                  <Image
                    src={profileImagePreview ?? user?.profileImageUrl ?? undefined}
                    alt="Profile picture preview"
                    width={100}
                    height={100}
                    preview={false}
                    style={{ borderRadius: "50%", objectFit: "cover" }}
                  />
                  <Upload
                    accept="image/jpeg,image/png,image/webp"
                    beforeUpload={(file) => {
                      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                        message.error("Choose a JPEG, PNG, or WebP image.");
                        return Upload.LIST_IGNORE;
                      }
                      if (file.size > 5 * 1024 * 1024) {
                        message.error("Profile images must be 5 MB or smaller.");
                        return Upload.LIST_IGNORE;
                      }
                      setProfileImage(file);
                      setProfileImagePreview(URL.createObjectURL(file));
                      return false;
                    }}
                    onRemove={() => {
                      setProfileImage(undefined);
                      setProfileImagePreview(null);
                    }}
                    showUploadList={false}
                    maxCount={1}
                  >
                    <Button>{profileImage ? "Choose another image" : "Select image"}</Button>
                  </Upload>
                </Space>
              </Form.Item>
              <Space>
                <Button onClick={() => setProfileModalOpen(false)}>Cancel</Button>
                <Button type="primary" htmlType="submit" loading={profileSaving}>
                  Save profile
                </Button>
              </Space>
            </Form>
          </Modal>
        )}

        {/* Account & Security Modal */}
        <Modal
          title={
            <Space>
              <LockOutlined style={{ color: "#722ed1" }} />
              <span>Account & Security</span>
            </Space>
          }
          open={securityModalOpen}
          onCancel={() => setSecurityModalOpen(false)}
          footer={[
            <Button key="close" type="primary" onClick={() => setSecurityModalOpen(false)}>
              Done
            </Button>,
          ]}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Username</Typography.Text>
              <Typography.Paragraph strong style={{ margin: 0 }}>{user?.username}</Typography.Paragraph>
            </div>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Authentication Protocol</Typography.Text>
              <Typography.Paragraph style={{ margin: 0 }}>OAuth2 Resource Server / JSON Web Token (JWT)</Typography.Paragraph>
            </div>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Account Status</Typography.Text>
              <div>
                <Badge status="success" text="Active & Verified" />
              </div>
            </div>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Assigned Role</Typography.Text>
              <div>
                <Tag color="geekblue">{user?.role?.replaceAll("_", " ")}</Tag>
              </div>
            </div>
            <Alert
              type="info"
              showIcon
              message="Security Notice"
              description="System Administrator privileges allow management of critical organizations and users. Please sign out when leaving this workstation."
            />
          </div>
        </Modal>

        {/* System Info & Status Modal */}
        <Modal
          title={
            <Space>
              <InfoCircleOutlined style={{ color: "#13c2c2" }} />
              <span>System Information & Status</span>
            </Space>
          }
          open={systemInfoModalOpen}
          onCancel={() => setSystemInfoModalOpen(false)}
          footer={[
            <Button key="close" type="primary" onClick={() => setSystemInfoModalOpen(false)}>
              Done
            </Button>,
          ]}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f0f0f0", paddingBottom: 8 }}>
              <Typography.Text type="secondary">Application</Typography.Text>
              <Typography.Text strong>ITAS Registration & Training Tracking</Typography.Text>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f0f0f0", paddingBottom: 8 }}>
              <Typography.Text type="secondary">Version</Typography.Text>
              <Tag color="blue">v0.1.0-SNAPSHOT</Tag>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f0f0f0", paddingBottom: 8 }}>
              <Typography.Text type="secondary">Architecture</Typography.Text>
              <Typography.Text>Modular Monolith (Spring Boot 4 / React 19)</Typography.Text>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f0f0f0", paddingBottom: 8 }}>
              <Typography.Text type="secondary">Database Engine</Typography.Text>
              <Typography.Text>PostgreSQL 18 (Flyway V1–V19)</Typography.Text>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography.Text type="secondary">System Status</Typography.Text>
              <Badge status="processing" text="Operational" />
            </div>
          </div>
        </Modal>

        {/* Broadcast System Notification Modal */}
        <Modal
          title={
            <Space>
              <NotificationOutlined style={{ color: "#1677ff" }} />
              <span>Broadcast System Notification</span>
            </Space>
          }
          open={broadcastModalOpen}
          onCancel={() => {
            setBroadcastModalOpen(false);
            setBroadcastDraft("");
          }}
          footer={[
            <Button key="cancel" onClick={() => setBroadcastModalOpen(false)}>
              Cancel
            </Button>,
            <Button
              key="submit"
              type="primary"
              loading={broadcastSaving}
              disabled={!broadcastDraft.trim()}
              onClick={() => void submitNavbarBroadcast()}
            >
              Broadcast Notification
            </Button>,
          ]}
        >
          <p style={{ color: "#666", marginBottom: 12 }}>
            This notification will be immediately broadcast to all user dashboards across the platform.
          </p>
          <Input.TextArea
            value={broadcastDraft}
            onChange={(e) => setBroadcastDraft(e.target.value)}
            placeholder="Write a notification to display on every role's main dashboard..."
            rows={4}
            maxLength={2000}
            showCount
          />
        </Modal>

        <Content className="role-layout-content">{children}</Content>
      </Layout>
    </Layout>
  );
}
