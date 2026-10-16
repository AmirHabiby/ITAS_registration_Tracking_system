import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";
import { assessmentService } from "./assessmentService";

vi.mock("./apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("assessmentService", () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it("loads the institute-owned assessment list for a selected course", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] } as never);

    await assessmentService.listInstituteAssessments("course-123");

    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/institutes/me/trainings/course-123/online-assessments",
    );
  });

  it("deletes an institute assessment", async () => {
    vi.mocked(apiClient.delete).mockResolvedValue({} as never);

    await assessmentService.deleteAssessment("assessment-123");

    expect(apiClient.delete).toHaveBeenCalledWith(
      "/api/institutes/me/online-assessments/assessment-123",
    );
  });

  it("saves a representative response using the attempt answer API", async () => {
    vi.mocked(apiClient.put).mockResolvedValue({ data: {} } as never);

    await assessmentService.saveAnswer("attempt-1", "question-2", {
      selectedOptionId: "option-3",
      responseText: null,
    });

    expect(apiClient.put).toHaveBeenCalledWith(
      "/api/representative/online-assessment-attempts/attempt-1/answers/question-2",
      { selectedOptionId: "option-3", responseText: null },
    );
  });

  it("loads released assessment outcomes through the delegator API", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [] } as never);

    await assessmentService.listDelegatorOutcomes();

    expect(apiClient.get).toHaveBeenCalledWith("/api/delegators/me/assessment-outcomes");
  });

  it("starts a public final assessment with the public trainee identity", async () => {
    vi.stubGlobal("localStorage", {
      getItem: vi.fn().mockReturnValue("public-trainee-id"),
      setItem: vi.fn(),
    });
    vi.mocked(apiClient.post).mockResolvedValue({ data: {} } as never);

    await assessmentService.startPublicAttempt("training-1", "assessment-1");

    expect(apiClient.post).toHaveBeenCalledWith(
      "/api/public/trainings/training-1/final-assessments/assessment-1/attempts",
      null,
      { headers: { "X-Public-Trainee-Id": "public-trainee-id" } },
    );
  });
});
