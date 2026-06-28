const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  if (res.status === 401) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      window.location.replace("/login");
    }
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? res.statusText);
  }
  return res.json() as T;
}

// ─── Auth ──────────────────────────────────────────────────────────────────

export type User = { id: string; email: string; name: string };
export type AuthResponse = { token: string; user: User };

export const auth = {
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
  login: (email: string, password: string) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  google: (idToken: string) =>
    request<AuthResponse>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ id_token: idToken }),
    }),
  me: () => request<User>("/api/auth/me"),
};

// ─── Resumes ───────────────────────────────────────────────────────────────

export type Resume = { id: string; filename: string; file_type: string; created_at: string };

export const resumes = {
  list: () => request<Resume[]>("/api/resumes"),
  getUploadURL: (filename: string) =>
    request<{ upload_url: string; key: string; content_type: string }>(
      "/api/resumes/upload-url",
      { method: "POST", body: JSON.stringify({ filename }) }
    ),
  confirmUpload: (key: string, filename: string) =>
    request<Resume>("/api/resumes", {
      method: "POST",
      body: JSON.stringify({ key, filename }),
    }),
};

// ─── Interviews ────────────────────────────────────────────────────────────

export type Question = { question: string; expected_topics: string[] };

export type SpeechMetrics = {
  wpm: number;
  filler_count: number;
  filler_rate: number;
  avg_confidence: number;
  silence_pct: number;
  total_words: number;
  duration_sec: number;
};

export type InterviewListItem = {
  id: string;
  type: string;
  status: string;
  difficulty: string;
  created_at: string;
  resume_filename: string;
};

export type InterviewDetail = {
  id: string;
  type: string;
  difficulty: string;
  status: string;
  questions: Question[];
  created_at: string;
  submitted_at?: string;
  completed_at?: string;
  error_message?: string;
  job_description?: string;
  share_token?: string;
  report?: Report;
};

export type DeliverySection = {
  score: number;
  feedback: string;
  wpm: number;
  filler_rate: number;
  avg_confidence: number;
  silence_pct: number;
};

export type QuestionFeedback = {
  question_index: number;
  score: number;
  feedback: string;
  speech_metrics?: SpeechMetrics;
};

export type Report = {
  overall_score: number;
  summary: string;
  communication: ScoreSection;
  technical: ScoreSection;
  resume_match: { score: number; feedback: string };
  delivery: DeliverySection;
  question_feedback: QuestionFeedback[];
  created_at: string;
};

export type ScoreSection = {
  score: number;
  feedback: string;
  strengths: string[];
  areas_for_improvement: string[];
};

export type AnalyticsPoint = {
  id: string;
  type: string;
  difficulty: string;
  completed_at: string;
  score: number;
};

export type PublicReport = {
  interview_type: string;
  difficulty: string;
  completed_at: string;
  job_description?: string;
  report: Report;
};

export const interviews = {
  list: () => request<InterviewListItem[]>("/api/interviews"),
  get: (id: string) => request<InterviewDetail>(`/api/interviews/${id}`),
  create: (resumeId: string, interviewType: string, difficulty: string, jobDescription?: string) =>
    request<InterviewDetail>("/api/interviews", {
      method: "POST",
      body: JSON.stringify({
        resume_id: resumeId,
        interview_type: interviewType,
        difficulty,
        job_description: jobDescription ?? "",
      }),
    }),
  getAnswerUploadURL: (interviewId: string, index: number) =>
    request<{ upload_url: string; key: string }>(
      `/api/interviews/${interviewId}/answers/${index}/upload-url`,
      { method: "POST", body: JSON.stringify({}) }
    ),
  confirmAnswer: (interviewId: string, index: number, key: string) =>
    request<{ status: string }>(
      `/api/interviews/${interviewId}/answers/${index}/complete`,
      { method: "POST", body: JSON.stringify({ key }) }
    ),
  submit: (interviewId: string) =>
    request<{ status: string }>(`/api/interviews/${interviewId}/submit`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  retry: (interviewId: string) =>
    request<{ status: string }>(`/api/interviews/${interviewId}/retry`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  share: (interviewId: string) =>
    request<{ share_token: string }>(`/api/interviews/${interviewId}/share`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  analytics: () =>
    request<{ history: AnalyticsPoint[] }>("/api/interviews/analytics"),
};

export const publicReports = {
  get: (token: string) =>
    request<PublicReport>(`/api/public/reports/${token}`),
};

// ─── Practice ──────────────────────────────────────────────────────────────

export type PracticeMsg = {
  role: "user" | "assistant";
  content: string;
  score?: number;
  feedback?: string;
};

export type PracticeSessionListItem = {
  id: string;
  title: string;
  mode: string;
  avg_score: number | null;
  created_at: string;
  ended_at: string | null;
};

export type PracticeSession = {
  id: string;
  title: string;
  mode: string;
  messages: PracticeMsg[];
  summary: string | null;
  avg_score: number | null;
  created_at: string;
  ended_at: string | null;
};

export type CreateSessionResponse = {
  session_id: string;
  title: string;
  message: string;
  messages: PracticeMsg[];
};

export type ChatResponse = {
  message: string;
  score: number | null;
  feedback: string | null;
  messages: PracticeMsg[];
};

export type EndSessionResponse = {
  summary: string;
  avg_score: number | null;
  covered: string[];
  weak: string[];
  strong: string[];
  next_focus: string;
};

export const practiceSessions = {
  list: () => request<PracticeSessionListItem[]>("/api/practice/sessions"),
  get: (id: string) => request<PracticeSession>(`/api/practice/sessions/${id}`),
  create: (mode: string, resumeId?: string, jobDescription?: string) =>
    request<CreateSessionResponse>("/api/practice/sessions", {
      method: "POST",
      body: JSON.stringify({
        mode,
        resume_id: resumeId ?? "",
        job_description: jobDescription ?? "",
      }),
    }),
  chat: (sessionId: string, content: string) =>
    request<ChatResponse>(`/api/practice/sessions/${sessionId}/chat`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
  end: (sessionId: string) =>
    request<EndSessionResponse>(`/api/practice/sessions/${sessionId}/end`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
};

// ── Practice streaming ──────────────────────────────────────────────────────

export function chatStream(
  sessionId: string,
  content: string,
  onToken: (token: string) => void
): Promise<ChatResponse> {
  return new Promise((resolve, reject) => {
    const token = getToken();
    fetch(`${BASE_URL}/api/practice/sessions/${sessionId}/chat/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ content }),
    })
      .then(async (response) => {
        if (!response.ok) {
          const err = await response.json().catch(() => ({ error: response.statusText }));
          reject(new Error(err.error ?? response.statusText));
          return;
        }
        const reader = response.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        const pump = async () => {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const data = line.slice(6).trim();
              if (!data) continue;
              try {
                const event = JSON.parse(data);
                if (typeof event.token === "string") {
                  onToken(event.token);
                } else if (event.done) {
                  resolve({
                    message: event.message,
                    score: event.score,
                    feedback: event.feedback,
                    messages: event.messages,
                  });
                  return;
                } else if (event.error) {
                  reject(new Error(event.error));
                  return;
                }
              } catch {
                // ignore malformed event
              }
            }
          }
          reject(new Error("Stream ended without done event"));
        };
        pump().catch(reject);
      })
      .catch(reject);
  });
}

// ─── Storage helpers ────────────────────────────────────────────────────────

export async function uploadToR2(uploadUrl: string, blob: Blob, contentType: string): Promise<void> {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    body: blob,
    headers: { "Content-Type": contentType },
  });
  if (!res.ok) throw new Error(`Upload failed: ${res.statusText}`);
}
