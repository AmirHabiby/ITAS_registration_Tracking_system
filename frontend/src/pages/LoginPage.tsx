import {
  ArrowRightOutlined,
  GlobalOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Alert, Button, Form, Input, Modal, Typography, message } from "antd";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import logo from "../assets/logo_no_bg.png";
import loginBgVideo from "../assets/rttslogin.mp4";

export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="itas-login-shell">
      <video
        className="itas-login-bg-video"
        src={loginBgVideo}
        autoPlay
        loop
        muted
        playsInline
        aria-hidden="true"
      />
      <div className="itas-login-bg-scrim" aria-hidden="true" />

      <main className="itas-login-workspace">
        <div className="itas-login-card">
          <div className="itas-login-card-logo">
            <img src={logo} alt="Ministry of Revenues" />
          </div>

          <div className="itas-login-card-header">
            <h2 className="itas-login-card-title">Welcome</h2>
            <p className="itas-login-card-subtitle">
              Sign in with your ITAS credentials to continue to your dashboard.
            </p>
          </div>

          {loginError && (
            <Alert
              type="error"
              showIcon
              message={loginError}
              className="itas-login-error"
              closable
              onClose={() => setLoginError(null)}
            />
          )}

          <Form
            className="itas-login-form"
            layout="vertical"
            requiredMark={false}
            onFinish={async (values) => {
              setLoading(true);
              setLoginError(null);
              try {
                await login(values.username, values.password);
                message.success("Signed in successfully");
                void navigate("/");
              } catch {
                setLoginError("Invalid username or password. Please check your credentials and try again.");
                message.error("Login failed");
              } finally {
                setLoading(false);
              }
            }}
          >
            <Form.Item
              name="username"
              label="Username or Email"
              rules={[{ required: true, message: "Please enter your username or email" }]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder="Enter your username or email"
                autoComplete="username"
                className="itas-login-input"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: "Please enter your password" }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="itas-login-input"
              />
            </Form.Item>

            <div className="itas-login-meta-row">
              <span className="itas-login-security-note">
                <SafetyCertificateOutlined style={{ color: "#0e79bf" }} />
                Role-based session
              </span>
              <Button
                type="link"
                className="itas-login-forgot-btn"
                onClick={() => setForgotModalOpen(true)}
              >
                Forgot password?
              </Button>
            </div>

            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              className="itas-login-submit"
              icon={!loading ? <ArrowRightOutlined /> : undefined}
              iconPosition="end"
            >
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </Form>

          <div className="itas-login-divider">Open training portals</div>

          <div className="itas-login-portal-links">
            <Link to="/public/trainings" className="itas-login-portal-link">
              <GlobalOutlined />
              <span>Public trainings</span>
            </Link>
            <Link to="/staff/trainings" className="itas-login-portal-link">
              <TeamOutlined />
              <span>Staff trainings</span>
            </Link>
          </div>
        </div>

        <div className="itas-login-workspace-footer">
          ITAS RTTS &bull; Ministry of Revenues &bull; Authorized Access Only
        </div>
      </main>

      <Modal
        title="Password Assistance"
        open={forgotModalOpen}
        onCancel={() => setForgotModalOpen(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setForgotModalOpen(false)}>
            Got it
          </Button>,
        ]}
      >
        <Typography.Paragraph style={{ marginBottom: 8 }}>
          Self-service password resets are disabled for security.
        </Typography.Paragraph>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
          Please contact your ITAS System Administrator, Delegator, or Firm Administrator to
          reset your account password.
        </Typography.Paragraph>
      </Modal>
    </div>
  );
}
