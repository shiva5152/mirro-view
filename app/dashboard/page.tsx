"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/lib/auth-context";
import { interviews, resumes, InterviewListItem, Resume, AnalyticsPoint } from "@/lib/api";
import { useRouter } from "next/navigation";
import {
  Target, CheckCircle2, FileText, Server, Monitor, Layers,
  Network, Binary, Users, Clock, Video, Upload, Loader2,
  CheckSquare, XCircle, Zap, Lightbulb, RotateCcw, TrendingUp,
  MessageSquare, ChevronLeft, ChevronRight, ArrowUpRight, Plus,
} from "lucide-react";

const STATUS: Record<string, { label: string; color: string; bg: string; dot: string; Icon: React.ElementType }> = {
  created:    { label: "Created",    color: "#6B7280", bg: "#F3F4F6", dot: "#9CA3AF", Icon: Clock },
  recording:  { label: "Recording",  color: "#B45309", bg: "#FFFBEB", dot: "#F59E0B", Icon: Video },
  submitted:  { label: "Submitted",  color: "#1D4ED8", bg: "#EFF6FF", dot: "#60A5FA", Icon: Upload },
  processing: { label: "Processing", color: "#065F46", bg: "#ECFDF5", dot: "#34D399", Icon: Loader2 },
  completed:  { label: "Completed",  color: "#15803D", bg: "#DCFCE7", dot: "#16A34A", Icon: CheckSquare },
  failed:     { label: "Failed",     color: "#991B1B", bg: "#FEF2F2", dot: "#F87171", Icon: XCircle },
};

const TYPE_META: Record<string, { label: string; Icon: React.ElementType }> = {
  backend:       { label: "Backend",       Icon: Server },
  frontend:      { label: "Frontend",      Icon: Monitor },
  fullstack:     { label: "Full Stack",    Icon: Layers },
  system_design: { label: "System Design", Icon: Network },
  dsa:           { label: "DSA",           Icon: Binary },
  behavioral:    { label: "Behavioral",    Icon: Users },
};

const DIFF_COLORS: Record<string, { bg: string; color: string }> = {
  junior: { bg: "#EFF6FF", color: "#1D4ED8" },
  mid:    { bg: "#FFF7ED", color: "#C2410C" },
  senior: { bg: "#FDF4FF", color: "#7E22CE" },
};

function ScoreHistoryChart({ history }: { history: AnalyticsPoint[] }) {
  if (history.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center">
        <TrendingUp className="w-8 h-8 mb-2" style={{ color: "#B3DFD0" }} />
        <p className="text-xs text-gray-400 font-semibold">Complete 2+ interviews to see your progress chart</p>
      </div>
    );
  }

  const W = 280;
  const H = 100;
  const PAD = 12;
  const scores = history.map((p) => p.score);
  const minScore = Math.max(0, Math.min(...scores) - 10);
  const maxScore = Math.min(100, Math.max(...scores) + 10);
  const range = maxScore - minScore || 1;

  const toX = (i: number) => PAD + (i / (history.length - 1)) * (W - PAD * 2);
  const toY = (s: number) => H - PAD - ((s - minScore) / range) * (H - PAD * 2);

  const points = history.map((p, i) => ({ x: toX(i), y: toY(p.score), score: p.score }));
  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const areaD = [
    `M${points[0].x},${H - PAD}`,
    ...points.map((p) => `L${p.x},${p.y}`),
    `L${points[points.length - 1].x},${H - PAD}`,
    "Z",
  ].join(" ");

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 100 }}>
        <defs>
          <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00875A" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#00875A" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#chartGrad)" />
        <motion.path
          d={pathD} fill="none" stroke="#00875A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: "easeOut" }}
        />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={4} fill="#00875A" />
            {i === points.length - 1 && (
              <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#00875A">
                {p.score}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="flex justify-between mt-1">
        <span className="text-xs text-gray-400">
          {new Date(history[0].completed_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
        </span>
        <span className="text-xs text-gray-400">
          {new Date(history[history.length - 1].completed_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
        </span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [list, setList] = useState<InterviewListItem[]>([]);
  const [resumeList, setResumeList] = useState<Resume[]>([]);
  const [history, setHistory] = useState<AnalyticsPoint[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => { if (!loading && !user) router.push("/login"); }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    Promise.all([interviews.list(), resumes.list(), interviews.analytics()])
      .then(([iv, rv, analytics]) => {
        setList(iv);
        setResumeList(rv);
        setHistory(analytics.history ?? []);
      })
      .finally(() => setDataLoading(false));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const hasTransient = list.some((i) => i.status === "processing" || i.status === "submitted");
    if (!hasTransient) return;
    const t = setInterval(() => interviews.list().then(setList), 5000);
    return () => clearInterval(t);
  }, [user, list]);

  const handleRetry = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setRetrying(id);
    try {
      await interviews.retry(id);
      setList((prev) => prev.map((iv) => (iv.id === id ? { ...iv, status: "processing" } : iv)));
    } catch { } finally { setRetrying(null); }
  };

  if (loading || dataLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F3F4F6" }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: "#00875A" }} />
          <p className="text-sm text-gray-400">Loading your workspace…</p>
        </div>
      </div>
    );
  }

  const completed = list.filter((i) => i.status === "completed").length;
  const firstName = user?.name?.split(" ")[0] ?? "there";
  const totalPages = Math.ceil(list.length / PAGE_SIZE);
  const pagedList = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const avgScore = history.length > 0
    ? Math.round(history.reduce((s, p) => s + p.score, 0) / history.length)
    : null;

  return (
    <div className="min-h-screen" style={{ background: "#F3F4F6" }}>

      {/* Top nav */}
      <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Image src="/mirro_logo.png" alt="Mirro" width={32} height={32} className="rounded-lg" />
            <span className="font-black text-gray-900">Mirro</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl" style={{ background: "#F3F4F6" }}>
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black text-white"
                style={{ background: "#00875A" }}>
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <span className="text-sm font-semibold text-gray-700">{user?.name}</span>
            </div>
            <button onClick={logout}
              className="text-sm text-gray-400 hover:text-gray-700 transition px-3 py-1.5 rounded-xl hover:bg-gray-100">
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Greeting banner */}
      <div style={{ background: "#E6F4EE", borderBottom: "1px solid #B3DFD0" }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#00875A" }}>
              Your workspace
            </p>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900">Good to see you, {firstName}!</h1>
            <p className="text-gray-500 text-sm mt-1 hidden sm:block">
              {list.length === 0
                ? "Ready to start your first mock interview?"
                : `${completed} of ${list.length} completed${avgScore !== null ? ` · Average score: ${avgScore}/100` : ""}`}
            </p>
          </div>
          <Link href="/interviews/new">
            <motion.span whileHover={{ scale: 1.04, boxShadow: "0 6px 20px rgba(0,135,90,0.3)" }}
              whileTap={{ scale: 0.97 }}
              className="shrink-0 inline-flex items-center gap-2 text-sm font-bold text-white px-4 sm:px-6 py-3 sm:py-3.5 rounded-xl cursor-pointer transition-all"
              style={{ background: "#00875A", boxShadow: "0 2px 8px rgba(0,135,90,0.2)" }}>
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Interview</span>
              <span className="sm:hidden">New</span>
            </motion.span>
          </Link>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

        {/* Stats row */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="grid grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
          {[
            { label: "Total",     value: list.length,      Icon: Target },
            { label: "Completed", value: completed,         Icon: CheckCircle2 },
            { label: "Resumes",   value: resumeList.length, Icon: FileText },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + i * 0.05 }}
              className="rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4"
              style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: "#E6F4EE" }}>
                <s.Icon className="w-4 h-4 sm:w-6 sm:h-6" style={{ color: "#00875A" }} />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-400 mt-0 sm:mt-0.5 font-medium">{s.label}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-5 sm:gap-6">

          {/* Interviews list — 2/3 width on desktop */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
            className="lg:col-span-2 order-2 lg:order-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-black text-gray-900">Recent Interviews</h2>
              <Link href="/interviews/new">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition"
                  style={{ background: "#E6F4EE", color: "#00875A" }}>
                  <Plus className="w-3.5 h-3.5" />
                  Start new
                </span>
              </Link>
            </div>

            {list.length === 0 ? (
              <div className="rounded-2xl p-10 sm:p-12 text-center"
                style={{ background: "#FFFFFF", border: "1.5px dashed #D1D5DB" }}>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: "#E6F4EE" }}>
                  <Target className="w-7 h-7" style={{ color: "#00875A" }} />
                </div>
                <p className="font-black text-gray-900 mb-1">No interviews yet</p>
                <p className="text-sm text-gray-400 mb-6">Start your first mock interview to get AI-powered feedback</p>
                <Link href="/interviews/new">
                  <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 text-sm font-bold text-white px-6 py-3 rounded-xl cursor-pointer"
                    style={{ background: "#00875A" }}>
                    <Plus className="w-4 h-4" />
                    Start your first interview
                  </motion.span>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                <AnimatePresence>
                  {pagedList.map((iv, i) => {
                    const s = STATUS[iv.status] ?? STATUS.created;
                    const t = TYPE_META[iv.type] ?? { label: "Interview", Icon: Target };
                    const TypeIcon = t.Icon;
                    const StatusIcon = s.Icon;
                    const diff = DIFF_COLORS[iv.difficulty] ?? DIFF_COLORS.mid;
                    return (
                      <motion.div key={iv.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}>
                        <Link href={`/interviews/${iv.id}`}>
                          <motion.div
                            whileHover={{ y: -1, boxShadow: "0 6px 20px rgba(0,0,0,0.08)" }}
                            className="flex items-center gap-3 sm:gap-4 rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4 cursor-pointer transition-shadow"
                            style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>

                            {/* Icon */}
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0"
                              style={{ background: "#E6F4EE" }}>
                              <TypeIcon className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: "#00875A" }} />
                            </div>

                            {/* Title + meta */}
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-gray-900 text-sm truncate">{t.label} Interview</p>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span className="text-xs text-gray-400 truncate max-w-30 sm:max-w-none">
                                  {iv.resume_filename}
                                </span>
                                {iv.difficulty && (
                                  <span className="text-xs font-bold px-1.5 py-0.5 rounded-md capitalize shrink-0"
                                    style={{ background: diff.bg, color: diff.color }}>
                                    {iv.difficulty}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Right side */}
                            <div className="flex items-center gap-2 shrink-0">
                              {iv.status === "failed" && (
                                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                                  onClick={(e) => handleRetry(e, iv.id)}
                                  disabled={retrying === iv.id}
                                  className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg transition disabled:opacity-50"
                                  style={{ background: "#FFFBEB", color: "#B45309", border: "1px solid #FDE68A" }}>
                                  <RotateCcw className="w-3 h-3" />
                                  <span className="hidden sm:inline">{retrying === iv.id ? "Retrying…" : "Retry"}</span>
                                </motion.button>
                              )}
                              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
                                style={{ background: s.bg, color: s.color }}>
                                <StatusIcon
                                  className={`w-3 h-3 ${iv.status === "processing" ? "animate-spin" : ""}`}
                                  style={{ color: s.dot }}
                                />
                                <span className="hidden sm:inline">{s.label}</span>
                              </div>
                              <span className="text-xs text-gray-300 hidden md:block">
                                {new Date(iv.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                              </span>
                            </div>
                          </motion.div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-4 mt-1">
                    <p className="text-xs text-gray-400">
                      {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, list.length)} of {list.length}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition disabled:opacity-30"
                        style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
                        <ChevronLeft className="w-4 h-4 text-gray-500" />
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                        <button key={p} onClick={() => setPage(p)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black transition"
                          style={{
                            background: page === p ? "#00875A" : "#FFFFFF",
                            border: `1px solid ${page === p ? "#00875A" : "#E5E7EB"}`,
                            color: page === p ? "#FFFFFF" : "#374151",
                          }}>
                          {p}
                        </button>
                      ))}
                      <button
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition disabled:opacity-30"
                        style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
                        <ChevronRight className="w-4 h-4 text-gray-500" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>

          {/* Right sidebar */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}
            className="flex flex-col gap-4 order-1 lg:order-2">

            {/* Quick start CTA */}
            <div className="rounded-2xl p-5 text-white relative overflow-hidden"
              style={{ background: "#00875A" }}>
              <div className="absolute top-3 right-3 opacity-15">
                <Zap className="w-12 h-12 text-white" />
              </div>
              <p className="font-black mb-1">Ready to practice?</p>
              <p className="text-green-100 text-xs mb-4 leading-relaxed">
                Generate tailored questions from your resume in under 60 seconds.
              </p>
              <Link href="/interviews/new">
                <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-2 text-xs font-black bg-white rounded-xl px-4 py-2.5 cursor-pointer"
                  style={{ color: "#00875A" }}>
                  <Plus className="w-3.5 h-3.5" />
                  New Interview
                </motion.span>
              </Link>
            </div>

            {/* Practice Mode CTA */}
            <Link href="/practice">
              <motion.div whileHover={{ y: -1, boxShadow: "0 6px 20px rgba(0,0,0,0.08)" }}
                className="rounded-2xl p-5 cursor-pointer transition-all"
                style={{ background: "#FFFFFF", border: "1.5px solid #B3DFD0" }}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: "#E6F4EE" }}>
                    <MessageSquare className="w-4 h-4" style={{ color: "#00875A" }} />
                  </div>
                  <div>
                    <p className="font-black text-sm text-gray-900">Practice Mode</p>
                    <p className="text-xs text-gray-400">Chat with AI coach</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 ml-auto shrink-0" style={{ color: "#00875A" }} />
                </div>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Conversational practice with voice support. Add your resume or JD for targeted questions.
                </p>
              </motion.div>
            </Link>

            {/* Score History */}
            <div className="rounded-2xl p-5"
              style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" style={{ color: "#00875A" }} />
                  <h3 className="font-black text-gray-900 text-sm">Score History</h3>
                </div>
                {avgScore !== null && (
                  <span className="text-xs font-black px-2 py-0.5 rounded-full"
                    style={{ background: "#E6F4EE", color: "#00875A" }}>
                    avg {avgScore}
                  </span>
                )}
              </div>
              <ScoreHistoryChart history={history} />
            </div>

            {/* Resumes */}
            <div className="rounded-2xl p-5"
              style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-black text-gray-900 text-sm">Your Resumes</h3>
                <Link href="/resumes">
                  <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg"
                    style={{ background: "#E6F4EE", color: "#00875A" }}>
                    <ArrowUpRight className="w-3 h-3" />
                    Manage
                  </span>
                </Link>
              </div>
              {resumeList.length === 0 ? (
                <Link href="/resumes">
                  <div className="rounded-xl p-4 text-center border-2 border-dashed transition cursor-pointer"
                    style={{ borderColor: "#E5E7EB" }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#00875A")}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#E5E7EB")}>
                    <FileText className="w-6 h-6 mx-auto mb-1" style={{ color: "#9CA3AF" }} />
                    <p className="text-xs text-gray-500 font-semibold">Upload your resume</p>
                  </div>
                </Link>
              ) : (
                <div className="space-y-2">
                  {resumeList.slice(0, 3).map((r) => (
                    <div key={r.id} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5"
                      style={{ background: "#F9FAFB", border: "1px solid #E5E7EB" }}>
                      <FileText className="w-4 h-4 shrink-0" style={{ color: "#00875A" }} />
                      <span className="text-xs text-gray-700 font-semibold truncate flex-1">{r.filename}</span>
                      <span className="text-xs text-gray-400 uppercase font-bold shrink-0">{r.file_type}</span>
                    </div>
                  ))}
                  {resumeList.length > 3 && (
                    <Link href="/resumes">
                      <span className="block text-center text-xs font-bold py-1.5 rounded-lg transition"
                        style={{ background: "#F3F4F6", color: "#6B7280" }}>
                        +{resumeList.length - 3} more resumes
                      </span>
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* AI tip */}
            <div className="rounded-2xl p-5" style={{ background: "#E6F4EE", border: "1px solid #B3DFD0" }}>
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-4 h-4" style={{ color: "#00875A" }} />
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#00875A" }}>AI Tip</p>
              </div>
              <p className="text-sm font-bold text-gray-800 mb-1">Answer the "why" not just the "what"</p>
              <p className="text-xs text-gray-500 leading-relaxed">
                Strong answers explain your reasoning, not just your actions. The AI scores this specifically.
              </p>
            </div>

          </motion.div>
        </div>
      </main>
    </div>
  );
}
