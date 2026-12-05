import {
  Alert,
  Button,
  Card,
  Input,
  Modal,
  Progress,
  Radio,
  Space,
  Tag,
  Typography,
  message,
} from "antd";
import {
  FullscreenOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  assessmentService,
  type AssessmentResult,
  type CandidateAttempt,
  type CandidateAttemptQuestion,
} from "../../services/assessmentService";
import { formatCountdown } from "./assessmentUtils";

type Answer = { selectedOptionId: string | null; responseText: string | null };
type SaveStatus = "saved" | "unsaved" | "saving" | "error";

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { status?: number; data?: { message?: string; detail?: string } } }).response;
    if (response?.status === 401 || response?.status === 403) return "You are not authorized to access this attempt.";
    if (response?.status === 404) return "This attempt could not be found.";
    if (response?.status === 409) return response.data?.message ?? "This attempt is no longer active.";
    return response?.data?.message ?? response?.data?.detail ?? fallback;
  }
  return fallback;
}

function isNotFound(error: unknown) {
  return typeof error === "object" && error !== null && "response" in error &&
    (error as { response?: { status?: number } }).response?.status === 404;
}

export function RepresentativeAssessmentAttemptPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const publicCourse = location.pathname.startsWith("/public/assessment-attempts/");
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const returnPath = returnTo?.startsWith(publicCourse ? "/public/trainings/" : "/representative/trainings/")
    ? returnTo
    : null;
  const fallbackPath = publicCourse ? "/public/trainings" : "/representative/assessments";
  const [attempt, setAttempt] = useState<CandidateAttempt | null>(null);
  const [releasedResult, setReleasedResult] = useState<AssessmentResult | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const answersRef = useRef<Record<string, Answer>>({});
  const dirtyQuestions = useRef(new Set<string>());
  const saveChains = useRef(new Map<string, Promise<void>>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const expirySyncing = useRef(false);
  const syncAt = useRef(Date.now());
  const secondsAtSync = useRef(0);
  const [now, setNow] = useState(Date.now());
  const [saveStatuses, setSaveStatuses] = useState<Record<string, SaveStatus>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Security & Lockdown State
  const [isFullscreen, setIsFullscreen] = useState(() => {
    if (typeof document === "undefined") return false;
    return Boolean(
      document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement ||
      (document as unknown as { mozFullScreenElement?: Element }).mozFullScreenElement ||
      (document as unknown as { msFullscreenElement?: Element }).msFullscreenElement
    );
  });
  const MAX_FULLSCREEN_EXITS = 3;
  const [fullscreenExitCount, setFullscreenExitCount] = useState(0);
  const fullscreenExitCountRef = useRef(0);
  const [focusLossCount, setFocusLossCount] = useState(0);

  const remaining = Math.max(0, secondsAtSync.current - Math.floor((now - syncAt.current) / 1000));
  const isActive = Boolean(attempt && attempt.status === "IN_PROGRESS" && remaining > 0);
  const isActiveRef = useRef(false);
  isActiveRef.current = isActive;
  const submitAttemptRef = useRef<(disqualified?: boolean) => Promise<void>>(async () => {});

  const syncTimer = useCallback((updated: CandidateAttempt) => {
    syncAt.current = Date.now();
    secondsAtSync.current = updated.remainingSeconds;
    setAttempt((current) => current ? {
      ...current,
      status: updated.status,
      deadlineAt: updated.deadlineAt,
      remainingSeconds: updated.remainingSeconds,
      submittedAt: updated.submittedAt,
      expiredAt: updated.expiredAt,
    } : updated);
  }, []);

  const loadAttempt = useCallback(async () => {
    if (!attemptId) return;
    try {
      const response = publicCourse
        ? await assessmentService.resumePublicAttempt(attemptId)
        : await assessmentService.resumeAttempt(attemptId);
      const current = response.data;
      setAttempt(current);
      setReleasedResult(null);
      if (publicCourse && current.status !== "IN_PROGRESS") {
        try {
          setReleasedResult((await assessmentService.getPublicReleasedResult(attemptId)).data);
        } catch (resultError) {
          if (!isNotFound(resultError)) throw resultError;
        }
      }
      const initial = Object.fromEntries(current.questions.map((question) => [
        question.id,
        { selectedOptionId: question.selectedOptionId, responseText: question.responseText },
      ]));
      answersRef.current = initial;
      setAnswers(initial);
      syncAt.current = Date.now();
      secondsAtSync.current = current.remainingSeconds;
      setError(null);
    } catch (loadError) {
      setError(getErrorMessage(loadError, "Unable to load the assessment attempt."));
    } finally {
      setLoading(false);
    }
  }, [attemptId, publicCourse]);

  useEffect(() => { void loadAttempt(); }, [loadAttempt]);

  const persistAnswer = useCallback((questionId: string) => {
    if (!attemptId) return Promise.resolve();
    dirtyQuestions.current.delete(questionId);
    const previous = saveChains.current.get(questionId) ?? Promise.resolve();
    const currentSave = previous.catch(() => undefined).then(async () => {
      const answer = answersRef.current[questionId];
      if (!answer) return;
      setSaveStatuses((current) => ({ ...current, [questionId]: "saving" }));
      try {
        const result = publicCourse
          ? await assessmentService.savePublicAnswer(attemptId, questionId, answer)
          : await assessmentService.saveAnswer(attemptId, questionId, answer);
        syncTimer(result.data);
        setSaveStatuses((current) => ({ ...current, [questionId]: "saved" }));
      } catch (saveError) {
        dirtyQuestions.current.add(questionId);
        setSaveStatuses((current) => ({ ...current, [questionId]: "error" }));
        setError(getErrorMessage(saveError, "Some answers could not be autosaved. Try again before submitting."));
        throw saveError;
      }
    }).finally(() => {
      if (saveChains.current.get(questionId) === currentSave) saveChains.current.delete(questionId);
    });
    saveChains.current.set(questionId, currentSave);
    return currentSave;
  }, [attemptId, publicCourse, syncTimer]);

  function queueSave(questionId: string, answer: Answer) {
    answersRef.current = { ...answersRef.current, [questionId]: answer };
    setAnswers(answersRef.current);
    dirtyQuestions.current.add(questionId);
    setSaveStatuses((current) => ({ ...current, [questionId]: "unsaved" }));
    const existing = timers.current.get(questionId);
    if (existing) clearTimeout(existing);
    timers.current.set(questionId, setTimeout(() => {
      timers.current.delete(questionId);
      void persistAnswer(questionId).catch(() => undefined);
    }, 650));
  }

  const flushPendingSaves = useCallback(async () => {
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
    const questionIds = [...dirtyQuestions.current];
    const results = await Promise.allSettled([
      ...questionIds.map((id) => persistAnswer(id)),
      ...saveChains.current.values(),
    ]);
    const failed = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
    if (failed) throw failed.reason;
  }, [persistAnswer]);

  // Full Screen Handlers
  const enterFullscreen = useCallback(async () => {
    try {
      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
        mozRequestFullScreen?: () => Promise<void>;
        msRequestFullscreen?: () => Promise<void>;
      };
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      } else if (docEl.mozRequestFullScreen) {
        await docEl.mozRequestFullScreen();
      } else if (docEl.msRequestFullscreen) {
        await docEl.msRequestFullscreen();
      }
      setIsFullscreen(true);
    } catch (err) {
      console.warn("Fullscreen request error:", err);
      message.error("Unable to enter Full Screen automatically. Please ensure Full Screen is allowed in your browser.");
    }
  }, []);

  const exitFullscreenSafely = useCallback(() => {
    if (typeof document === "undefined") return;
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void>;
      mozCancelFullScreen?: () => Promise<void>;
      msExitFullscreen?: () => Promise<void>;
    };
    const currentFs = doc.fullscreenElement ||
      (doc as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement ||
      (doc as unknown as { mozFullScreenElement?: Element }).mozFullScreenElement ||
      (doc as unknown as { msFullscreenElement?: Element }).msFullscreenElement;
    if (currentFs) {
      if (doc.exitFullscreen) {
        doc.exitFullscreen().catch(() => {});
      } else if (doc.webkitExitFullscreen) {
        doc.webkitExitFullscreen().catch(() => {});
      } else if (doc.mozCancelFullScreen) {
        doc.mozCancelFullScreen().catch(() => {});
      } else if (doc.msExitFullscreen) {
        doc.msExitFullscreen().catch(() => {});
      }
    }
  }, []);

  // Listen to Fullscreen Change events
  useEffect(() => {
    const checkIsFullscreen = () => {
      return Boolean(
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement ||
        (document as unknown as { mozFullScreenElement?: Element }).mozFullScreenElement ||
        (document as unknown as { msFullscreenElement?: Element }).msFullscreenElement
      );
    };

    const handleFullscreenChange = () => {
      const isNowFs = checkIsFullscreen();
      setIsFullscreen(isNowFs);
      if (!isNowFs && isActiveRef.current) {
        const nextCount = fullscreenExitCountRef.current + 1;
        fullscreenExitCountRef.current = nextCount;
        setFullscreenExitCount(nextCount);
        if (nextCount > MAX_FULLSCREEN_EXITS) {
          message.error({
            content: "Full screen exited more than 3 times. Auto-submitting your assessment as disqualified.",
            key: "fs-warning",
            duration: 5,
          });
          void submitAttemptRef.current(true);
        } else {
          message.warning({
            content: `Warning: Full Screen mode was exited (${nextCount}/${MAX_FULLSCREEN_EXITS})! Exiting more than ${MAX_FULLSCREEN_EXITS} times will auto-submit your exam as disqualified.`,
            key: "fs-warning",
            duration: 4,
          });
        }
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
    };
  }, []);

  // Exit fullscreen on component unmount
  useEffect(() => {
    return () => {
      exitFullscreenSafely();
    };
  }, [exitFullscreenSafely]);

  // Exit fullscreen if attempt becomes non-active (expired or submitted)
  useEffect(() => {
    if (!isActive && isFullscreen) {
      exitFullscreenSafely();
    }
  }, [isActive, isFullscreen, exitFullscreenSafely]);

  // Clipboard, Context Menu, Keyboard Shortcuts, and Tab-Focus Lockdown
  useEffect(() => {
    if (!isActive) return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      message.warning({
        content: "Right-click context menu is locked during the examination.",
        key: "ctx-menu-warn",
        duration: 3,
      });
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      message.warning({
        content: "Copying exam content is disabled.",
        key: "copy-warn",
        duration: 3,
      });
    };

    const handleCut = (e: ClipboardEvent) => {
      e.preventDefault();
      message.warning({
        content: "Cut operation is disabled during the examination.",
        key: "cut-warn",
        duration: 3,
      });
    };

    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      message.warning({
        content: "Pasting external content is disabled during the examination.",
        key: "paste-warn",
        duration: 3,
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      // Block F12 (DevTools)
      if (e.key === "F12") {
        e.preventDefault();
        e.stopPropagation();
        message.warning({ content: "Developer tools are disabled during the examination.", key: "kb-warn" });
        return;
      }

      // Block Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C (DevTools / Inspect)
      if (isCtrlOrCmd && e.shiftKey && (key === "i" || key === "j" || key === "c")) {
        e.preventDefault();
        e.stopPropagation();
        message.warning({ content: "Inspection tools are disabled during the examination.", key: "kb-warn" });
        return;
      }

      // Block Ctrl+U (view source), Ctrl+P (print), Ctrl+S (save page)
      if (isCtrlOrCmd && (key === "u" || key === "p" || key === "s")) {
        e.preventDefault();
        e.stopPropagation();
        message.warning({ content: "Browser shortcuts are disabled during the examination.", key: "kb-warn" });
        return;
      }

      // Block Ctrl+C (copy), Ctrl+X (cut), Ctrl+V (paste)
      if (isCtrlOrCmd && (key === "c" || key === "x" || key === "v")) {
        e.preventDefault();
        e.stopPropagation();
        message.warning({ content: "Clipboard shortcuts are disabled during the examination.", key: "kb-warn" });
        return;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && isActiveRef.current) {
        setFocusLossCount((prev) => prev + 1);
        message.warning({
          content: "Warning: Leaving the exam tab is recorded.",
          key: "focus-loss-warn",
          duration: 4,
        });
      }
    };

    const handleWindowBlur = () => {
      if (isActiveRef.current) {
        setFocusLossCount((prev) => prev + 1);
      }
    };

    window.addEventListener("contextmenu", handleContextMenu, { capture: true });
    window.addEventListener("copy", handleCopy, { capture: true });
    window.addEventListener("cut", handleCut, { capture: true });
    window.addEventListener("paste", handlePaste, { capture: true });
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("contextmenu", handleContextMenu, { capture: true });
      window.removeEventListener("copy", handleCopy, { capture: true });
      window.removeEventListener("cut", handleCut, { capture: true });
      window.removeEventListener("paste", handlePaste, { capture: true });
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [isActive]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (attempt?.status !== "IN_PROGRESS") return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [attempt?.status]);

  useEffect(() => () => {
    for (const timer of timers.current.values()) clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!attempt || attempt.status !== "IN_PROGRESS") return;
    if (remaining === 0 && !expirySyncing.current) {
      expirySyncing.current = true;
      void loadAttempt().finally(() => { expirySyncing.current = false; });
    }
  }, [attempt?.status, remaining, loadAttempt]);

  async function submitAttempt(disqualified = false) {
    if (!attemptId || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await flushPendingSaves();
      const body = disqualified ? { disqualified: true } : undefined;
      const result = publicCourse
        ? await assessmentService.submitPublicAttempt(attemptId, body)
        : await assessmentService.submitAttempt(attemptId, body);
      exitFullscreenSafely();
      syncTimer(result.data);
      setAttempt(result.data);
      setReleasedResult(null);
      setSubmitModalOpen(false);
      if (result.data.status === "DISQUALIFIED") {
        message.error("Assessment auto-submitted as disqualified due to exceeding the full screen exit limit.");
      } else {
        message.success(result.data.status === "EXPIRED" ? "The deadline passed. Your attempt is closed." : "Assessment submitted.");
      }
    } catch (submitError) {
      setError(getErrorMessage(submitError, "Unable to submit. Your saved answers remain available; please retry."));
      try {
        const latest = publicCourse
          ? await assessmentService.resumePublicAttempt(attemptId)
          : await assessmentService.resumeAttempt(attemptId);
        syncTimer(latest.data);
        if (latest.data.status !== "IN_PROGRESS") {
          exitFullscreenSafely();
          setAttempt(latest.data);
        }
      } catch {
        setError(getErrorMessage(submitError, "Unable to confirm attempt status. Refresh to safely resume."));
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }
  submitAttemptRef.current = submitAttempt;

  if (loading) return <Card loading />;
  if (!attempt) return <Alert type="error" showIcon message={error ?? "Attempt unavailable."} action={<Button onClick={() => navigate(returnPath ?? fallbackPath)}>{returnPath ? "Back to course materials" : publicCourse ? "Back to public trainings" : "Back to assessments"}</Button>} />;

  const current = [...attempt.questions].sort((a, b) => a.displayOrder - b.displayOrder)[currentIndex];
  const answeredCount = attempt.questions.filter((question) => {
    const answer = answers[question.id];
    return question.questionType === "MULTIPLE_CHOICE"
      ? Boolean(answer?.selectedOptionId)
      : Boolean(answer?.responseText?.trim());
  }).length;

  if (attempt.status !== "IN_PROGRESS") {
    return (
      <Card title={attempt.assessmentTitle}>
        <Alert
          showIcon
          type={attempt.status === "DISQUALIFIED" ? "error" : attempt.status === "EXPIRED" ? "warning" : "success"}
          message={
            attempt.status === "DISQUALIFIED"
              ? "Attempt disqualified"
              : attempt.status === "EXPIRED"
                ? "Time expired"
                : "Attempt submitted"
          }
          description={
            attempt.status === "DISQUALIFIED"
              ? "Your assessment was automatically submitted and marked as disqualified because full screen mode was exited more than 3 times."
              : attempt.status === "EXPIRED"
                ? "The server closed this attempt at the deadline. Unanswered questions were left blank."
                : "Your answers have been submitted and are immutable. The result will appear here after it is released."
          }
        />
        {releasedResult && (
          <Alert
            style={{ marginTop: 16 }}
            showIcon
            type={releasedResult.passed ? "success" : "warning"}
            message={`${releasedResult.passed ? "Passed" : "Not passed"} · ${releasedResult.percentage}%`}
            description={`Score: ${releasedResult.awardedMarks}/${releasedResult.maximumMarks}`}
          />
        )}
        {error && <Alert style={{ marginTop: 16 }} type="error" showIcon message={error} />}
        {publicCourse && !releasedResult && (
          <Button
            style={{ marginTop: 16 }}
            onClick={() => void loadAttempt()}
          >
            Check for released result
          </Button>
        )}
        <Button style={{ marginTop: 16 }} onClick={() => navigate(returnPath ?? fallbackPath)}>
          {returnPath ? "Back to course materials" : publicCourse ? "Back to public trainings" : "View attempt history"}
        </Button>
      </Card>
    );
  }

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      {error && <Alert type="error" showIcon message={error} closable onClose={() => setError(null)} />}
      <Card
        title={
          <Space wrap>
            <span>{attempt.assessmentTitle}</span>
            <Tag color={remaining < 300 ? "red" : "blue"}>{formatCountdown(remaining)}</Tag>
          </Space>
        }
        extra={
          <Space wrap>
            <Tag color="cyan" icon={<LockOutlined />}>
              Secure Exam Mode
            </Tag>
            <Tag
              color={isFullscreen ? "green" : "red"}
              icon={isFullscreen ? <FullscreenOutlined /> : <WarningOutlined />}
            >
              {isFullscreen ? "Full Screen Active" : "Full Screen Required"}
            </Tag>
            {fullscreenExitCount > 0 && (
              <Tag color="volcano" icon={<WarningOutlined />}>
                Exits: {fullscreenExitCount}
              </Tag>
            )}
            {focusLossCount > 0 && (
              <Tag color="orange" icon={<WarningOutlined />}>
                Focus Lost: {focusLossCount}
              </Tag>
            )}
            <Typography.Text strong>
              {answeredCount}/{attempt.questions.length} answered
            </Typography.Text>
          </Space>
        }
      >
        <Typography.Paragraph type="secondary">
          Attempt {attempt.assessmentVersion} · Started {new Date(attempt.startedAt).toLocaleString()} · Deadline {new Date(attempt.deadlineAt).toLocaleString()}
        </Typography.Paragraph>
        <Progress percent={attempt.questions.length ? Math.round(answeredCount * 100 / attempt.questions.length) : 0} showInfo={false} />
        {!isActive && <Alert style={{ marginTop: 16 }} type="warning" showIcon message="Time has expired. Refreshing the server attempt status…" />}
      </Card>

      <div className="assessment-exam-layout exam-secure-mode">
        <Card title="Questions" className="assessment-question-nav">
          <Space wrap>
            {[...attempt.questions].sort((a, b) => a.displayOrder - b.displayOrder).map((question, index) => {
              const answer = answers[question.id];
              const answered = question.questionType === "MULTIPLE_CHOICE"
                ? Boolean(answer?.selectedOptionId)
                : Boolean(answer?.responseText?.trim());
              return (
                <Button
                  key={question.id}
                  type={index === currentIndex ? "primary" : "default"}
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`Question ${index + 1}${answered ? ", answered" : ", unanswered"}`}
                >
                  {index + 1}{answered ? " ✓" : ""}
                </Button>
              );
            })}
          </Space>
        </Card>
        {current ? (
          <Card
            title={`Question ${currentIndex + 1} of ${attempt.questions.length}`}
            extra={<Tag>{current.points} marks</Tag>}
          >
            <Typography.Paragraph style={{ whiteSpace: "pre-wrap" }}>{current.prompt}</Typography.Paragraph>
            {current.questionType === "MULTIPLE_CHOICE" ? (
              <Radio.Group
                value={answers[current.id]?.selectedOptionId ?? undefined}
                disabled={!isActive}
                onChange={(event) => queueSave(current.id, {
                  selectedOptionId: event.target.value,
                  responseText: null,
                })}
              >
                <Space direction="vertical">
                  {current.options.map((option) => <Radio key={option.id} value={option.id}>{option.text}</Radio>)}
                </Space>
              </Radio.Group>
            ) : (
              <Input.TextArea
                rows={8}
                maxLength={4000}
                showCount
                disabled={!isActive}
                value={answers[current.id]?.responseText ?? ""}
                onChange={(event) => queueSave(current.id, {
                  selectedOptionId: null,
                  responseText: event.target.value,
                })}
                placeholder="Enter your response"
              />
            )}
            <Typography.Text type="secondary" style={{ display: "block", marginTop: 16 }} aria-live="polite">
              {saveStatuses[current.id] === "saving" ? "Saving…" : saveStatuses[current.id] === "unsaved" ? "Unsaved changes" : saveStatuses[current.id] === "error" ? "Save failed — retry by changing the answer" : saveStatuses[current.id] === "saved" ? "All changes saved" : ""}
            </Typography.Text>
            <Space style={{ marginTop: 20 }}>
              <Button disabled={currentIndex === 0} onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}>Previous</Button>
              <Button disabled={currentIndex >= attempt.questions.length - 1} onClick={() => setCurrentIndex((index) => Math.min(attempt.questions.length - 1, index + 1))}>Next</Button>
            </Space>
          </Card>
        ) : <Card>No questions were included in this attempt.</Card>}
      </div>
      <Card>
        <Space wrap>
          <Typography.Text type="secondary">{answeredCount} of {attempt.questions.length} questions answered.</Typography.Text>
          <Button
            type="primary"
            danger
            disabled={!isActive}
            loading={submitting}
            onClick={() => {
              setError(null);
              setSubmitModalOpen(true);
            }}
          >
            Review and submit
          </Button>
        </Space>
      </Card>

      {/* Full Screen Mode Enforcement Gate */}
      <Modal
        open={isActive && !isFullscreen}
        closable={false}
        maskClosable={false}
        keyboard={false}
        centered
        footer={null}
        width={560}
        title={
          <Space>
            <SafetyCertificateOutlined style={{ color: "#0e79bf", fontSize: 22 }} />
            <Typography.Title level={4} style={{ margin: 0 }}>
              {fullscreenExitCount > 0 ? "Full Screen Mode Exited" : "Secure Exam Mode Required"}
            </Typography.Title>
          </Space>
        }
      >
        <div style={{ paddingTop: 12 }}>
          {fullscreenExitCount > 0 ? (
            <Alert
              type="error"
              showIcon
              icon={<WarningOutlined />}
              message={`Full Screen Exited (${fullscreenExitCount}/${MAX_FULLSCREEN_EXITS} warnings)`}
              description="Leaving full screen or switching applications during an active exam is recorded for proctoring review. Exiting full screen more than 3 times will automatically submit your assessment as disqualified."
              style={{ marginBottom: 20 }}
            />
          ) : (
            <Alert
              type="info"
              showIcon
              message="Full Screen Enforcement Active"
              description="This assessment is conducted in a secure test environment. To protect academic integrity, Full Screen mode is mandatory, and clipboard operations and right-click menus are locked."
              style={{ marginBottom: 20 }}
            />
          )}

          <Typography.Paragraph type="secondary">
            Security measures enforced during this examination:
          </Typography.Paragraph>
          <ul style={{ color: "#555", paddingLeft: 20, marginBottom: 24, lineHeight: "1.8" }}>
            <li><strong>Full Screen:</strong> You must remain in full screen until submission.</li>
            <li><strong>Clipboard Lock:</strong> Copy, cut, and paste operations are disabled.</li>
            <li><strong>Context Menu Lock:</strong> Right-click and developer tools shortcuts are locked.</li>
            <li><strong>Focus Telemetry:</strong> Leaving the tab or minimizing the window is recorded.</li>
          </ul>

          <div style={{ textAlign: "center", marginTop: 24 }}>
            <Button
              type="primary"
              size="large"
              icon={<FullscreenOutlined />}
              onClick={enterFullscreen}
              style={{ minWidth: 240, height: 46, fontSize: 16 }}
            >
              {fullscreenExitCount > 0 ? "Return to Full Screen" : "Enter Full Screen & Start Exam"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Review and Submit Confirmation Modal */}
      <Modal
        title="Review and submit?"
        open={submitModalOpen}
        okText="Submit attempt"
        okButtonProps={{ danger: true }}
        confirmLoading={submitting}
        cancelButtonProps={{ disabled: submitting }}
        closable={!submitting}
        maskClosable={!submitting}
        onCancel={() => setSubmitModalOpen(false)}
        onOk={() => void submitAttempt()}
      >
        {error && <Alert style={{ marginBottom: 16 }} type="error" showIcon message={error} />}
        {attempt.questions.length - answeredCount} question(s) are unanswered. Submitted answers cannot be changed.
      </Modal>
    </Space>
  );
}
