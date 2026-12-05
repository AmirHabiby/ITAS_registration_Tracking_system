import {
  BankOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DownloadOutlined,
  DownOutlined,
  FileTextOutlined,
  InfoCircleOutlined,
  LinkOutlined,
  ReloadOutlined,
  SearchOutlined,
  ThunderboltOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Tag,
  Tooltip,
  Typography,
  message,
} from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import instituteDefaultLogo from "../../assets/logo_no_bg.png";
import { PracticeQuestionsView } from "../../components/PracticeQuestionsView";
import {
  portalService,
  type InstituteSession,
  type InstituteSessionMaterial,
  type PracticeQuestion,
} from "../../services/portalService";

/**
 * Mini Book Icon for the accordion banner (#057dcd)
 */
function MiniBookIcon() {
  return (
    <svg
      width="22"
      height="26"
      viewBox="0 0 22 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0 }}
    >
      <rect x="1" y="1" width="20" height="24" rx="3.5" fill="#057dcd" />
      <rect x="1" y="5.5" width="6.5" height="2.5" fill="#ffffff" />
      <rect x="1" y="17.5" width="6.5" height="2.5" fill="#ffffff" />
    </svg>
  );
}

/**
 * Individual checklist milestone item
 */
function ChecklistItem({
  checked,
  label,
}: {
  checked: boolean;
  label: string;
}) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: 13,
        fontWeight: 500,
        color: "#334155",
        userSelect: "none",
      }}
    >
      {checked ? (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 17,
            height: 17,
            borderRadius: "50%",
            backgroundColor: "#22c55e",
            color: "#ffffff",
            fontSize: 10,
            fontWeight: 800,
          }}
        >
          ✓
        </span>
      ) : (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 17,
            height: 17,
            borderRadius: "50%",
            border: "1.5px solid #94a3b8",
            backgroundColor: "#f8fafc",
          }}
        />
      )}
      <span>{label}</span>
    </span>
  );
}

export function RepresentativeSessionsPage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<InstituteSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "COMPLETED">("ALL");
  const [selectedTrainingId, setSelectedTrainingId] = useState<string>("ALL");

  // Accordion state
  const [expandedSessionIds, setExpandedSessionIds] = useState<Record<string, boolean>>({});

  // Practice Questions Modal State for Trainees
  const [practiceModalVisible, setPracticeModalVisible] = useState(false);
  const [activeSessionForQuestions, setActiveSessionForQuestions] = useState<InstituteSession | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<PracticeQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  const getStoredSubmission = (sessionId: string) => {
    try {
      const raw = localStorage.getItem(`rtts.practice_submission.${sessionId}`);
      if (raw) {
        return JSON.parse(raw) as { answers: Record<string, string>; submittedAt: string };
      }
    } catch {
      // ignore
    }
    return null;
  };

  const openPracticeQuestions = async (session: InstituteSession) => {
    setActiveSessionForQuestions(session);
    setLoadingQuestions(true);
    setPracticeModalVisible(true);

    const stored = getStoredSubmission(session.id);
    if (stored && stored.answers) {
      setUserAnswers(stored.answers);
      setIsSubmitted(true);
    } else {
      setUserAnswers({});
      setIsSubmitted(false);
    }

    try {
      const res = await portalService.listRepresentativeSessionPracticeQuestions(session.id);
      setSessionQuestions(res.data || []);
    } catch {
      message.error("Could not load practice questions for this session.");
      setSessionQuestions([]);
    } finally {
      setLoadingQuestions(false);
    }
  };

  const totalQuestions = sessionQuestions.length;
  const answeredCount = Object.keys(userAnswers).length;
  const correctCount = useMemo(() => {
    return sessionQuestions.filter((q) => {
      const selected = userAnswers[q.id];
      const correct = (q.correctOption || "A").trim().toUpperCase();
      return selected && selected.toUpperCase() === correct;
    }).length;
  }, [sessionQuestions, userAnswers]);
  const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const handleSubmitPractice = async () => {
    if (!activeSessionForQuestions) return;
    setIsSubmitted(true);
    try {
      localStorage.setItem(
        `rtts.practice_submission.${activeSessionForQuestions.id}`,
        JSON.stringify({ answers: userAnswers, submittedAt: new Date().toISOString() })
      );
      await portalService.submitRepresentativePracticeQuestions(activeSessionForQuestions.id, {
        userAnswers,
        score: correctCount,
        totalQuestions,
      });
    } catch {
      // ignore
    }
    message.success(`Submitted! You got ${correctCount} out of ${totalQuestions} questions right.`);
  };

  const toggleAccordion = (sessionId: string) => {
    setExpandedSessionIds((prev) => ({
      ...prev,
      [sessionId]: !prev[sessionId],
    }));
  };

  const loadSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await portalService.listRepresentativeSessions();
      setSessions(response.data || []);
    } catch {
      setError("Unable to load online sessions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSessions();
  }, []);

  // Distinct training programs for the filter dropdown
  const trainingOptions = useMemo(() => {
    const map = new Map<string, string>();
    sessions.forEach((s) => {
      if (s.trainingId) {
        map.set(s.trainingId, s.trainingTitle || "Training Program");
      }
    });
    return Array.from(map.entries()).map(([id, title]) => ({
      label: title,
      value: id,
    }));
  }, [sessions]);

  // Filtered sessions
  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      // Status filter
      if (statusFilter === "ACTIVE" && session.status === "COMPLETED") {
        return false;
      }
      if (statusFilter === "COMPLETED" && session.status !== "COMPLETED") {
        return false;
      }

      // Training filter
      if (selectedTrainingId !== "ALL" && session.trainingId !== selectedTrainingId) {
        return false;
      }

      // Search text filter
      if (searchText.trim()) {
        const query = searchText.toLowerCase();
        const matchesTitle = session.title?.toLowerCase().includes(query);
        const matchesTraining = session.trainingTitle?.toLowerCase().includes(query);
        const matchesNotes = session.notes?.toLowerCase().includes(query);
        const matchesTime = session.timeBlock?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesTraining && !matchesNotes && !matchesTime) {
          return false;
        }
      }

      return true;
    });
  }, [sessions, statusFilter, selectedTrainingId, searchText]);

  // Counts
  const activeCount = useMemo(
    () => sessions.filter((s) => s.status !== "COMPLETED").length,
    [sessions]
  );
  const completedCount = useMemo(
    () => sessions.filter((s) => s.status === "COMPLETED").length,
    [sessions]
  );

  return (
    <div style={{ padding: "4px 0" }}>
      {/* Page Header */}
      <div style={{ marginBottom: 24 }}>
        <Typography.Title level={2} style={{ margin: 0, color: "#0f172a" }}>
          Online sessions
        </Typography.Title>
        <Typography.Text type="secondary" style={{ fontSize: 14 }}>
          Access live virtual training sessions, join interactive lectures, and view lesson notes and materials for your enrolled programs.
        </Typography.Text>
      </div>

      {error && (
        <Alert
          message={error}
          type="error"
          showIcon
          style={{ marginBottom: 20 }}
          action={
            <Button size="small" type="primary" onClick={loadSessions}>
              Retry
            </Button>
          }
        />
      )}

      {/* Summary KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={8}>
          <Card
            bordered={false}
            style={{
              borderRadius: 12,
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              background: "#ffffff",
            }}
          >
            <Statistic
              title="Total Sessions"
              value={sessions.length}
              prefix={<VideoCameraOutlined style={{ color: "#0284c7", marginRight: 8 }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card
            bordered={false}
            style={{
              borderRadius: 12,
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
            }}
          >
            <Statistic
              title="Active & Upcoming"
              value={activeCount}
              valueStyle={{ color: "#15803d" }}
              prefix={<ClockCircleOutlined style={{ color: "#16a34a", marginRight: 8 }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card
            bordered={false}
            style={{
              borderRadius: 12,
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              background: "#f8fafc",
            }}
          >
            <Statistic
              title="Completed Sessions"
              value={completedCount}
              valueStyle={{ color: "#475569" }}
              prefix={<CheckCircleOutlined style={{ color: "#64748b", marginRight: 8 }} />}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters and Controls Bar */}
      <Card
        bordered={false}
        style={{
          borderRadius: 12,
          marginBottom: 24,
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
        bodyStyle={{ padding: 16 }}
      >
        <Row gutter={[12, 12]} align="middle" justify="space-between">
          <Col xs={24} md={10}>
            <Input
              placeholder="Search by session topic, training program, or keywords..."
              prefix={<SearchOutlined style={{ color: "#94a3b8" }} />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              style={{ borderRadius: 8 }}
            />
          </Col>

          <Col xs={24} md={14}>
            <Space wrap style={{ width: "100%", justifyContent: "flex-end" }}>
              {trainingOptions.length > 0 && (
                <Select
                  value={selectedTrainingId}
                  onChange={setSelectedTrainingId}
                  style={{ minWidth: 200 }}
                  options={[
                    { label: "All Training Programs", value: "ALL" },
                    ...trainingOptions,
                  ]}
                />
              )}

              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                style={{ width: 150 }}
                options={[
                  { label: "All Statuses", value: "ALL" },
                  { label: "Active & Upcoming", value: "ACTIVE" },
                  { label: "Completed", value: "COMPLETED" },
                ]}
              />

              <Button
                icon={<ReloadOutlined />}
                onClick={loadSessions}
                loading={loading}
              >
                Refresh
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Sessions Content */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "60px 0" }}>
          <Spin size="large" tip="Loading online sessions..." />
        </div>
      ) : filteredSessions.length === 0 ? (
        <Card
          bordered={false}
          style={{
            borderRadius: 14,
            padding: "40px 20px",
            textAlign: "center",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          {sessions.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <div>
                  <Typography.Title level={4} style={{ color: "#334155", marginBottom: 8 }}>
                    No Online Sessions Scheduled
                  </Typography.Title>
                  <Typography.Text type="secondary" style={{ display: "block", maxWidth: 500, margin: "0 auto 16px" }}>
                    There are currently no active online sessions for your approved trainings. When your training institute schedules live classes, they will be displayed here.
                  </Typography.Text>
                  <Space>
                    <Button type="primary" onClick={() => navigate("/representative/trainings")}>
                      View Available Trainings
                    </Button>
                    <Button onClick={() => navigate("/representative/my-requests")}>
                      Check My Requests
                    </Button>
                  </Space>
                </div>
              }
            />
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="No online sessions match the selected filters."
            >
              <Button
                onClick={() => {
                  setSearchText("");
                  setStatusFilter("ALL");
                  setSelectedTrainingId("ALL");
                }}
              >
                Reset Filters
              </Button>
            </Empty>
          )}
        </Card>
      ) : (
        <div className="sessions-list-container">
          {filteredSessions.map((session) => {
            const isCompleted = session.status === "COMPLETED";
            const isExpanded = Boolean(expandedSessionIds[session.id]);
            const checklist = session.checklist || {
              prepared: true,
              instructorReady: false,
              instructorJoined: false,
            };

            const formattedDate = dayjs(session.sessionDate).isValid()
              ? dayjs(session.sessionDate).format("MMM D, YYYY")
              : session.sessionDate;
            const dayOfWeek = dayjs(session.sessionDate).isValid()
              ? dayjs(session.sessionDate).format("ddd")
              : "";
            const scheduleString = `${dayOfWeek ? `${dayOfWeek}, ` : ""}${session.timeBlock || `${session.startTime} - ${session.endTime}`} (${formattedDate}) • Africa/Addis_Ababa`;

            const sessionLabel = session.sessionNumber
              ? `Session ${session.sessionNumber}: ${session.title}`
              : session.title;

            const joinUrl = session.meetingUrl?.startsWith("http")
              ? session.meetingUrl
              : `https://${session.meetingUrl}`;

            return (
              <div key={session.id} className="session-detailed-card">
                {/* Top Section */}
                <div className="session-top-row">
                  {/* Left Metadata: Title, Time, Status Pills */}
                  <div className="session-left-meta">
                    <div className="session-card-title">{sessionLabel}</div>

                    <div className="session-card-time">
                      <ClockCircleOutlined style={{ fontSize: 14, color: "#1e293b" }} />
                      <span>{scheduleString}</span>
                    </div>

                    <div className="session-pill-row">
                      <span className="session-pill-upcoming">
                        {isCompleted ? "CONCLUDED" : "UPCOMING"}
                      </span>

                      {isCompleted ? (
                        <span
                          className="session-pill-active"
                          style={{ backgroundColor: "#15803d", cursor: "default" }}
                        >
                          Completed
                        </span>
                      ) : (
                        <span
                          className="session-pill-active"
                          style={{ backgroundColor: "#0284c7", cursor: "default" }}
                        >
                          Active
                        </span>
                      )}

                      {checklist.instructorJoined && !isCompleted && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            backgroundColor: "#dcfce7",
                            color: "#15803d",
                            padding: "3px 10px",
                            borderRadius: 14,
                            border: "1px solid #86efac",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              backgroundColor: "#22c55e",
                            }}
                          />
                          INSTRUCTOR LIVE NOW
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Middle Profile Section: Program Title & Expected Participants */}
                  <div className="session-middle-profile">
                    <div
                      className="session-avatar-circle"
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: "50%",
                        background: "#ffffff",
                        border: "1.5px solid #e2e8f0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        padding: 4,
                        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                        flexShrink: 0,
                      }}
                    >
                      <img
                        src={instituteDefaultLogo}
                        alt="Training Institute"
                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    </div>
                    <div>
                      <div
                        className="session-profile-name"
                        style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", lineHeight: 1.3 }}
                      >
                        {session.trainingTitle || "Training Program"}
                      </div>
                      <div
                        className="session-profile-detail"
                        style={{ fontSize: 13, color: "#475569", fontWeight: 500, marginTop: 2 }}
                      >
                        Participant: {session.expectedParticipants ?? 45}
                      </div>
                    </div>
                  </div>

                  {/* Right Action Button: Join Now */}
                  <div className="session-right-actions">
                    <Button
                      className="session-btn-join-now"
                      href={joinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      icon={<VideoCameraOutlined />}
                      style={{
                        height: 40,
                        padding: "0 22px",
                        fontSize: 14,
                        fontWeight: 700,
                        backgroundColor: isCompleted ? "#0284c7" : "#22c55e",
                        borderColor: isCompleted ? "#0284c7" : "#22c55e",
                        color: "#ffffff",
                        borderRadius: 8,
                      }}
                    >
                      {isCompleted ? "View Meeting / Archive" : "Join Now"}
                    </Button>
                  </div>
                </div>

                {/* Middle Accordion: What we will Learn in this Session? */}
                <div
                  className="session-accordion-banner"
                  onClick={() => toggleAccordion(session.id)}
                  style={{
                    backgroundColor: "#9ad5fd",
                    border: "1px solid #7ec7f8",
                    borderRadius: isExpanded ? "8px 8px 0 0" : 8,
                    cursor: "pointer",
                    marginTop: 18,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <MiniBookIcon />
                    <span
                      className="session-accordion-title"
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: "#0c4a6e",
                        marginLeft: 14,
                      }}
                    >
                      {isCompleted
                        ? "What was Covered in this Session?"
                        : "What we will Learn in this Session?"}
                    </span>
                  </div>

                  <div
                    className="session-chevron-circle"
                    style={{
                      backgroundColor: "#0284c7",
                      transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                    }}
                  >
                    <DownOutlined style={{ fontSize: 13, fontWeight: "bold", color: "#ffffff" }} />
                  </div>
                </div>

                {/* Accordion Expandable Content */}
                {isExpanded && (
                  <div
                    style={{
                      background: "#f0f9ff",
                      border: "1px solid #bae6fd",
                      borderTop: "none",
                      borderRadius: "0 0 8px 8px",
                      padding: "16px 20px",
                    }}
                  >
                    <Typography.Text style={{ fontSize: 14, color: "#334155", display: "block", lineHeight: 1.6 }}>
                      {session.notes || "No pre-session syllabus notes entered for this session."}
                    </Typography.Text>

                    {/* Course Training tag */}
                    <div style={{ marginTop: 12 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>
                        Training Program:{" "}
                      </span>
                      <Tag color="blue" style={{ fontWeight: 600, borderRadius: 6 }}>
                        {session.trainingTitle || "Enrolled Course"}
                      </Tag>
                    </div>

                    {/* Attached Materials List */}
                    <div style={{ marginTop: 14, borderTop: "1px dashed #bae6fd", paddingTop: 12 }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginBottom: 8,
                          flexWrap: "wrap",
                          gap: 8,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#0f172a",
                          }}
                        >
                          Session Materials & Documents:
                        </span>
                        <Button
                          size="small"
                          className="session-btn-practice-mcq"
                          style={{
                            backgroundColor: "#BE5103",
                            borderColor: "#BE5103",
                            color: "#ffffff",
                            fontSize: 12,
                            fontWeight: 600,
                            borderRadius: 6,
                            height: 28,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            openPracticeQuestions(session);
                          }}
                        >
                          <ThunderboltOutlined style={{ fontSize: 12 }} />
                          Practice Questions (MCQ)
                        </Button>
                      </div>
                      {session.materials && session.materials.length > 0 ? (
                        <Space direction="vertical" size={6} style={{ width: "100%" }}>
                          {session.materials.map((mat: InstituteSessionMaterial) => {
                            const matUrl = mat.url.startsWith("http") ? mat.url : `https://${mat.url}`;
                            return (
                              <div
                                key={mat.id}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  padding: "6px 12px",
                                  background: "#ffffff",
                                  borderRadius: 6,
                                  border: "1px solid #e0f2fe",
                                  flexWrap: "wrap",
                                  gap: 8,
                                }}
                              >
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                  <FileTextOutlined style={{ color: "#0284c7", fontSize: 15 }} />
                                  <span style={{ fontSize: 13, fontWeight: 600, color: "#1e293b" }}>
                                    {mat.name}
                                  </span>
                                </span>
                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                  <Button
                                    size="small"
                                    type="text"
                                    style={{
                                      color: "#BE5103",
                                      fontWeight: 600,
                                      fontSize: 12,
                                      padding: "0 6px",
                                      height: 26,
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 4,
                                    }}
                                    onClick={() => openPracticeQuestions(session)}
                                  >
                                    <ThunderboltOutlined style={{ fontSize: 11 }} />
                                    Practice MCQ
                                  </Button>
                                  <a
                                    href={matUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      fontSize: 12,
                                      color: "#0284c7",
                                      fontWeight: 600,
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 4,
                                    }}
                                  >
                                    Open Material <LinkOutlined />
                                  </a>
                                </div>
                              </div>
                            );
                          })}
                        </Space>
                      ) : (
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          No additional documents attached to this session yet.
                        </Typography.Text>
                      )}
                    </div>
                  </div>
                )}

                {/* Bottom Checklist Milestones */}
                <div className="session-checklist-bar">
                  <ChecklistItem
                    checked={checklist.prepared}
                    label="Session Prepared"
                  />
                  <ChecklistItem
                    checked={checklist.instructorReady}
                    label="Instructor Ready"
                  />
                  <ChecklistItem
                    checked={checklist.instructorJoined}
                    label="Instructor Joined"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Practice Questions Modal for Trainees */}
      <Modal
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: "#fff7ed",
                color: "#BE5103",
                border: "1px solid #ffedd5",
              }}
            >
              <ThunderboltOutlined style={{ fontSize: 16 }} />
            </span>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#0f172a" }}>
                Practice Questions (MCQ)
              </div>
              <div style={{ fontSize: 12, fontWeight: 400, color: "#64748b" }}>
                {activeSessionForQuestions?.title} • {activeSessionForQuestions?.trainingTitle}
              </div>
            </div>
          </div>
        }
        open={practiceModalVisible}
        onCancel={() => setPracticeModalVisible(false)}
        width={740}
        footer={[
          <Button key="close" onClick={() => setPracticeModalVisible(false)} style={{ borderRadius: 8 }}>
            Close
          </Button>,
          !isSubmitted && sessionQuestions.length > 0 ? (
            <Button
              key="submit"
              type="primary"
              disabled={answeredCount === 0}
              style={{
                backgroundColor: "#BE5103",
                borderColor: "#BE5103",
                fontWeight: 700,
                borderRadius: 8,
              }}
              onClick={handleSubmitPractice}
            >
              Submit Answers ({answeredCount}/{totalQuestions})
            </Button>
          ) : null,
        ]}
      >
        <div style={{ marginTop: 12 }}>
          {loadingQuestions ? (
            <div style={{ textAlign: "center", padding: "40px 20px" }}>
              <Spin size="large" />
              <div style={{ marginTop: 12, fontSize: 13, color: "#64748b" }}>
                Loading session practice questions...
              </div>
            </div>
          ) : sessionQuestions.length > 0 ? (
            <div>
              {/* Score Results Card: Shown only after submit */}
              {isSubmitted ? (
                <div
                  style={{
                    background:
                      correctCount === totalQuestions
                        ? "#f0fdf4"
                        : scorePercent >= 70
                        ? "#f0f9ff"
                        : "#fff7ed",
                    border: `1.5px solid ${
                      correctCount === totalQuestions
                        ? "#86efac"
                        : scorePercent >= 70
                        ? "#bae6fd"
                        : "#fed7aa"
                    }`,
                    borderRadius: 12,
                    padding: "16px 20px",
                    marginBottom: 20,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 18,
                        fontWeight: 800,
                        color:
                          correctCount === totalQuestions
                            ? "#15803d"
                            : scorePercent >= 70
                            ? "#0369a1"
                            : "#c2410c",
                      }}
                    >
                      You got {correctCount} out of {totalQuestions} right! ({scorePercent}%)
                    </div>
                    <div style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>
                      {correctCount === totalQuestions
                        ? "Outstanding! You got all practice questions right."
                        : scorePercent >= 70
                        ? "Great job! You passed this session's practice exercise."
                        : "Review the correct explanations below to prepare for your upcoming assessments."}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Tag
                      color={correctCount === totalQuestions ? "green" : scorePercent >= 70 ? "blue" : "orange"}
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        padding: "4px 12px",
                        borderRadius: 20,
                      }}
                    >
                      {correctCount === totalQuestions
                        ? "100% Score"
                        : scorePercent >= 70
                        ? "Passed"
                        : "Review Needed"}
                    </Tag>
                    <Tag
                      color="purple"
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        padding: "3px 10px",
                        borderRadius: 14,
                      }}
                    >
                      Single Attempt Completed
                    </Tag>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    background: "#f0f9ff",
                    border: "1px solid #bae6fd",
                    borderRadius: 8,
                    padding: "10px 14px",
                    marginBottom: 16,
                    fontSize: 13,
                    color: "#0369a1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <span>
                    Select an answer for each question. Correct answers and explanations will be revealed after clicking <strong>Submit Answers</strong>.
                  </span>
                  <span style={{ fontWeight: 700, whiteSpace: "nowrap", color: "#0c4a6e" }}>
                    Answered: {answeredCount} / {totalQuestions}
                  </span>
                </div>
              )}

              <div style={{ maxHeight: 480, overflowY: "auto", paddingRight: 6 }}>
                <PracticeQuestionsView
                  questions={sessionQuestions}
                  editable={false}
                  userAnswers={userAnswers}
                  onSelectAnswer={(qId, opt) => setUserAnswers((prev) => ({ ...prev, [qId]: opt }))}
                  isSubmitted={isSubmitted}
                />
              </div>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "#64748b" }}>
              <Empty description="No published practice questions available for this session yet." />
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

export default RepresentativeSessionsPage;

