"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { interviews, InterviewDetail, ScoreSection, DeliverySection, QuestionFeedback } from "@/lib/api";
import { Code2, MessageSquare, FileCheck, MessageCircle, TrendingUp, Loader2, Mic, Share2, Check, Copy, ChevronLeft } from "lucide-react";

function scoreColor(s: number) { return s >= 70 ? "#16A34A" : s >= 50 ? "#D97706" : "#DC2626"; }
function scoreBg(s: number) { return s >= 70 ? "#DCFCE7" : s >= 50 ? "#FFFBEB" : "#FEF2F2"; }
function scoreBorder(s: number) { return s >= 70 ? "#86EFAC" : s >= 50 ? "#FDE68A" : "#FECACA"; }
function scoreLabel(s: number) { return s >= 80 ? "Excellent" : s >= 65 ? "Good" : s >= 50 ? "Fair" : "Needs Work"; }

function ScoreRing({ score, size = 148 }: { score: number; size?: number }) {
  const r = (size - 14) / 2;
  const circ = 2 * Math.PI * r;
  const fill = (score / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F3F4F6" strokeWidth={12} />
      <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={scoreColor(score)} strokeWidth={12}
        strokeLinecap="round"
        initial={{ strokeDasharray: `0 ${circ}` }}
        animate={{ strokeDasharray: `${fill} ${circ}` }}
        transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }} />
    </svg>
  );
}

function MiniBar({ score, delay = 0 }: { score: number; delay?: number }) {
  return (
    <div className="h-2 rounded-full overflow-hidden" style={{ background: "#F3F4F6" }}>
      <motion.div className="h-full rounded-full"
        initial={{ width: 0 }} animate={{ width: `${score}%` }}
        transition={{ duration: 0.9, ease: "easeOut", delay }}
        style={{ background: scoreColor(score) }} />
    </div>
  );
}

function SectionCard({ title, Icon, section, delay = 0 }: {
  title: string; Icon: React.ElementType; section: ScoreSection; delay?: number
}) {
  const color = scoreColor(section.score);
  const bg = scoreBg(section.score);
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="rounded-2xl p-6 space-y-4"
      style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: bg }}>
            <Icon className="w-5 h-5" style={{ color }} />
          </div>
          <h3 className="font-black text-gray-900">{title}</h3>
        </div>
        <div className="flex items-baseline gap-0.5">
          <span className="text-3xl font-black" style={{ color }}>{section.score}</span>
          <span className="text-gray-400 text-sm">/100</span>
        </div>
      </div>
      <MiniBar score={section.score} delay={delay + 0.1} />
      <p className="text-sm text-gray-500 leading-relaxed">{section.feedback}</p>
      <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100">
        {section.strengths?.length > 0 && (
          <div>
            <p className="text-xs font-black uppercase tracking-wide mb-2.5" style={{ color: "#16A34A" }}>Strengths</p>
            <ul className="space-y-1.5">
              {section.strengths.map((s, i) => (
                <li key={i} className="flex gap-2 text-xs text-gray-600">
                  <span className="shrink-0 font-black" style={{ color: "#16A34A" }}>✓</span>{s}
                </li>
              ))}
            </ul>
          </div>
        )}
        {section.areas_for_improvement?.length > 0 && (
          <div>
            <p className="text-xs font-black uppercase tracking-wide mb-2.5" style={{ color: "#D97706" }}>To Improve</p>
            <ul className="space-y-1.5">
              {section.areas_for_improvement.map((s, i) => (
                <li key={i} className="flex gap-2 text-xs text-gray-600">
                  <span className="shrink-0 font-black" style={{ color: "#D97706" }}>→</span>{s}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function DeliveryCard({ delivery, delay = 0 }: { delivery: DeliverySection; delay?: number }) {
  const color = scoreColor(delivery.score);
  const bg = scoreBg(delivery.score);

  const wpmStatus = delivery.wpm >= 120 && delivery.wpm <= 160
    ? { label: "Ideal", color: "#16A34A" }
    : delivery.wpm > 0
      ? { label: delivery.wpm < 120 ? "Too slow" : "Too fast", color: "#D97706" }
      : { label: "N/A", color: "#9CA3AF" };

  const fillerStatus = delivery.filler_rate < 5
    ? { label: "Excellent", color: "#16A34A" }
    : delivery.filler_rate < 10
      ? { label: "Moderate", color: "#D97706" }
      : { label: "High", color: "#DC2626" };

  const metrics = [
    {
      label: "Speaking Pace",
      value: delivery.wpm > 0 ? `${Math.round(delivery.wpm)} WPM` : "—",
      sub: wpmStatus.label,
      subColor: wpmStatus.color,
    },
    {
      label: "Filler Words",
      value: delivery.filler_rate > 0 ? `${delivery.filler_rate.toFixed(1)}%` : "—",
      sub: fillerStatus.label,
      subColor: fillerStatus.color,
    },
    {
      label: "Clarity",
      value: delivery.avg_confidence > 0 ? `${Math.round(delivery.avg_confidence)}%` : "—",
      sub: delivery.avg_confidence >= 85 ? "Clear" : delivery.avg_confidence >= 70 ? "Good" : "Fair",
      subColor: delivery.avg_confidence >= 85 ? "#16A34A" : delivery.avg_confidence >= 70 ? "#D97706" : "#DC2626",
    },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="rounded-2xl p-6 space-y-4"
      style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: bg }}>
            <Mic className="w-5 h-5" style={{ color }} />
          </div>
          <div>
            <h3 className="font-black text-gray-900">Delivery & Confidence</h3>
            <p className="text-xs text-gray-400">Pace · Filler words · Clarity</p>
          </div>
        </div>
        <div className="flex items-baseline gap-0.5">
          <span className="text-3xl font-black" style={{ color }}>{delivery.score}</span>
          <span className="text-gray-400 text-sm">/100</span>
        </div>
      </div>
      <MiniBar score={delivery.score} delay={delay + 0.1} />

      <div className="grid grid-cols-3 gap-3 pt-1">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-xl p-3 text-center"
            style={{ background: "#F9FAFB", border: "1px solid #F3F4F6" }}>
            <p className="text-lg font-black text-gray-900">{m.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{m.label}</p>
            <p className="text-xs font-bold mt-1" style={{ color: m.subColor }}>{m.sub}</p>
          </div>
        ))}
      </div>

      {delivery.feedback && (
        <p className="text-sm text-gray-500 leading-relaxed pt-1">{delivery.feedback}</p>
      )}
    </motion.div>
  );
}

function ShareButton({ interviewId, existingToken }: { interviewId: string; existingToken?: string }) {
  const [token, setToken] = useState(existingToken ?? "");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = token ? `${typeof window !== "undefined" ? window.location.origin : ""}/reports/${token}` : "";

  const handleShare = async () => {
    if (token) {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      return;
    }
    setLoading(true);
    try {
      const res = await interviews.share(interviewId);
      setToken(res.share_token);
      await navigator.clipboard.writeText(`${window.location.origin}/reports/${res.share_token}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.button
      onClick={handleShare}
      disabled={loading}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      className="flex items-center gap-2 text-sm font-bold px-4 py-2 rounded-xl transition-all"
      style={{
        background: copied ? "#E6F4EE" : "#F9FAFB",
        border: `1px solid ${copied ? "#00875A" : "#E5E7EB"}`,
        color: copied ? "#00875A" : "#374151",
      }}>
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : copied ? (
        <Check className="w-4 h-4" style={{ color: "#00875A" }} />
      ) : token ? (
        <Copy className="w-4 h-4" />
      ) : (
        <Share2 className="w-4 h-4" />
      )}
      {copied ? "Link copied!" : token ? "Copy link" : "Share report"}
    </motion.button>
  );
}

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const [interview, setInterview] = useState<InterviewDetail | null>(null);

  useEffect(() => { interviews.get(id).then(setInterview); }, [id]);

  if (!interview) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F3F4F6" }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: "#00875A" }} />
          <p className="text-sm text-gray-400">Loading report…</p>
        </div>
      </div>
    );
  }

  if (interview.status !== "completed" || !interview.report) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F3F4F6" }}>
        <div className="text-center">
          <p className="text-xl font-black text-gray-900 mb-2">Report not ready</p>
          <p className="text-sm text-gray-400 mb-6 capitalize">Status: {interview.status}</p>
          <Link href="/dashboard" className="text-sm font-bold px-4 py-2 rounded-xl"
            style={{ background: "#E6F4EE", color: "#00875A" }}>
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { report } = interview;
  const overallColor = scoreColor(report.overall_score);
  const overallBg = scoreBg(report.overall_score);
  const difficultyLabel = interview.difficulty
    ? interview.difficulty.charAt(0).toUpperCase() + interview.difficulty.slice(1)
    : "Mid";

  return (
    <div className="min-h-screen" style={{ background: "#F3F4F6" }}>
      <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-3xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-1.5 text-gray-400 hover:text-gray-700 transition text-sm font-medium">
            <ChevronLeft className="w-4 h-4" />Dashboard
          </Link>
          <span className="text-sm font-black text-gray-900 capitalize">
            {interview.type.replace("_", " ")} Report
          </span>
          <ShareButton interviewId={id} existingToken={interview.share_token} />
        </div>
      </header>

      <div style={{ background: "#E6F4EE", borderBottom: "1px solid #B3DFD0" }}>
        <div className="max-w-3xl mx-auto px-6 py-6">
          <div className="flex items-center gap-2 mb-2">
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#00875A" }}>✦ AI Performance Report</p>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full"
              style={{ background: "#B3DFD0", color: "#00875A" }}>
              {difficultyLabel} Level
            </span>
            {interview.job_description && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                style={{ background: "#B3DFD0", color: "#00875A" }}>
                JD Mode
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black text-gray-900 capitalize">
            {interview.type.replace("_", " ")} Interview — {scoreLabel(report.overall_score)}
          </h1>
          <p className="text-gray-500 text-sm mt-1 leading-relaxed">{report.summary}</p>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">

        {/* Hero score */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-8 text-center relative overflow-hidden"
          style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 4px 24px rgba(0,0,0,0.06)" }}>
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: `radial-gradient(ellipse at 50% 0%, ${overallBg} 0%, transparent 65%)` }} />
          <div className="relative flex flex-col items-center">
            <div className="relative mb-4 inline-block">
              <ScoreRing score={report.overall_score} size={152} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
                  className="text-5xl font-black" style={{ color: overallColor }}>
                  {report.overall_score}
                </motion.span>
                <span className="text-gray-400 text-xs font-semibold">/100</span>
              </div>
            </div>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
              <span className="inline-block px-4 py-1.5 rounded-full text-sm font-black"
                style={{ background: overallBg, color: overallColor }}>
                {scoreLabel(report.overall_score)}
              </span>
            </motion.div>
          </div>
        </motion.div>

        {/* Score breakdown list */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-2xl overflow-hidden"
          style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
          <div className="px-6 py-4 border-b border-gray-100">
            <p className="font-black text-gray-900 text-sm">Score Breakdown</p>
          </div>
          {[
            { label: "Technical",     score: report.technical.score,     Icon: Code2 },
            { label: "Communication", score: report.communication.score, Icon: MessageSquare },
            { label: "Resume Match",  score: report.resume_match.score,  Icon: FileCheck },
            { label: "Delivery",      score: report.delivery?.score ?? 0, Icon: Mic },
          ].map((m, i) => (
            <div key={m.label} className="px-6 py-4 flex items-center gap-4"
              style={{ borderBottom: i < 3 ? "1px solid #F3F4F6" : "none" }}>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: "#E6F4EE" }}>
                <m.Icon className="w-4 h-4" style={{ color: "#00875A" }} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-bold text-gray-700">{m.label}</span>
                  <span className="text-sm font-black" style={{ color: scoreColor(m.score) }}>{m.score}/100</span>
                </div>
                <MiniBar score={m.score} delay={0.3 + i * 0.1} />
              </div>
            </div>
          ))}
        </motion.div>

        <SectionCard title="Technical" Icon={Code2} section={report.technical} delay={0.15} />
        <SectionCard title="Communication" Icon={MessageSquare} section={report.communication} delay={0.2} />

        {/* Delivery & Confidence */}
        {report.delivery && (
          <DeliveryCard delivery={report.delivery} delay={0.25} />
        )}

        {/* Resume match */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="rounded-2xl p-6 space-y-4"
          style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: scoreBg(report.resume_match.score) }}>
                <FileCheck className="w-5 h-5" style={{ color: scoreColor(report.resume_match.score) }} />
              </div>
              <h3 className="font-black text-gray-900">Resume Match</h3>
            </div>
            <div className="flex items-baseline gap-0.5">
              <span className="text-3xl font-black" style={{ color: scoreColor(report.resume_match.score) }}>
                {report.resume_match.score}
              </span>
              <span className="text-gray-400 text-sm">/100</span>
            </div>
          </div>
          <MiniBar score={report.resume_match.score} delay={0.35} />
          <p className="text-sm text-gray-500 leading-relaxed">{report.resume_match.feedback}</p>
        </motion.div>

        {/* Per-question */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "#E6F4EE" }}>
              <MessageCircle className="w-4 h-4" style={{ color: "#00875A" }} />
            </div>
            <h2 className="font-black text-gray-900">Question-by-Question Feedback</h2>
          </div>
          <div className="space-y-3">
            {report.question_feedback.map((qf: QuestionFeedback, idx: number) => {
              const q = interview.questions[qf.question_index];
              const c = scoreColor(qf.score);
              const bg = scoreBg(qf.score);
              const border = scoreBorder(qf.score);
              const sm = qf.speech_metrics;
              return (
                <motion.div key={qf.question_index}
                  initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + idx * 0.06 }}
                  className="rounded-2xl p-5"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1 min-w-0">
                      <span className="inline-block text-xs font-black px-2 py-0.5 rounded-lg mb-2"
                        style={{ background: "#E6F4EE", color: "#00875A" }}>Q{qf.question_index + 1}</span>
                      <p className="text-sm font-semibold text-gray-700 leading-relaxed">{q?.question}</p>
                    </div>
                    <span className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg shrink-0"
                      style={{ background: bg, color: c, border: `1.5px solid ${border}` }}>
                      {qf.score}
                    </span>
                  </div>
                  <MiniBar score={qf.score} delay={0.45 + idx * 0.06} />
                  <p className="text-xs text-gray-500 mt-3 leading-relaxed">{qf.feedback}</p>
                  {sm && sm.total_words > 0 && (
                    <div className="mt-3 flex gap-3 flex-wrap">
                      {sm.wpm > 0 && (
                        <span className="text-xs px-2 py-1 rounded-lg font-semibold"
                          style={{ background: "#F3F4F6", color: "#6B7280" }}>
                          {Math.round(sm.wpm)} WPM
                        </span>
                      )}
                      {sm.filler_count > 0 && (
                        <span className="text-xs px-2 py-1 rounded-lg font-semibold"
                          style={{ background: "#FFFBEB", color: "#D97706" }}>
                          {sm.filler_count} filler {sm.filler_count === 1 ? "word" : "words"}
                        </span>
                      )}
                      {sm.total_words > 0 && (
                        <span className="text-xs px-2 py-1 rounded-lg font-semibold"
                          style={{ background: "#F3F4F6", color: "#6B7280" }}>
                          {sm.total_words} words
                        </span>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
          className="rounded-2xl overflow-hidden"
          style={{ background: "#00875A" }}>
          <div className="px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: "rgba(255,255,255,0.15)" }}>
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-black text-white text-lg mb-0.5">Keep pushing forward</p>
                <p className="text-green-100 text-sm">Practice again to track your progress over time.</p>
              </div>
            </div>
            <Link href="/interviews/new">
              <motion.span whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
                className="shrink-0 inline-flex items-center gap-2 bg-white font-black px-6 py-3.5 rounded-xl text-sm cursor-pointer"
                style={{ color: "#00875A" }}>
                Start another interview →
              </motion.span>
            </Link>
          </div>
        </motion.div>

        <div className="pb-8" />
      </main>
    </div>
  );
}
