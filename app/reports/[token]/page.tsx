"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { publicReports, PublicReport, ScoreSection, DeliverySection } from "@/lib/api";
import { Code2, MessageSquare, FileCheck, MessageCircle, Mic, Loader2, ExternalLink } from "lucide-react";

function scoreColor(s: number) { return s >= 70 ? "#16A34A" : s >= 50 ? "#D97706" : "#DC2626"; }
function scoreBg(s: number) { return s >= 70 ? "#DCFCE7" : s >= 50 ? "#FFFBEB" : "#FEF2F2"; }
function scoreLabel(s: number) { return s >= 80 ? "Excellent" : s >= 65 ? "Good" : s >= 50 ? "Fair" : "Needs Work"; }

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const fill = (score / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F3F4F6" strokeWidth={10} />
      <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={scoreColor(score)} strokeWidth={10}
        strokeLinecap="round"
        initial={{ strokeDasharray: `0 ${circ}` }}
        animate={{ strokeDasharray: `${fill} ${circ}` }}
        transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }} />
    </svg>
  );
}

function MiniBar({ score, delay = 0 }: { score: number; delay?: number }) {
  return (
    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "#F3F4F6" }}>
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
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="rounded-2xl p-5 space-y-3"
      style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: bg }}>
            <Icon className="w-4 h-4" style={{ color }} />
          </div>
          <h3 className="font-black text-gray-900 text-sm">{title}</h3>
        </div>
        <span className="font-black" style={{ color }}>{section.score}<span className="text-gray-400 text-xs font-normal">/100</span></span>
      </div>
      <MiniBar score={section.score} delay={delay + 0.1} />
      <p className="text-xs text-gray-500 leading-relaxed">{section.feedback}</p>
      <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
        {section.strengths?.length > 0 && (
          <div>
            <p className="text-xs font-black uppercase tracking-wide mb-2" style={{ color: "#16A34A" }}>Strengths</p>
            <ul className="space-y-1">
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
            <p className="text-xs font-black uppercase tracking-wide mb-2" style={{ color: "#D97706" }}>To Improve</p>
            <ul className="space-y-1">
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
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="rounded-2xl p-5 space-y-3"
      style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: bg }}>
            <Mic className="w-4 h-4" style={{ color }} />
          </div>
          <div>
            <h3 className="font-black text-gray-900 text-sm">Delivery & Confidence</h3>
            <p className="text-xs text-gray-400">Pace · Fillers · Clarity</p>
          </div>
        </div>
        <span className="font-black" style={{ color }}>{delivery.score}<span className="text-gray-400 text-xs font-normal">/100</span></span>
      </div>
      <MiniBar score={delivery.score} delay={delay + 0.1} />
      <div className="grid grid-cols-3 gap-2">
        {delivery.wpm > 0 && (
          <div className="rounded-xl p-2.5 text-center" style={{ background: "#F9FAFB" }}>
            <p className="text-base font-black text-gray-900">{Math.round(delivery.wpm)}</p>
            <p className="text-xs text-gray-400">WPM</p>
          </div>
        )}
        {delivery.filler_rate >= 0 && (
          <div className="rounded-xl p-2.5 text-center" style={{ background: "#F9FAFB" }}>
            <p className="text-base font-black text-gray-900">{delivery.filler_rate.toFixed(1)}%</p>
            <p className="text-xs text-gray-400">Fillers</p>
          </div>
        )}
        {delivery.avg_confidence > 0 && (
          <div className="rounded-xl p-2.5 text-center" style={{ background: "#F9FAFB" }}>
            <p className="text-base font-black text-gray-900">{Math.round(delivery.avg_confidence)}%</p>
            <p className="text-xs text-gray-400">Clarity</p>
          </div>
        )}
      </div>
      {delivery.feedback && (
        <p className="text-xs text-gray-500 leading-relaxed">{delivery.feedback}</p>
      )}
    </motion.div>
  );
}

export default function PublicReportPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PublicReport | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    publicReports.get(token)
      .then(setData)
      .catch(() => setNotFound(true));
  }, [token]);

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F3F4F6" }}>
        <div className="text-center">
          <p className="text-xl font-black text-gray-900 mb-2">Report not found</p>
          <p className="text-sm text-gray-400 mb-6">This link may have expired or the report was removed.</p>
          <Link href="/" className="text-sm font-bold px-4 py-2 rounded-xl"
            style={{ background: "#E6F4EE", color: "#00875A" }}>
            Go to Mirro
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F3F4F6" }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: "#00875A" }} />
          <p className="text-sm text-gray-400">Loading shared report…</p>
        </div>
      </div>
    );
  }

  const { report } = data;
  const overallColor = scoreColor(report.overall_score);
  const overallBg = scoreBg(report.overall_score);
  const typeName = data.interview_type.replace("_", " ");
  const difficultyLabel = data.difficulty
    ? data.difficulty.charAt(0).toUpperCase() + data.difficulty.slice(1)
    : "Mid";

  return (
    <div className="min-h-screen" style={{ background: "#F3F4F6" }}>
      {/* Nav */}
      <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-3xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Image src="/mirro_logo.png" alt="Mirro" width={28} height={28} className="rounded-lg" />
            <span className="font-black text-gray-900 text-sm">Mirro</span>
          </div>
          <Link href="/register"
            className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition"
            style={{ background: "#E6F4EE", color: "#00875A" }}>
            <ExternalLink className="w-3 h-3" />
            Try it free
          </Link>
        </div>
      </header>

      {/* Banner */}
      <div style={{ background: "#E6F4EE", borderBottom: "1px solid #B3DFD0" }}>
        <div className="max-w-3xl mx-auto px-6 py-6">
          <div className="flex items-center gap-2 mb-2">
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#00875A" }}>✦ Shared Report</p>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#B3DFD0", color: "#00875A" }}>
              {difficultyLabel} Level
            </span>
            {data.job_description && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "#B3DFD0", color: "#00875A" }}>
                JD Mode
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black text-gray-900 capitalize">{typeName} Interview</h1>
          <p className="text-gray-500 text-xs mt-1">
            {data.completed_at
              ? `Completed ${new Date(data.completed_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`
              : "AI-powered interview analysis"}
          </p>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-5">

        {/* Overall score */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-8 text-center relative overflow-hidden"
          style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 4px 24px rgba(0,0,0,0.06)" }}>
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: `radial-gradient(ellipse at 50% 0%, ${overallBg} 0%, transparent 65%)` }} />
          <div className="relative flex flex-col items-center">
            <div className="relative mb-3 inline-block">
              <ScoreRing score={report.overall_score} size={120} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
                  className="text-4xl font-black" style={{ color: overallColor }}>
                  {report.overall_score}
                </motion.span>
                <span className="text-gray-400 text-xs">/100</span>
              </div>
            </div>
            <span className="inline-block px-4 py-1.5 rounded-full text-sm font-black"
              style={{ background: overallBg, color: overallColor }}>
              {scoreLabel(report.overall_score)}
            </span>
          </div>
        </motion.div>

        {/* Summary */}
        {report.summary && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="rounded-2xl px-6 py-4"
            style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
            <p className="text-sm text-gray-600 leading-relaxed">{report.summary}</p>
          </motion.div>
        )}

        {/* Score breakdown */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
          className="rounded-2xl overflow-hidden"
          style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
          <div className="px-5 py-3 border-b border-gray-100">
            <p className="font-black text-gray-900 text-sm">Score Breakdown</p>
          </div>
          {[
            { label: "Technical",     score: report.technical.score,     Icon: Code2 },
            { label: "Communication", score: report.communication.score, Icon: MessageSquare },
            { label: "Resume Match",  score: report.resume_match.score,  Icon: FileCheck },
            { label: "Delivery",      score: report.delivery?.score ?? 0, Icon: Mic },
          ].map((m, i) => (
            <div key={m.label} className="px-5 py-3 flex items-center gap-3"
              style={{ borderBottom: i < 3 ? "1px solid #F3F4F6" : "none" }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: "#E6F4EE" }}>
                <m.Icon className="w-3.5 h-3.5" style={{ color: "#00875A" }} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-gray-700">{m.label}</span>
                  <span className="text-xs font-black" style={{ color: scoreColor(m.score) }}>{m.score}/100</span>
                </div>
                <MiniBar score={m.score} delay={0.25 + i * 0.07} />
              </div>
            </div>
          ))}
        </motion.div>

        <SectionCard title="Technical" Icon={Code2} section={report.technical} delay={0.15} />
        <SectionCard title="Communication" Icon={MessageSquare} section={report.communication} delay={0.18} />
        {report.delivery && <DeliveryCard delivery={report.delivery} delay={0.21} />}

        {/* Per-question */}
        {report.question_feedback?.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: "#E6F4EE" }}>
                <MessageCircle className="w-3 h-3" style={{ color: "#00875A" }} />
              </div>
              <h2 className="font-black text-gray-900 text-sm">Per-Question Feedback</h2>
            </div>
            <div className="space-y-3">
              {report.question_feedback.map((qf, idx) => {
                const c = scoreColor(qf.score);
                const bg = scoreBg(qf.score);
                return (
                  <motion.div key={qf.question_index}
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.28 + idx * 0.05 }}
                    className="rounded-2xl p-4"
                    style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <span className="inline-block text-xs font-black px-2 py-0.5 rounded-lg"
                        style={{ background: "#E6F4EE", color: "#00875A" }}>Q{qf.question_index + 1}</span>
                      <span className="w-9 h-9 rounded-lg flex items-center justify-center font-black text-sm shrink-0"
                        style={{ background: bg, color: c }}>
                        {qf.score}
                      </span>
                    </div>
                    <MiniBar score={qf.score} delay={0.32 + idx * 0.05} />
                    <p className="text-xs text-gray-500 mt-2 leading-relaxed">{qf.feedback}</p>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Footer CTA */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          className="rounded-2xl p-6 text-center"
          style={{ background: "#00875A" }}>
          <p className="font-black text-white text-lg mb-1">Get your own Mirro report</p>
          <p className="text-green-100 text-sm mb-5">Upload your resume, record your answers, receive detailed feedback like this — free.</p>
          <Link href="/register">
            <motion.span whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-2 bg-white font-black px-6 py-3 rounded-xl text-sm cursor-pointer"
              style={{ color: "#00875A" }}>
              Start for free →
            </motion.span>
          </Link>
        </motion.div>

        <div className="pb-8" />
      </main>
    </div>
  );
}
