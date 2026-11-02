import {
  AlignCenterOutlined,
  AlignLeftOutlined,
  AlignRightOutlined,
  AppstoreOutlined,
  BankOutlined,
  BoldOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CodeOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownOutlined,
  FileTextOutlined,
  FilterOutlined,
  ItalicOutlined,
  LinkOutlined,
  OrderedListOutlined,
  PaperClipOutlined,
  PictureOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  RedoOutlined,
  ReloadOutlined,
  ScissorOutlined,
  SearchOutlined,
  TableOutlined,
  ThunderboltOutlined,
  UnderlineOutlined,
  UndoOutlined,
  UnorderedListOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Checkbox,
  Col,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from "antd";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import instituteDefaultLogo from "../../assets/logo_no_bg.png";
import { useAuth } from "../../hooks/useAuth";
import { portalService, type Training } from "../../services/portalService";

export type SessionStatus = "ACTIVE" | "COMPLETED" | "DRAFT";

export type SessionChecklist = {
  prepared: boolean;
  instructorReady: boolean;
  instructorJoined: boolean;
};

export type SessionMaterial = {
  id: string;
  name: string;
  url: string;
};

export type CreatedSession = {
  id: string;
  sessionNumber?: number;
  title: string;
  training: string;
  timeBlock: string;
  date: string;
  meetingLink: string;
  notes: string;
  active: boolean;
  status: SessionStatus;
  completedAt?: string;
  createdAt: string;
  instituteName?: string;
  instituteLogo?: string;
  expectedParticipants?: number;
  checklist?: SessionChecklist;
  materials?: SessionMaterial[];
};

type SessionFormValues = {
  training: string;
  timeBlock: string;
  sessionDate: Dayjs | null;
  sessionTitle: string;
  meetingLink: string;
  expectedParticipants?: number;
  makeActive?: boolean;
};

const DEFAULT_SESSIONS: CreatedSession[] = [
  {
    id: "sess-1",
    sessionNumber: 83,
    title: "Fraction Addition/Subtraction Review",
    training: "Tax Registration & Certification Course 2026",
    timeBlock: "5:00PM - 6:00PM",
    date: dayjs().format("YYYY-MM-DD"),
    meetingLink: "https://meet.google.com/abc-defg-hij",
    notes:
      "Review pre-requisite compliance documentation, core assessment benchmarks, and step-by-step problem sets before attending the live review.",
    active: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    expectedParticipants: 45,
    checklist: {
      prepared: true,
      instructorReady: false,
      instructorJoined: false,
    },
    materials: [
      {
        id: "mat-1",
        name: "Fraction Review Handout & Worked Solutions.pdf",
        url: "https://example.com/handout.pdf",
      },
      {
        id: "mat-2",
        name: "Interactive Whiteboard Notes (Oct 29).pdf",
        url: "https://example.com/notes.pdf",
      },
    ],
  },
  {
    id: "sess-2",
    sessionNumber: 84,
    title: "Corporate ITAS Portal Walkthrough & Filing Demo",
    training: "Corporate ITAS Filing & Withholding Tax",
    timeBlock: "2:00PM - 3:30PM",
    date: dayjs().add(2, "day").format("YYYY-MM-DD"),
    meetingLink: "https://zoom.us/j/9876543210",
    notes:
      "Walkthrough assessment attempt answers, filing workflows, electronic receipts matching, and corporate declaration rubrics.",
    active: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    expectedParticipants: 32,
    checklist: {
      prepared: true,
      instructorReady: false,
      instructorJoined: false,
    },
    materials: [
      {
        id: "mat-3",
        name: "Corporate ITAS Filing Checklist.pdf",
        url: "https://example.com/corporate-checklist.pdf",
      },
    ],
  },
  {
    id: "sess-3",
    sessionNumber: 85,
    title: "VAT Electronic Invoice Matching Live Lab",
    training: "Value Added Tax (VAT) Declarations & Audits",
    timeBlock: "11:15AM - 12:45PM",
    date: dayjs().add(3, "day").format("YYYY-MM-DD"),
    meetingLink: "https://meet.google.com/vat-live-desk",
    notes:
      "Hands-on lab for reconciling sales ledger with ITAS electronic billing records and resolving tax reconciliation exceptions.",
    active: true,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    expectedParticipants: 50,
    checklist: {
      prepared: true,
      instructorReady: false,
      instructorJoined: false,
    },
    materials: [],
  },
  {
    id: "sess-4",
    sessionNumber: 82,
    title: "Introduction to Ethiopian ITAS Taxpayer Portal",
    training: "Tax Registration & Certification Course 2026",
    timeBlock: "5:00PM - 6:00PM",
    date: dayjs().subtract(2, "day").format("YYYY-MM-DD"),
    meetingLink: "https://meet.google.com/rec-archived-01",
    notes:
      "Orientation on digital TIN authentication, password reset procedures, firm delegation setup, and candidate credentials setup.",
    active: false,
    status: "COMPLETED",
    completedAt: dayjs().subtract(2, "day").toISOString(),
    createdAt: dayjs().subtract(5, "day").toISOString(),
    expectedParticipants: 38,
    checklist: {
      prepared: true,
      instructorReady: false,
      instructorJoined: false,
    },
    materials: [
      {
        id: "mat-4",
        name: "Session 82 Recorded Lecture Archive.mp4",
        url: "https://example.com/session82.mp4",
      },
    ],
  },
  {
    id: "sess-5",
    sessionNumber: 81,
    title: "Annual Declaration & Withholding Schedules",
    training: "Corporate ITAS Filing & Withholding Tax",
    timeBlock: "2:00PM - 3:30PM",
    date: dayjs().subtract(4, "day").format("YYYY-MM-DD"),
    meetingLink: "https://zoom.us/j/rec-archived-02",
    notes:
      "Detailed review of schedule A, B, and C with withholding tax remittance receipts and compliance verification.",
    active: false,
    status: "COMPLETED",
    completedAt: dayjs().subtract(4, "day").toISOString(),
    createdAt: dayjs().subtract(7, "day").toISOString(),
    expectedParticipants: 42,
    checklist: {
      prepared: true,
      instructorReady: false,
      instructorJoined: false,
    },
    materials: [],
  },
];

const TIME_BLOCKS = [
  { value: "5:00PM - 6:00PM", label: "5:00PM - 6:00PM (Evening Session 1)" },
  { value: "08:00 AM - 09:30 AM", label: "08:00 AM - 09:30 AM (Morning Session 1)" },
  { value: "09:30 AM - 11:00 AM", label: "09:30 AM - 11:00 AM (Morning Session 2)" },
  { value: "11:15 AM - 12:45 PM", label: "11:15 AM - 12:45 PM (Midday Session)" },
  { value: "02:00 PM - 03:30 PM", label: "02:00 PM - 03:30 PM (Afternoon Session 1)" },
  { value: "03:45 PM - 05:15 PM", label: "03:45 PM - 05:15 PM (Afternoon Session 2)" },
];

const FALLBACK_TRAININGS = [
  { value: "Tax Registration & Certification Course 2026", label: "Tax Registration & Certification Course 2026" },
  { value: "Corporate ITAS Filing & Withholding Tax", label: "Corporate ITAS Filing & Withholding Tax" },
  { value: "Value Added Tax (VAT) Declarations & Audits", label: "Value Added Tax (VAT) Declarations & Audits" },
  { value: "Customs & Excise Tax Compliance Workshop", label: "Customs & Excise Tax Compliance Workshop" },
  { value: "Financial Accounting & Electronic Invoicing", label: "Financial Accounting & Electronic Invoicing" },
];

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
 * Individual checklist milestone item matching the picture's icons
 */
function ChecklistItem({
  checked,
  label,
  onClick,
}: {
  checked: boolean;
  label: string;
  onClick?: () => void;
}) {
  return (
    <span
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        cursor: onClick ? "pointer" : "default",
        userSelect: "none",
        fontSize: 13,
        fontWeight: 500,
        color: "#334155",
      }}
    >
      {checked ? (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 15,
            height: 15,
            borderRadius: 3,
            backgroundColor: "#22c55e",
            color: "#ffffff",
            fontSize: 10,
            fontWeight: "bold",
            lineHeight: 1,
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
            width: 15,
            height: 15,
            color: "#ef4444",
            fontSize: 13,
            fontWeight: "bold",
            lineHeight: 1,
          }}
        >
          ✕
        </span>
      )}
      <span>{label}</span>
    </span>
  );
}

export function InstituteCreateSessionPage() {
  const { user } = useAuth();
  const currentInstituteName =
    user?.displayName && user.displayName.trim().length > 0
      ? user.displayName
      : "Ethiopian ITAS Training Institute";
  const currentInstituteLogo = user?.profileImageUrl || instituteDefaultLogo;

  const [searchParams, setSearchParams] = useSearchParams();
  const currentTabParam = searchParams.get("tab");
  const activeTab: "assign" | "active" | "completed" =
    currentTabParam === "active" || currentTabParam === "completed"
      ? currentTabParam
      : "assign";

  const [form] = Form.useForm<SessionFormValues>();
  const [noteContent, setNoteContent] = useState("");
  const [makeActive, setMakeActive] = useState(false);
  const [trainingOptions, setTrainingOptions] = useState(FALLBACK_TRAININGS);
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Active Sessions Filter States
  const [activeTrainingFilter, setActiveTrainingFilter] = useState<string>("ALL");
  const [activeSearchQuery, setActiveSearchQuery] = useState<string>("");

  // Completed Sessions Filter States
  const [completedTrainingFilter, setCompletedTrainingFilter] = useState<string>("ALL");
  const [completedSearchQuery, setCompletedSearchQuery] = useState<string>("");

  // Accordion Expand State: mapped by session id
  const [expandedSessionIds, setExpandedSessionIds] = useState<Record<string, boolean>>({
    "sess-1": false,
  });

  // Attach Material Modal State
  const [attachModalVisible, setAttachModalVisible] = useState(false);
  const [currentSessionForAttach, setCurrentSessionForAttach] = useState<CreatedSession | null>(null);
  const [attachForm] = Form.useForm<{ name: string; url: string }>();

  const [sessions, setSessions] = useState<CreatedSession[]>(() => {
    try {
      const stored = localStorage.getItem("rtts_institute_sessions");
      if (stored) {
        const parsed = JSON.parse(stored) as CreatedSession[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const normalized = parsed.map((item, idx) => ({
            ...item,
            sessionNumber: item.sessionNumber || 80 + idx,
            status: item.status || (item.active ? "ACTIVE" : "DRAFT"),
            expectedParticipants: item.expectedParticipants || (idx % 2 === 0 ? 45 : 32),
            instituteName: item.instituteName || currentInstituteName,
            instituteLogo: item.instituteLogo || currentInstituteLogo,
            checklist: {
              prepared: true,
              instructorReady: false,
              instructorJoined: false,
            },
            materials: item.materials || [],
          }));
          const hasCompleted = normalized.some((s) => s.status === "COMPLETED");
          if (!hasCompleted) {
            const defaultCompleted = DEFAULT_SESSIONS.filter((s) => s.status === "COMPLETED");
            return [...normalized, ...defaultCompleted];
          }
          return normalized;
        }
      }
    } catch {
      // fallback
    }
    return DEFAULT_SESSIONS;
  });

  useEffect(() => {
    try {
      localStorage.setItem("rtts_institute_sessions", JSON.stringify(sessions));
    } catch {
      // Ignore storage errors
    }
  }, [sessions]);

  useEffect(() => {
    portalService
      .listInstituteTrainings()
      .then((response) => {
        if (response.data && response.data.length > 0) {
          const fetched = response.data.map((training: Training) => ({
            value: training.title,
            label: `${training.title} (${training.startDate} - ${training.endDate})`,
          }));
          setTrainingOptions(fetched);
        }
      })
      .catch(() => {
        // Fallback trainings used on failure
      });
  }, []);

  const handleTabChange = (tab: "assign" | "active" | "completed") => {
    setSearchParams({ tab });
  };

  const activeSessions = useMemo(() => {
    return sessions.filter(
      (s) => s.status === "ACTIVE" || (s.active && s.status !== "COMPLETED")
    );
  }, [sessions]);

  const completedSessions = useMemo(() => {
    return sessions.filter((s) => s.status === "COMPLETED");
  }, [sessions]);

  const availableTrainings = useMemo(() => {
    const set = new Set<string>();
    trainingOptions.forEach((t) => set.add(t.value));
    sessions.forEach((s) => {
      if (s.training) set.add(s.training);
    });
    return Array.from(set);
  }, [trainingOptions, sessions]);

  const filteredActiveSessions = useMemo(() => {
    return activeSessions.filter((s) => {
      const matchTraining =
        activeTrainingFilter === "ALL" || s.training === activeTrainingFilter;
      const matchSearch =
        !activeSearchQuery.trim() ||
        s.title.toLowerCase().includes(activeSearchQuery.toLowerCase()) ||
        s.training.toLowerCase().includes(activeSearchQuery.toLowerCase()) ||
        s.notes.toLowerCase().includes(activeSearchQuery.toLowerCase());
      return matchTraining && matchSearch;
    });
  }, [activeSessions, activeTrainingFilter, activeSearchQuery]);

  const filteredCompletedSessions = useMemo(() => {
    return completedSessions.filter((s) => {
      const matchTraining =
        completedTrainingFilter === "ALL" || s.training === completedTrainingFilter;
      const matchSearch =
        !completedSearchQuery.trim() ||
        s.title.toLowerCase().includes(completedSearchQuery.toLowerCase()) ||
        s.training.toLowerCase().includes(completedSearchQuery.toLowerCase()) ||
        s.notes.toLowerCase().includes(completedSearchQuery.toLowerCase());
      return matchTraining && matchSearch;
    });
  }, [completedSessions, completedTrainingFilter, completedSearchQuery]);

  const charCount = noteContent.length;
  const wordCount = noteContent.trim() ? noteContent.trim().split(/\s+/).length : 0;

  function insertFormatting(prefix: string, suffix = "") {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = noteContent.substring(start, end);
    const replacement = prefix + (selectedText || "text") + suffix;
    const newContent = noteContent.substring(0, start) + replacement + noteContent.substring(end);
    setNoteContent(newContent);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selectedText.length || 4));
    }, 50);
  }

  function handleAssignSession(values: SessionFormValues) {
    setSubmitting(true);
    try {
      const isSessionActive = Boolean(makeActive);
      const nextSessionNum = 80 + sessions.length + 1;
      const newSession: CreatedSession = {
        id: `sess-${Date.now()}`,
        sessionNumber: nextSessionNum,
        title: values.sessionTitle.trim(),
        training: values.training,
        timeBlock: values.timeBlock,
        date: values.sessionDate ? values.sessionDate.format("YYYY-MM-DD") : dayjs().format("YYYY-MM-DD"),
        meetingLink: values.meetingLink.trim(),
        notes: noteContent.trim(),
        active: isSessionActive,
        status: isSessionActive ? "ACTIVE" : "DRAFT",
        createdAt: new Date().toISOString(),
        expectedParticipants: values.expectedParticipants ? Number(values.expectedParticipants) : 45,
        instituteName: currentInstituteName,
        instituteLogo: currentInstituteLogo,
        checklist: {
          prepared: true,
          instructorReady: false,
          instructorJoined: false,
        },
        materials: [],
      };

      setSessions((prev) => [newSession, ...prev]);
      message.success(`Session "${newSession.title}" assigned successfully.`);

      form.resetFields();
      setNoteContent("");
      setMakeActive(false);

      if (isSessionActive) {
        setSearchParams({ tab: "active" });
      }
    } catch {
      message.error("Unable to assign session. Please check the form fields.");
    } finally {
      setSubmitting(false);
    }
  }

  function markSessionAsCompleted(id: string) {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              status: "COMPLETED",
              active: false,
              completedAt: new Date().toISOString(),
            }
          : s
      )
    );
    message.success("Session marked as completed and moved to Completed Sessions.");
  }

  function reactivateSession(id: string) {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              status: "ACTIVE",
              active: true,
              completedAt: undefined,
            }
          : s
      )
    );
    message.success("Session reactivated and moved to Active Sessions.");
  }

  function toggleSessionActive(id: string) {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const willBeActive = !s.active;
        return {
          ...s,
          active: willBeActive,
          status: willBeActive ? "ACTIVE" : "DRAFT",
        };
      })
    );
  }

  function deleteSession(id: string) {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    message.success("Session removed.");
  }

  function scheduleForTraining(trainingTitle: string) {
    form.setFieldsValue({ training: trainingTitle });
    setSearchParams({ tab: "assign" });
  }

  function toggleAccordion(sessionId: string) {
    setExpandedSessionIds((prev) => ({
      ...prev,
      [sessionId]: !prev[sessionId],
    }));
  }

  function toggleChecklistMilestone(sessionId: string, milestone: keyof SessionChecklist) {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const currentChecklist = s.checklist || {
          prepared: true,
          instructorReady: false,
          instructorJoined: false,
        };
        const willBeActive = !currentChecklist[milestone];
        const updated = {
          ...currentChecklist,
          [milestone]: willBeActive,
        };

        if (milestone === "instructorJoined" && willBeActive) {
          message.success({
            content: `Instructor Joined! Live notification broadcasted to all enrolled candidates: Instructor is now LIVE in "${s.title}".`,
            duration: 5,
          });
        } else if (milestone === "instructorReady" && willBeActive) {
          message.info(`Instructor Ready status marked for "${s.title}".`);
        }

        return {
          ...s,
          checklist: updated,
        };
      })
    );
  }

  function openAttachModal(session: CreatedSession) {
    setCurrentSessionForAttach(session);
    attachForm.resetFields();
    setAttachModalVisible(true);
  }

  function handleSaveMaterial(values: { name: string; url: string }) {
    if (!currentSessionForAttach) return;
    const newMaterial: SessionMaterial = {
      id: `mat-${Date.now()}`,
      name: values.name.trim(),
      url: values.url.trim(),
    };

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== currentSessionForAttach.id) return s;
        const currentMaterials = s.materials || [];
        return {
          ...s,
          materials: [...currentMaterials, newMaterial],
        };
      })
    );

    message.success(`Material "${values.name}" attached successfully.`);
    setAttachModalVisible(false);
    attachForm.resetFields();
    setExpandedSessionIds((prev) => ({
      ...prev,
      [currentSessionForAttach.id]: true,
    }));
  }

  /**
   * Helper to render the session card identical to the screenshot
   */
  function renderSessionCard(session: CreatedSession, isCompletedView = false) {
    const isExpanded = Boolean(expandedSessionIds[session.id]);
    const checklist = session.checklist || {
      prepared: true,
      instructorReady: false,
      instructorJoined: false,
    };

    const displayName = session.instituteName || currentInstituteName;
    const displayLogo = session.instituteLogo || currentInstituteLogo;
    const expectedCount = session.expectedParticipants ?? 45;

    const formattedDate = dayjs(session.date).isValid()
      ? dayjs(session.date).format("MMM D, YYYY")
      : dayjs().format("MMM D, YYYY");
    const dayOfWeek = dayjs(session.date).isValid()
      ? dayjs(session.date).format("ddd")
      : dayjs().format("ddd");
    const scheduleString = `${dayOfWeek}, ${session.timeBlock} (${formattedDate})`;

    const sessionLabel = session.sessionNumber
      ? `Session ${session.sessionNumber}: ${session.title}`
      : `Session: ${session.title}`;

    return (
      <div key={session.id} className="session-detailed-card">
        {/* Top Section */}
        <div className="session-top-row">
          {/* Left Metadata: Title, Time, Pills */}
          <div className="session-left-meta">
            <div className="session-card-title">
              {sessionLabel}
            </div>

            <div className="session-card-time">
              <ClockCircleOutlined style={{ fontSize: 14, color: "#1e293b" }} />
              <span>{scheduleString}</span>
            </div>

            <div className="session-pill-row">
              <span className="session-pill-upcoming">
                {isCompletedView ? "CONCLUDED" : "UPCOMING"}
              </span>

              {isCompletedView ? (
                <span className="session-pill-active" style={{ backgroundColor: "#15803d" }}>
                  Completed
                </span>
              ) : (
                <span
                  className="session-pill-active"
                  onClick={() => toggleSessionActive(session.id)}
                  title="Click to toggle status"
                >
                  {session.active ? "Active" : "Draft"}
                </span>
              )}

              <Popconfirm
                title="Delete session?"
                description="Are you sure you want to remove this session?"
                onConfirm={() => deleteSession(session.id)}
                okText="Yes"
                cancelText="No"
              >
                <button type="button" className="session-pill-delete">
                  Delete
                </button>
              </Popconfirm>
            </div>
          </div>

          {/* Middle Profile Section: Training Institute Logo & Name, Expected Participants */}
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
              {displayLogo ? (
                <img
                  src={displayLogo}
                  alt={displayName}
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = instituteDefaultLogo;
                  }}
                />
              ) : (
                <BankOutlined style={{ fontSize: 22, color: "#0284c7" }} />
              )}
            </div>
            <div>
              <div
                className="session-profile-name"
                style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", lineHeight: 1.3 }}
              >
                {displayName}
              </div>
              <div
                className="session-profile-detail"
                style={{ fontSize: 13, color: "#475569", fontWeight: 500, marginTop: 2 }}
              >
                Participant: {expectedCount}
              </div>
            </div>
          </div>

          {/* Right Action Buttons: Ready, Join Now, + Attach Material */}
          <div className="session-right-actions">
            {isCompletedView ? (
              <Button className="session-btn-ready" style={{ backgroundColor: "#15803d" }}>
                Completed
              </Button>
            ) : (
              <Popconfirm
                title="Mark session as completed?"
                description="Conclude this live session and move it to Completed Sessions?"
                okText="Complete"
                cancelText="Cancel"
                onConfirm={() => markSessionAsCompleted(session.id)}
              >
                <Button className="session-btn-ready">
                  Ready
                </Button>
              </Popconfirm>
            )}

            <Button
              className="session-btn-join-now"
              href={
                session.meetingLink.startsWith("http")
                  ? session.meetingLink
                  : `https://${session.meetingLink}`
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              {isCompletedView ? "View Archive" : "Join Now"}
            </Button>

            <Button
              className="session-btn-attach"
              onClick={() => openAttachModal(session)}
            >
              + Attach Material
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
              {isCompletedView
                ? "What was Covered in this Session?"
                : "What we will Learn in this Session?"}
            </span>
          </div>

          <div
            className="session-chevron-circle"
            style={{
              backgroundColor: "#0284c7",
              transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
            }}
          >
            <DownOutlined style={{ fontSize: 13, fontWeight: "bold" }} />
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
            <Typography.Text style={{ fontSize: 14, color: "#334155", display: "block" }}>
              {session.notes || "No pre-session syllabus entered for this session."}
            </Typography.Text>

            {/* Course Training tag */}
            <div style={{ marginTop: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>
                Training Program:{" "}
              </span>
              <Tag color="blue" style={{ fontWeight: 600, borderRadius: 6 }}>
                {session.training}
              </Tag>
            </div>

            {/* Attached Materials List */}
            {session.materials && session.materials.length > 0 && (
              <div style={{ marginTop: 14, borderTop: "1px dashed #bae6fd", paddingTop: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", display: "block", marginBottom: 6 }}>
                  Attached Materials & Documents:
                </span>
                <Space direction="vertical" size={6} style={{ width: "100%" }}>
                  {session.materials.map((mat) => (
                    <div
                      key={mat.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 13,
                        color: "#0284c7",
                      }}
                    >
                      <PaperClipOutlined style={{ color: "#0284c7" }} />
                      <a
                        href={mat.url.startsWith("http") ? mat.url : `https://${mat.url}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#0284c7", fontWeight: 500, textDecoration: "underline" }}
                      >
                        {mat.name}
                      </a>
                    </div>
                  ))}
                </Space>
              </div>
            )}
          </div>
        )}

        {/* Bottom Checklist Milestones: Session Prepared, Instructor Ready, Instructor Joined */}
        <div className="session-checklist-bar">
          <ChecklistItem
            checked={checklist.prepared}
            label="Session Prepared"
            onClick={() => toggleChecklistMilestone(session.id, "prepared")}
          />
          <ChecklistItem
            checked={checklist.instructorReady}
            label="Instructor Ready"
            onClick={() => toggleChecklistMilestone(session.id, "instructorReady")}
          />
          <Tooltip
            title={
              checklist.instructorJoined
                ? "Instructor has joined! Live broadcast notification sent to enrolled candidates."
                : "Click to mark Instructor Joined: Broadcasts live notification to all enrolled candidates that the instructor is live!"
            }
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                cursor: "pointer",
              }}
              onClick={() => toggleChecklistMilestone(session.id, "instructorJoined")}
            >
              <ChecklistItem
                checked={checklist.instructorJoined}
                label="Instructor Joined"
              />
              {checklist.instructorJoined ? (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    backgroundColor: "#dcfce7",
                    color: "#15803d",
                    padding: "2px 7px",
                    borderRadius: 4,
                    border: "1px solid #86efac",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      backgroundColor: "#22c55e",
                      display: "inline-block",
                    }}
                  />
                  LIVE NOTIFIED
                </span>
              ) : (
                <span
                  style={{
                    fontSize: 11,
                    color: "#ea580c",
                    fontWeight: 600,
                    backgroundColor: "#fff7ed",
                    border: "1px solid #fed7aa",
                    padding: "1px 6px",
                    borderRadius: 4,
                  }}
                >
                  notifies participants live
                </span>
              )}
            </span>
          </Tooltip>
        </div>
      </div>
    );
  }

  return (
    <div className="institute-session-page-container" style={{ padding: "8px 4px 40px" }}>
      {/* =========================================================
          Top Navbar: Dashboard Link + Assign, Active & Completed Choices
          ========================================================= */}
      <div
        className="institute-session-breadcrumb"
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 10,
          padding: "10px 18px",
          marginBottom: 24,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          boxShadow: "0 1px 4px rgba(15, 23, 42, 0.04)",
        }}
      >
        {/* Left Side: Dashboard Navigation */}
        <Link
          to="/institute/dashboard"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            color: "#334155",
            fontWeight: 600,
            fontSize: 14,
            textDecoration: "none",
          }}
        >
          <AppstoreOutlined style={{ color: "#0284c7", fontSize: 16 }} />
          <span>Dashboard</span>
        </Link>

        {/* Right Side: Navbar choices (Assign Session | Active Sessions | Completed Sessions) */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {/* 1. Assign Session Button */}
          <Button
            type={activeTab === "assign" ? "primary" : "default"}
            icon={<ThunderboltOutlined />}
            onClick={() => handleTabChange("assign")}
            className="session-navbar-btn"
            style={{
              fontWeight: 600,
              fontSize: 13,
              height: 38,
              borderRadius: 8,
              backgroundColor: activeTab === "assign" ? "#ea580c" : "#ffffff",
              borderColor: activeTab === "assign" ? "#ea580c" : "#d1d5db",
              color: activeTab === "assign" ? "#ffffff" : "#334155",
              boxShadow: activeTab === "assign" ? "0 2px 6px rgba(234, 88, 12, 0.28)" : "none",
              cursor: "pointer",
            }}
          >
            Assign Session
          </Button>

          {/* 2. Active Sessions Button */}
          <Button
            type={activeTab === "active" ? "primary" : "default"}
            icon={<PlayCircleOutlined />}
            onClick={() => handleTabChange("active")}
            className="session-navbar-btn"
            style={{
              fontWeight: 600,
              fontSize: 13,
              height: 38,
              borderRadius: 8,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              backgroundColor: activeTab === "active" ? "#0284c7" : "#ffffff",
              borderColor: activeTab === "active" ? "#0284c7" : "#d1d5db",
              color: activeTab === "active" ? "#ffffff" : "#334155",
              boxShadow: activeTab === "active" ? "0 2px 6px rgba(2, 132, 199, 0.28)" : "none",
              cursor: "pointer",
            }}
          >
            <span>Active Sessions</span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 11,
                fontWeight: 700,
                padding: "1px 8px",
                borderRadius: 12,
                backgroundColor: activeTab === "active" ? "#ffffff" : "#e0f2fe",
                color: activeTab === "active" ? "#0284c7" : "#0369a1",
                minWidth: 20,
              }}
            >
              {activeSessions.length}
            </span>
          </Button>

          {/* 3. Completed Sessions Button */}
          <Button
            type={activeTab === "completed" ? "primary" : "default"}
            icon={<CheckCircleOutlined />}
            onClick={() => handleTabChange("completed")}
            className="session-navbar-btn"
            style={{
              fontWeight: 600,
              fontSize: 13,
              height: 38,
              borderRadius: 8,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              backgroundColor: activeTab === "completed" ? "#059669" : "#ffffff",
              borderColor: activeTab === "completed" ? "#059669" : "#d1d5db",
              color: activeTab === "completed" ? "#ffffff" : "#334155",
              boxShadow: activeTab === "completed" ? "0 2px 6px rgba(5, 150, 105, 0.28)" : "none",
              cursor: "pointer",
            }}
          >
            <span>Completed Sessions</span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 11,
                fontWeight: 700,
                padding: "1px 8px",
                borderRadius: 12,
                backgroundColor: activeTab === "completed" ? "#ffffff" : "#d1fae5",
                color: activeTab === "completed" ? "#059669" : "#047857",
                minWidth: 20,
              }}
            >
              {completedSessions.length}
            </span>
          </Button>
        </div>
      </div>

      {/* =========================================================
          VIEW 1: ASSIGN NEW SESSION FORM
          ========================================================= */}
      {activeTab === "assign" && (
        <div className="session-tab-view-assign">
          {/* Main Title */}
          <div style={{ marginBottom: 24 }}>
            <Typography.Title
              level={3}
              style={{
                margin: "0 0 6px 0",
                fontSize: 22,
                fontWeight: 700,
                color: "#0f172a",
                letterSpacing: "-0.01em",
              }}
            >
              Create new session
            </Typography.Title>
            <Typography.Text style={{ color: "#64748b", fontSize: 14 }}>
              Schedule live webinar links, assign syllabus topics, and publish online classrooms for candidate cohorts.
            </Typography.Text>
          </div>

          {/* Form Container */}
          <Form
            form={form}
            layout="vertical"
            onFinish={handleAssignSession}
            requiredMark={false}
          >
            {/* Row 1: Choose Training & Choose time block */}
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="training"
                  rules={[{ required: true, message: "Please choose a training" }]}
                  style={{ marginBottom: 16 }}
                >
                  <Select
                    showSearch
                    size="large"
                    placeholder="Choose Training"
                    options={trainingOptions}
                    filterOption={(input, option) =>
                      (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                    }
                    className="institute-session-select"
                    style={{ width: "100%", height: 46 }}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="timeBlock"
                  rules={[{ required: true, message: "Please choose a time block" }]}
                  style={{ marginBottom: 16 }}
                >
                  <Select
                    size="large"
                    placeholder={
                      <span style={{ display: "flex", alignItems: "center", gap: 8, color: "#94a3b8" }}>
                        <ClockCircleOutlined style={{ fontSize: 15 }} />
                        <span>Choose time block</span>
                      </span>
                    }
                    options={TIME_BLOCKS}
                    className="institute-session-select"
                    style={{ width: "100%", height: 46 }}
                  />
                </Form.Item>
              </Col>
            </Row>

            {/* Row 2: Select a session date that aligns with the chosen time block */}
            <Row gutter={16}>
              <Col span={24}>
                <Form.Item
                  name="sessionDate"
                  rules={[{ required: true, message: "Please select a session date" }]}
                  style={{ marginBottom: 16 }}
                >
                  <DatePicker
                    size="large"
                    placeholder="Select a session date that aligns with the chosen time block"
                    style={{ width: "100%", height: 46, borderRadius: 8 }}
                    format="YYYY-MM-DD"
                  />
                </Form.Item>
              </Col>
            </Row>

            {/* Row 3: Session Title, Expected Participants & Meeting link */}
            <Row gutter={16}>
              <Col xs={24} md={10}>
                <Form.Item
                  name="sessionTitle"
                  rules={[{ required: true, message: "Please enter a session title" }]}
                  style={{ marginBottom: 16 }}
                >
                  <Input
                    size="large"
                    placeholder="Session Title"
                    style={{ height: 46, borderRadius: 8 }}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={5}>
                <Form.Item
                  name="expectedParticipants"
                  style={{ marginBottom: 16 }}
                >
                  <Input
                    type="number"
                    min={1}
                    size="large"
                    placeholder="Participants (e.g. 45)"
                    style={{ height: 46, borderRadius: 8 }}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={9}>
                <Form.Item
                  name="meetingLink"
                  rules={[
                    { required: true, message: "Please provide a meeting link" },
                    { type: "url", message: "Please enter a valid URL (e.g. https://meet.google.com/...)" },
                  ]}
                  style={{ marginBottom: 16 }}
                >
                  <Input
                    size="large"
                    placeholder="Add Zoom / Google meet link for the session"
                    style={{ height: 46, borderRadius: 8 }}
                  />
                </Form.Item>
              </Col>
            </Row>

            {/* Row 4: Rich Text Editor Box (Pre-session note) */}
            <div
              className="institute-rich-editor"
              style={{
                background: "#ffffff",
                border: "1px solid #d9d9d9",
                borderRadius: 8,
                overflow: "hidden",
                marginBottom: 20,
                transition: "border-color 0.2s ease, box-shadow 0.2s ease",
              }}
            >
              {/* Toolbar */}
              <div
                className="institute-rich-toolbar"
                style={{
                  background: "#f8fafc",
                  borderBottom: "1px solid #e2e8f0",
                  padding: "8px 12px",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Tooltip title="Bold">
                  <Button
                    type="text"
                    size="small"
                    icon={<BoldOutlined />}
                    onClick={() => insertFormatting("**", "**")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Italic">
                  <Button
                    type="text"
                    size="small"
                    icon={<ItalicOutlined />}
                    onClick={() => insertFormatting("*", "*")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Underline">
                  <Button
                    type="text"
                    size="small"
                    icon={<UnderlineOutlined />}
                    onClick={() => insertFormatting("<u>", "</u>")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Strikethrough">
                  <Button
                    type="text"
                    size="small"
                    style={{ fontWeight: "bold" }}
                    onClick={() => insertFormatting("~~", "~~")}
                    className="editor-btn"
                  >
                    S
                  </Button>
                </Tooltip>

                <span className="editor-divider" style={{ width: 1, height: 18, background: "#cbd5e1", margin: "0 4px" }} />

                <Tooltip title="Bullet List">
                  <Button
                    type="text"
                    size="small"
                    icon={<UnorderedListOutlined />}
                    onClick={() => insertFormatting("\n- ")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Numbered List">
                  <Button
                    type="text"
                    size="small"
                    icon={<OrderedListOutlined />}
                    onClick={() => insertFormatting("\n1. ")}
                    className="editor-btn"
                  />
                </Tooltip>

                <span className="editor-divider" style={{ width: 1, height: 18, background: "#cbd5e1", margin: "0 4px" }} />

                <Tooltip title="Align Left">
                  <Button
                    type="text"
                    size="small"
                    icon={<AlignLeftOutlined />}
                    onClick={() => insertFormatting("\n<div align=\"left\">\n", "\n</div>\n")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Align Center">
                  <Button
                    type="text"
                    size="small"
                    icon={<AlignCenterOutlined />}
                    onClick={() => insertFormatting("\n<div align=\"center\">\n", "\n</div>\n")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Align Right">
                  <Button
                    type="text"
                    size="small"
                    icon={<AlignRightOutlined />}
                    onClick={() => insertFormatting("\n<div align=\"right\">\n", "\n</div>\n")}
                    className="editor-btn"
                  />
                </Tooltip>

                <span className="editor-divider" style={{ width: 1, height: 18, background: "#cbd5e1", margin: "0 4px" }} />

                <Tooltip title="Insert Image">
                  <Button
                    type="text"
                    size="small"
                    icon={<PictureOutlined />}
                    onClick={() => insertFormatting("![Image](", ")")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Attach File">
                  <Button
                    type="text"
                    size="small"
                    icon={<FileTextOutlined />}
                    onClick={() => insertFormatting("[File: ", "]")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Embed Video">
                  <Button
                    type="text"
                    size="small"
                    icon={<VideoCameraOutlined />}
                    onClick={() => insertFormatting("[Video: ", "]")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Insert Table">
                  <Button
                    type="text"
                    size="small"
                    icon={<TableOutlined />}
                    onClick={() => insertFormatting("\n| Header 1 | Header 2 |\n| --- | --- |\n| Item 1 | Item 2 |\n")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Insert Link">
                  <Button
                    type="text"
                    size="small"
                    icon={<LinkOutlined />}
                    onClick={() => insertFormatting("[Link](", ")")}
                    className="editor-btn"
                  />
                </Tooltip>

                <span className="editor-divider" style={{ width: 1, height: 18, background: "#cbd5e1", margin: "0 4px" }} />

                <Tooltip title="Code snippet">
                  <Button
                    type="text"
                    size="small"
                    icon={<CodeOutlined />}
                    onClick={() => insertFormatting("`", "`")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Undo">
                  <Button
                    type="text"
                    size="small"
                    icon={<UndoOutlined />}
                    onClick={() => setNoteContent((prev) => prev.slice(0, -1))}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Redo">
                  <Button
                    type="text"
                    size="small"
                    icon={<RedoOutlined />}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Copy all text">
                  <Button
                    type="text"
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => {
                      void navigator.clipboard.writeText(noteContent);
                      message.info("Note copied to clipboard.");
                    }}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Clear all text">
                  <Button
                    type="text"
                    size="small"
                    icon={<ScissorOutlined />}
                    onClick={() => setNoteContent("")}
                    className="editor-btn"
                  />
                </Tooltip>
                <Tooltip title="Insert Calendar Date">
                  <Button
                    type="text"
                    size="small"
                    icon={<CalendarOutlined />}
                    onClick={() => insertFormatting(`[${dayjs().format("YYYY-MM-DD")}]`)}
                    className="editor-btn"
                  />
                </Tooltip>
              </div>

              {/* Text Area */}
              <textarea
                ref={textareaRef}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Pre-session note (optional)"
                rows={6}
                style={{
                  width: "100%",
                  minHeight: 160,
                  padding: "14px 16px",
                  border: "none",
                  outline: "none",
                  resize: "vertical",
                  fontSize: 14,
                  fontFamily: "inherit",
                  color: "#334155",
                  background: "#ffffff",
                  boxSizing: "border-box",
                }}
              />

              {/* Footer Bar with Char / Word count */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "6px 14px",
                  borderTop: "1px solid #f1f5f9",
                  background: "#fafafa",
                  fontSize: 11,
                  fontWeight: 600,
                  color: "#64748b",
                  letterSpacing: "0.03em",
                }}
              >
                <span style={{ fontSize: 13, color: "#94a3b8" }}>:::</span>
                <span>
                  CHARS: {charCount}&nbsp;&nbsp;&nbsp;WORDS: {wordCount}
                </span>
              </div>
            </div>

            {/* Row 5: Checkbox & Assign Session Button */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 16,
                marginBottom: 40,
              }}
            >
              <Checkbox
                checked={makeActive}
                onChange={(e) => setMakeActive(e.target.checked)}
                style={{ fontSize: 14, fontWeight: 500, color: "#334155" }}
              >
                Make the session active (immediately available in Active Sessions)
              </Checkbox>

              <Button
                type="primary"
                htmlType="submit"
                loading={submitting}
                className="institute-assign-session-btn"
                style={{
                  backgroundColor: "#ea580c",
                  borderColor: "#ea580c",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: 15,
                  height: 44,
                  padding: "0 34px",
                  borderRadius: 8,
                  boxShadow: "0 2px 6px rgba(234, 88, 12, 0.3)",
                  cursor: "pointer",
                }}
              >
                Assign Session
              </Button>
            </div>
          </Form>

          {/* Directory of All Assigned Sessions */}
          <div style={{ marginTop: 20 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <Typography.Title
                  level={3}
                  style={{
                    margin: 0,
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#0f172a",
                  }}
                >
                  All Assigned Sessions Directory
                </Typography.Title>
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  Showing {sessions.length} total scheduled, active, or completed sessions.
                </Typography.Text>
              </div>

              <Space>
                <Button
                  icon={<PlayCircleOutlined />}
                  onClick={() => handleTabChange("active")}
                  style={{ borderRadius: 6, fontWeight: 500 }}
                >
                  View Active ({activeSessions.length})
                </Button>
                <Button
                  icon={<CheckCircleOutlined />}
                  onClick={() => handleTabChange("completed")}
                  style={{ borderRadius: 6, fontWeight: 500 }}
                >
                  View Completed ({completedSessions.length})
                </Button>
              </Space>
            </div>

            <Card
              style={{
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 4px 12px rgba(15, 23, 42, 0.04)",
                overflow: "hidden",
              }}
              bodyStyle={{ padding: 0 }}
            >
              <Table<CreatedSession>
                dataSource={sessions}
                rowKey="id"
                pagination={{ pageSize: 5 }}
                locale={{ emptyText: "No sessions assigned yet." }}
                columns={[
                  {
                    title: "Session Title",
                    dataIndex: "title",
                    key: "title",
                    render: (title: string, record) => (
                      <div>
                        <Typography.Text strong style={{ color: "#0f172a", fontSize: 14 }}>
                          {record.sessionNumber ? `Session ${record.sessionNumber}: ${title}` : title}
                        </Typography.Text>
                        {record.notes && (
                          <Typography.Text
                            type="secondary"
                            style={{
                              display: "block",
                              fontSize: 12,
                              color: "#64748b",
                              maxWidth: 300,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {record.notes}
                          </Typography.Text>
                        )}
                      </div>
                    ),
                  },
                  {
                    title: "Training",
                    dataIndex: "training",
                    key: "training",
                    render: (training: string) => (
                      <span style={{ fontWeight: 500, color: "#334155" }}>{training}</span>
                    ),
                  },
                  {
                    title: "Scheduled Date & Time",
                    key: "schedule",
                    render: (_, record) => (
                      <div>
                        <span style={{ fontWeight: 600, color: "#0f172a", display: "block" }}>
                          {record.date}
                        </span>
                        <span style={{ fontSize: 12, color: "#64748b" }}>{record.timeBlock}</span>
                      </div>
                    ),
                  },
                  {
                    title: "Participants",
                    key: "participants",
                    render: (_, record) => (
                      <Tag color="cyan" style={{ borderRadius: 8, fontWeight: 600 }}>
                        {record.expectedParticipants ?? 45} enrolled
                      </Tag>
                    ),
                  },
                  {
                    title: "Meeting Link",
                    dataIndex: "meetingLink",
                    key: "meetingLink",
                    render: (link: string) => (
                      <Space size={6}>
                        <Button
                          type="link"
                          size="small"
                          href={link.startsWith("http") ? link : `https://${link}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ padding: 0, fontWeight: 500, color: "#0e79bf" }}
                        >
                          Join Meeting
                        </Button>
                        <Tooltip title="Copy link">
                          <Button
                            type="text"
                            size="small"
                            icon={<CopyOutlined style={{ fontSize: 12, color: "#94a3b8" }} />}
                            onClick={() => {
                              void navigator.clipboard.writeText(link);
                              message.success("Link copied!");
                            }}
                          />
                        </Tooltip>
                      </Space>
                    ),
                  },
                  {
                    title: "Status",
                    key: "status",
                    render: (_, record) => {
                      if (record.status === "COMPLETED") {
                        return (
                          <Tag color="success" style={{ borderRadius: 12, fontWeight: 600, padding: "2px 10px" }}>
                            Completed
                          </Tag>
                        );
                      }
                      return (
                        <Tag
                          color={record.active ? "green" : "default"}
                          style={{
                            cursor: "pointer",
                            borderRadius: 12,
                            fontWeight: 600,
                            padding: "2px 10px",
                          }}
                          onClick={() => toggleSessionActive(record.id)}
                        >
                          {record.active ? "Active" : "Draft"}
                        </Tag>
                      );
                    },
                  },
                  {
                    title: "Action",
                    key: "action",
                    render: (_, record) => (
                      <Space size={8}>
                        {record.status === "ACTIVE" && (
                          <Tooltip title="Mark session as completed">
                            <Button
                              type="text"
                              size="small"
                              icon={<CheckCircleOutlined style={{ color: "#059669" }} />}
                              onClick={() => markSessionAsCompleted(record.id)}
                            />
                          </Tooltip>
                        )}
                        {record.status === "COMPLETED" && (
                          <Tooltip title="Reactivate session">
                            <Button
                              type="text"
                              size="small"
                              icon={<ReloadOutlined style={{ color: "#0284c7" }} />}
                              onClick={() => reactivateSession(record.id)}
                            />
                          </Tooltip>
                        )}
                        <Popconfirm
                          title="Delete session?"
                          description="Are you sure you want to remove this assigned session?"
                          onConfirm={() => deleteSession(record.id)}
                          okText="Yes"
                          cancelText="No"
                        >
                          <Button
                            type="text"
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                          />
                        </Popconfirm>
                      </Space>
                    ),
                  },
                ]}
              />
            </Card>
          </div>
        </div>
      )}

      {/* =========================================================
          VIEW 2: ACTIVE SESSIONS (MATCHING THE SCREENSHOT UI)
          ========================================================= */}
      {activeTab === "active" && (
        <div className="session-tab-view-active">
          {/* Header & Filter Controls */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: "20px 24px",
              marginBottom: 24,
              boxShadow: "0 2px 8px rgba(15, 23, 42, 0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 16,
                marginBottom: 20,
              }}
            >
              <div>
                <Space align="center" size={8} style={{ marginBottom: 4 }}>
                  <PlayCircleOutlined style={{ color: "#0284c7", fontSize: 20 }} />
                  <Typography.Title
                    level={3}
                    style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#0f172a" }}
                  >
                    Active Sessions
                  </Typography.Title>
                  <Tag color="processing" style={{ borderRadius: 12, fontWeight: 600 }}>
                    {activeSessions.length} Online Sessions
                  </Tag>
                </Space>
                <Typography.Paragraph
                  type="secondary"
                  style={{ margin: 0, fontSize: 14, color: "#64748b", maxWidth: 640 }}
                >
                  View live and upcoming sessions scheduled for your candidate cohorts. Filter by a specific training below or click any session card to inspect syllabus topics, check milestones, and join webinars.
                </Typography.Paragraph>
              </div>

              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => handleTabChange("assign")}
                style={{
                  backgroundColor: "#ea580c",
                  borderColor: "#ea580c",
                  fontWeight: 600,
                  borderRadius: 8,
                  height: 40,
                  boxShadow: "0 2px 6px rgba(234, 88, 12, 0.3)",
                }}
              >
                Assign New Session
              </Button>
            </div>

            {/* Filter Bar: Training Program Selector & Search */}
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24} md={14}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "flex", alignItems: "center", gap: 6 }}>
                    <FilterOutlined style={{ color: "#0284c7" }} />
                    <span>Select Training Program:</span>
                  </span>
                  <Select
                    size="large"
                    value={activeTrainingFilter}
                    onChange={(val) => setActiveTrainingFilter(val)}
                    style={{ width: "100%" }}
                    className="institute-session-select"
                    options={[
                      {
                        value: "ALL",
                        label: `All Training Programs (${activeSessions.length} active sessions)`,
                      },
                      ...availableTrainings.map((title) => {
                        const count = activeSessions.filter((s) => s.training === title).length;
                        return {
                          value: title,
                          label: `${title} (${count} active session${count === 1 ? "" : "s"})`,
                        };
                      }),
                    ]}
                  />
                </div>
              </Col>

              <Col xs={24} md={10}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "flex", alignItems: "center", gap: 6 }}>
                    <SearchOutlined style={{ color: "#64748b" }} />
                    <span>Search Session Topic or Title:</span>
                  </span>
                  <Input
                    size="large"
                    placeholder="Search by topic, title or notes..."
                    value={activeSearchQuery}
                    onChange={(e) => setActiveSearchQuery(e.target.value)}
                    allowClear
                    style={{ borderRadius: 8, height: 46 }}
                  />
                </div>
              </Col>
            </Row>
          </div>

          {/* List of Active Session Cards */}
          {filteredActiveSessions.length === 0 ? (
            <Card
              style={{
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                textAlign: "center",
                padding: "40px 20px",
                background: "#ffffff",
              }}
            >
              <Empty
                description={
                  <div>
                    <Typography.Title level={4} style={{ color: "#334155", marginBottom: 6 }}>
                      No Active Sessions Found
                    </Typography.Title>
                    <Typography.Text type="secondary" style={{ fontSize: 14 }}>
                      {activeTrainingFilter !== "ALL"
                        ? `There are currently no active online sessions assigned for "${activeTrainingFilter}".`
                        : "No active sessions match the current search filters."}
                    </Typography.Text>
                  </div>
                }
              >
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    if (activeTrainingFilter !== "ALL") {
                      scheduleForTraining(activeTrainingFilter);
                    } else {
                      handleTabChange("assign");
                    }
                  }}
                  style={{
                    backgroundColor: "#ea580c",
                    borderColor: "#ea580c",
                    borderRadius: 8,
                    fontWeight: 600,
                    marginTop: 12,
                  }}
                >
                  {activeTrainingFilter !== "ALL"
                    ? `Schedule Active Session for ${activeTrainingFilter}`
                    : "Create an Active Session"}
                </Button>
              </Empty>
            </Card>
          ) : (
            <div>
              {filteredActiveSessions.map((session) => renderSessionCard(session, false))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          VIEW 3: COMPLETED SESSIONS (MATCHING THE SCREENSHOT UI)
          ========================================================= */}
      {activeTab === "completed" && (
        <div className="session-tab-view-completed">
          {/* Header & Metrics */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: "20px 24px",
              marginBottom: 24,
              boxShadow: "0 2px 8px rgba(15, 23, 42, 0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 16,
                marginBottom: 20,
              }}
            >
              <div>
                <Space align="center" size={8} style={{ marginBottom: 4 }}>
                  <CheckCircleOutlined style={{ color: "#059669", fontSize: 20 }} />
                  <Typography.Title
                    level={3}
                    style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#0f172a" }}
                  >
                    Completed Sessions
                  </Typography.Title>
                  <Tag color="success" style={{ borderRadius: 12, fontWeight: 600 }}>
                    {completedSessions.length} Concluded
                  </Tag>
                </Space>
                <Typography.Paragraph
                  type="secondary"
                  style={{ margin: 0, fontSize: 14, color: "#64748b", maxWidth: 640 }}
                >
                  Historical archive of all completed and delivered training sessions, past lectures, candidate workshops, and meeting logs.
                </Typography.Paragraph>
              </div>

              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => handleTabChange("assign")}
                style={{
                  backgroundColor: "#ea580c",
                  borderColor: "#ea580c",
                  fontWeight: 600,
                  borderRadius: 8,
                  height: 40,
                  boxShadow: "0 2px 6px rgba(234, 88, 12, 0.3)",
                }}
              >
                Schedule New Session
              </Button>
            </div>

            {/* Metric Pills */}
            <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
              <Col xs={24} sm={8}>
                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: 10,
                    padding: "12px 16px",
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#166534", textTransform: "uppercase" }}>
                    Total Completed Sessions
                  </span>
                  <div style={{ fontSize: 24, fontWeight: 700, color: "#15803d", marginTop: 2 }}>
                    {completedSessions.length}
                  </div>
                </div>
              </Col>
              <Col xs={24} sm={8}>
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: "12px 16px",
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#475569", textTransform: "uppercase" }}>
                    Training Courses Delivered
                  </span>
                  <div style={{ fontSize: 24, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
                    {new Set(completedSessions.map((s) => s.training)).size}
                  </div>
                </div>
              </Col>
              <Col xs={24} sm={8}>
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    borderRadius: 10,
                    padding: "12px 16px",
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#1e40af", textTransform: "uppercase" }}>
                    Delivered Online Hours (Est.)
                  </span>
                  <div style={{ fontSize: 24, fontWeight: 700, color: "#2563eb", marginTop: 2 }}>
                    {completedSessions.length * 1.5} hrs
                  </div>
                </div>
              </Col>
            </Row>

            {/* Filter Bar: Training Program & Search */}
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24} md={14}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "flex", alignItems: "center", gap: 6 }}>
                    <FilterOutlined style={{ color: "#059669" }} />
                    <span>Filter Completed by Training:</span>
                  </span>
                  <Select
                    size="large"
                    value={completedTrainingFilter}
                    onChange={(val) => setCompletedTrainingFilter(val)}
                    style={{ width: "100%" }}
                    className="institute-session-select"
                    options={[
                      {
                        value: "ALL",
                        label: `All Trainings (${completedSessions.length} completed)`,
                      },
                      ...availableTrainings.map((title) => {
                        const count = completedSessions.filter((s) => s.training === title).length;
                        return {
                          value: title,
                          label: `${title} (${count} completed)`,
                        };
                      }),
                    ]}
                  />
                </div>
              </Col>

              <Col xs={24} md={10}>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "flex", alignItems: "center", gap: 6 }}>
                    <SearchOutlined style={{ color: "#64748b" }} />
                    <span>Search Completed Archive:</span>
                  </span>
                  <Input
                    size="large"
                    placeholder="Search by topic, keywords or notes..."
                    value={completedSearchQuery}
                    onChange={(e) => setCompletedSearchQuery(e.target.value)}
                    allowClear
                    style={{ borderRadius: 8, height: 46 }}
                  />
                </div>
              </Col>
            </Row>
          </div>

          {/* List of Completed Session Cards */}
          {filteredCompletedSessions.length === 0 ? (
            <Card
              style={{
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                textAlign: "center",
                padding: "40px 20px",
                background: "#ffffff",
              }}
            >
              <Empty
                description={
                  <div>
                    <Typography.Title level={4} style={{ color: "#334155", marginBottom: 6 }}>
                      No Completed Sessions Found
                    </Typography.Title>
                    <Typography.Text type="secondary" style={{ fontSize: 14 }}>
                      No completed session records match the current filters.
                    </Typography.Text>
                  </div>
                }
              />
            </Card>
          ) : (
            <div>
              {filteredCompletedSessions.map((session) => renderSessionCard(session, true))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          Attach Material Modal
          ========================================================= */}
      <Modal
        title={`Attach Material to ${currentSessionForAttach?.title || "Session"}`}
        open={attachModalVisible}
        onCancel={() => setAttachModalVisible(false)}
        onOk={() => attachForm.submit()}
        okText="Attach Material"
        okButtonProps={{
          style: { backgroundColor: "#f97316", borderColor: "#f97316", fontWeight: 600 },
        }}
      >
        <Form form={attachForm} layout="vertical" onFinish={handleSaveMaterial}>
          <Form.Item
            name="name"
            label="Material Title / Document Name"
            rules={[{ required: true, message: "Please provide a material title" }]}
          >
            <Input placeholder="e.g. Session 83 Workbook & Practice Exercises.pdf" />
          </Form.Item>

          <Form.Item
            name="url"
            label="Document / Slides Link URL"
            rules={[
              { required: true, message: "Please provide the file or drive URL" },
              { type: "url", message: "Please enter a valid URL" },
            ]}
          >
            <Input placeholder="https://docs.google.com/presentation/d/..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
