import React, { useState } from "react";
import { EditOutlined, CheckCircleFilled, LockOutlined } from "@ant-design/icons";
import { Input, Modal, Tag, message } from "antd";
import type { PracticeQuestion } from "../services/portalService";

interface PracticeQuestionsViewProps {
  questions: PracticeQuestion[];
  editable?: boolean;
  onUpdateQuestion?: (updated: PracticeQuestion) => void;
  userAnswers?: Record<string, string>; // for representative mode: questionId -> selectedOption ("A", "B", "C", "D")
  onSelectAnswer?: (questionId: string, option: string) => void;
  isSubmitted?: boolean; // When false for representative, options are neutrally selected without revealing correctness
}

export function PracticeQuestionsView({
  questions,
  editable = false,
  onUpdateQuestion,
  userAnswers = {},
  onSelectAnswer,
  isSubmitted = false,
}: PracticeQuestionsViewProps) {
  // Tab state per question: "hint" | "explanation"
  const [activeTabs, setActiveTabs] = useState<Record<string, "hint" | "explanation">>({});
  
  // Edit modal state
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingField, setEditingField] = useState<{
    questionId: string;
    field: "questionText" | "optionA" | "optionB" | "optionC" | "optionD" | "hint" | "explanation";
    label: string;
    currentValue: string;
  } | null>(null);
  const [editDraftValue, setEditDraftValue] = useState("");

  const handleTabClick = (qId: string, tab: "hint" | "explanation") => {
    setActiveTabs((prev) => ({ ...prev, [qId]: tab }));
  };

  const openEditor = (
    q: PracticeQuestion,
    field: "questionText" | "optionA" | "optionB" | "optionC" | "optionD" | "hint" | "explanation",
    label: string
  ) => {
    if (!editable) return;
    const currentVal = (q[field] as string) || "";
    setEditingField({
      questionId: q.id,
      field,
      label,
      currentValue: currentVal,
    });
    setEditDraftValue(currentVal);
    setEditModalVisible(true);
  };

  const handleSaveEdit = () => {
    if (!editingField || !onUpdateQuestion) return;
    const targetQ = questions.find((q) => q.id === editingField.questionId);
    if (!targetQ) return;

    const updated = {
      ...targetQ,
      [editingField.field]: editDraftValue.trim(),
    };
    onUpdateQuestion(updated);
    setEditModalVisible(false);
    message.success(`${editingField.label} updated.`);
  };

  const handleOptionRadioClick = (q: PracticeQuestion, optionKey: "A" | "B" | "C" | "D") => {
    if (editable) {
      // In institute edit mode, clicking the option designates it as the correct answer
      if (onUpdateQuestion) {
        onUpdateQuestion({
          ...q,
          correctOption: optionKey,
        });
        message.info(`Option ${optionKey} set as correct answer.`);
      }
    } else if (onSelectAnswer && !isSubmitted) {
      // In representative practice mode (before submit), clicking marks their selected answer
      onSelectAnswer(q.id, optionKey);
    }
  };

  if (!questions || questions.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "30px 10px", color: "#64748b" }}>
        No practice questions available.
      </div>
    );
  }

  return (
    <div className="practice-questions-container" style={{ width: "100%" }}>
      {questions.map((q, qIndex) => {
        const activeTab = activeTabs[q.id] || "hint";
        const correctOpt = (q.correctOption || "A").trim().toUpperCase();
        const selectedByRep = userAnswers[q.id];

        const optionsList: { key: "A" | "B" | "C" | "D"; label: string; text: string; fieldName: "optionA" | "optionB" | "optionC" | "optionD" }[] = [
          { key: "A", label: "A.", text: q.optionA, fieldName: "optionA" },
          { key: "B", label: "B.", text: q.optionB, fieldName: "optionB" },
          { key: "C", label: "C.", text: q.optionC, fieldName: "optionC" },
          { key: "D", label: "D.", text: q.optionD, fieldName: "optionD" },
        ];

        return (
          <div
            key={q.id || qIndex}
            style={{
              paddingBottom: 28,
              marginBottom: 28,
              borderBottom: qIndex < questions.length - 1 ? "1.5px solid #cbd5e1" : "none",
            }}
          >
            {/* Question Line */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div style={{ fontSize: 16, lineHeight: 1.5, color: "#0f172a" }}>
                <span style={{ fontWeight: 800, marginRight: 8, fontSize: 16 }}>
                  Question:
                </span>
                <span style={{ fontWeight: 500 }}>
                  {q.questionText}
                </span>
              </div>
              {editable && (
                <button
                  type="button"
                  onClick={() => openEditor(q, "questionText", "Question Text")}
                  title="Edit question text"
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#64748b",
                    cursor: "pointer",
                    padding: 4,
                    display: "flex",
                    alignItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <EditOutlined style={{ fontSize: 15 }} />
                </button>
              )}
            </div>

            {/* Options List */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
              {optionsList.map((opt) => {
                const isCorrect = opt.key === correctOpt;
                const isSelected = editable ? isCorrect : selectedByRep === opt.key;

                let backgroundColor = "#eff6ff"; // soft light blue default
                let borderColor = "#dbeafe";
                let textColor = "#1e293b";
                let dotColor = "#cbd5e1";
                let badgeText: string | null = null;
                let badgeColor: "green" | "red" = "green";

                if (editable) {
                  // Institute mode: shows the designated correct answer
                  if (isCorrect) {
                    backgroundColor = "#bbf7d0"; // soft mint green from screenshot
                    borderColor = "#86efac";
                    textColor = "#0f172a";
                    dotColor = "#16a34a";
                  }
                } else if (!isSubmitted) {
                  // Representative mode BEFORE submitting:
                  // Only shows their choice as selected (neutral blue/indigo).
                  // DOES NOT reveal if they got it correct or not!
                  if (isSelected) {
                    backgroundColor = "#dbeafe"; // gentle blue selection
                    borderColor = "#3b82f6";
                    textColor = "#1e3a8a";
                    dotColor = "#2563eb";
                  }
                } else {
                  // Representative mode AFTER submitting:
                  // Reveals correct & incorrect results!
                  if (isSelected && isCorrect) {
                    backgroundColor = "#bbf7d0";
                    borderColor = "#86efac";
                    textColor = "#0f172a";
                    dotColor = "#16a34a";
                    badgeText = "✓ Correct";
                    badgeColor = "green";
                  } else if (isSelected && !isCorrect) {
                    backgroundColor = "#fee2e2";
                    borderColor = "#fca5a5";
                    textColor = "#7f1d1d";
                    dotColor = "#dc2626";
                    badgeText = "✕ Your Choice";
                    badgeColor = "red";
                  } else if (!isSelected && isCorrect) {
                    backgroundColor = "#f0fdf4";
                    borderColor = "#86efac";
                    textColor = "#15803d";
                    dotColor = "#16a34a";
                    badgeText = "Correct Answer";
                    badgeColor = "green";
                  }
                }

                return (
                  <div
                    key={opt.key}
                    onClick={() => handleOptionRadioClick(q, opt.key)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 16px",
                      borderRadius: 10,
                      backgroundColor,
                      border: `1.5px solid ${borderColor}`,
                      cursor: editable || !isSubmitted ? "pointer" : "default",
                      transition: "all 0.15s ease",
                      gap: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
                      {/* Radio Circle Indicator matching screenshot */}
                      <span
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: "50%",
                          border: `2px solid ${
                            editable
                              ? isCorrect ? "#16a34a" : "#94a3b8"
                              : !isSubmitted
                              ? isSelected ? "#2563eb" : "#94a3b8"
                              : isCorrect
                              ? "#16a34a"
                              : isSelected
                              ? "#dc2626"
                              : "#94a3b8"
                          }`,
                          backgroundColor: "#ffffff",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {(editable
                          ? isCorrect
                          : !isSubmitted
                          ? isSelected
                          : isSelected || isCorrect) && (
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              backgroundColor:
                                editable || (isSubmitted && isCorrect)
                                  ? "#16a34a"
                                  : isSubmitted && isSelected && !isCorrect
                                  ? "#dc2626"
                                  : "#2563eb",
                            }}
                          />
                        )}
                      </span>

                      <span style={{ fontWeight: 800, fontSize: 14, color: textColor, flexShrink: 0 }}>
                        {opt.label}
                      </span>

                      <span
                        style={{
                          fontSize: 14,
                          fontWeight: 500,
                          color: textColor,
                          lineHeight: 1.4,
                          wordBreak: "break-word",
                        }}
                      >
                        {opt.text}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {badgeText && isSubmitted && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 12,
                            backgroundColor: badgeColor === "green" ? "#dcfce7" : "#fee2e2",
                            color: badgeColor === "green" ? "#15803d" : "#b91c1c",
                            border: `1px solid ${badgeColor === "green" ? "#86efac" : "#fca5a5"}`,
                            flexShrink: 0,
                          }}
                        >
                          {badgeText}
                        </span>
                      )}

                      {editable && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditor(q, opt.fieldName, `Option ${opt.key}`);
                          }}
                          title={`Edit Option ${opt.key}`}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#64748b",
                            cursor: "pointer",
                            padding: 4,
                            display: "flex",
                            alignItems: "center",
                            flexShrink: 0,
                          }}
                        >
                          <EditOutlined style={{ fontSize: 14 }} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Hint & Explanation Tabs matching screenshot */}
            <div
              style={{
                borderBottom: "1.5px solid #e2e8f0",
                display: "flex",
                alignItems: "center",
                marginBottom: 12,
                borderRadius: "8px 8px 0 0",
                overflow: "hidden",
              }}
            >
              <button
                type="button"
                onClick={() => handleTabClick(q.id, "hint")}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  border: "none",
                  borderBottom: activeTab === "hint" ? "2.5px solid #BE5103" : "2.5px solid transparent",
                  backgroundColor: activeTab === "hint" ? "#fff7ed" : "#f8fafc",
                  color: activeTab === "hint" ? "#BE5103" : "#64748b",
                  transition: "all 0.15s ease",
                  textAlign: "center",
                }}
              >
                Reveal Hint
              </button>
              <button
                type="button"
                onClick={() => handleTabClick(q.id, "explanation")}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  border: "none",
                  borderBottom: activeTab === "explanation" ? "2.5px solid #BE5103" : "2.5px solid transparent",
                  backgroundColor: activeTab === "explanation" ? "#fff7ed" : "#f8fafc",
                  color: activeTab === "explanation" ? "#BE5103" : "#64748b",
                  transition: "all 0.15s ease",
                  textAlign: "center",
                }}
              >
                {!editable && !isSubmitted ? "🔒 Explanation (Locked)" : "Correct Answer Explanation"}
              </button>
            </div>

            {/* Tab Body with Pencil Edit on the right */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 12,
                padding: "8px 4px",
              }}
            >
              <div style={{ fontSize: 13.5, color: "#334155", lineHeight: 1.6, flex: 1 }}>
                {activeTab === "hint" ? (
                  q.hint || "Think about the statutory tax procedures and core syllabus rules for this topic."
                ) : !editable && !isSubmitted ? (
                  <div style={{ color: "#64748b", fontStyle: "italic", display: "flex", alignItems: "center", gap: 6 }}>
                    <LockOutlined style={{ color: "#BE5103" }} />
                    Submit your answers first to unlock the correct answer and statutory ITAS explanation.
                  </div>
                ) : (
                  q.explanation || "Per statutory ITAS guidelines, this procedure ensures verified tax ledger reconciliation."
                )}
              </div>

              {editable && (
                <button
                  type="button"
                  onClick={() =>
                    openEditor(
                      q,
                      activeTab === "hint" ? "hint" : "explanation",
                      activeTab === "hint" ? "Hint Text" : "Explanation Text"
                    )
                  }
                  title={`Edit ${activeTab === "hint" ? "Hint" : "Explanation"}`}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#64748b",
                    cursor: "pointer",
                    padding: 4,
                    display: "flex",
                    alignItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <EditOutlined style={{ fontSize: 14 }} />
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Inline Editor Modal */}
      <Modal
        title={`Edit ${editingField?.label || "Text"}`}
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        onOk={handleSaveEdit}
        okText="Save Changes"
        okButtonProps={{
          style: { backgroundColor: "#BE5103", borderColor: "#BE5103", fontWeight: 600 },
        }}
      >
        <div style={{ marginTop: 12 }}>
          <Input.TextArea
            rows={4}
            value={editDraftValue}
            onChange={(e) => setEditDraftValue(e.target.value)}
            style={{ borderRadius: 8, fontSize: 14 }}
          />
        </div>
      </Modal>
    </div>
  );
}
