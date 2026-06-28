"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/lib/auth-context";
import { resumes, practiceSessions, Resume } from "@/lib/api";
import { FileText, Star, BookOpen, Zap, ChevronLeft, Loader2 } from "lucide-react";

type Mode = "sim" | "learning" | "speed";

const MODES: { value: Mode; label: string; desc: string; Icon: React.ElementType; color: string; bg: string }[] = [
  {
    value: "sim",
    label: "Interview Sim",
    desc: "Strict interviewer, no hints. Real pressure, real growth.",
    Icon: Star,
    color: "#7C3AED",
    bg: "#F3E8FF",
  },
  {
    value: "learning",
    label: "Learning Mode",
    desc: "Mentor-style guidance, hints when stuck, teach as you go.",
    Icon: BookOpen,
    color: "#00875A",
    bg: "#E6F4EE",
  },
  {
    value: "speed",
    label: "Speed Round",
    desc: "Fast questions, brief feedback. Simulate time pressure.",
    Icon: Zap,
    color: "#DC2626",
    bg: "#FEF2F2",
  },
];

export default function NewPracticePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("sim");
  const [resumeList, setResumeList] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [showJD, setShowJD] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    resumes.list().then(setResumeList).catch(() => {});
  }, []);

  const handleStart = async () => {
    setStarting(true);
    setError("");
    try {
      const res = await practiceSessions.create(
        mode,
        selectedResume || undefined,
        jobDescription.trim() || undefined
      );
      router.push(`/practice/${res.session_id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to start session");
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: "#F3F4F6" }}>
      {/* Header */}
      <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3.5 flex items-center gap-3">
          <Link href="/practice"
            className="flex items-center gap-1.5 text-gray-400 hover:text-gray-700 transition text-sm font-medium">
            <ChevronLeft className="w-4 h-4" />
            Sessions
          </Link>
          <div className="w-px h-4 bg-gray-200" />
          <span className="font-black text-gray-900">New Practice Session</span>
        </div>
      </header>

      {/* Hero */}
      <div style={{ background: "#E6F4EE", borderBottom: "1px solid #B3DFD0" }}>
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6">
          <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#00875A" }}>
            Mirro Coach
          </p>
          <h1 className="text-2xl font-black text-gray-900">Choose your mode</h1>
          <p className="text-gray-500 text-sm mt-1">
            Mirro adapts the session to your background and remembers your past weak areas.
          </p>
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-7">

        {/* Mode selector */}
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: "#6B7280" }}>
            Session mode
          </p>
          <div className="space-y-2">
            {MODES.map((m) => {
              const Icon = m.Icon;
              const sel = mode === m.value;
              return (
                <motion.button key={m.value} onClick={() => setMode(m.value)}
                  whileHover={{ x: 2 }} whileTap={{ scale: 0.99 }}
                  className="w-full flex items-center gap-4 rounded-2xl px-4 py-4 text-left transition-all"
                  style={{
                    background: sel ? m.bg : "#FFFFFF",
                    border: `1.5px solid ${sel ? m.color : "#E5E7EB"}`,
                    opacity: 1,
                  }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: sel ? "rgba(255,255,255,0.7)" : "#F3F4F6" }}>
                    <Icon className="w-5 h-5" style={{ color: sel ? m.color : "#9CA3AF" }} />
                  </div>
                  <div className="flex-1">
                    <p className="font-black text-sm text-gray-900">{m.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{m.desc}</p>
                  </div>
                  <div className="w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center"
                    style={{ borderColor: sel ? m.color : "#D1D5DB" }}>
                    {sel && <div className="w-2 h-2 rounded-full" style={{ background: m.color }} />}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </motion.section>

        {/* Resume selector */}
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: "#6B7280" }}>
            Resume <span className="text-gray-400 font-normal normal-case tracking-normal">(optional)</span>
          </p>
          {resumeList.length === 0 ? (
            <div className="rounded-2xl p-5 text-center"
              style={{ background: "#FFFFFF", border: "1.5px dashed #D1D5DB" }}>
              <p className="text-sm text-gray-500 mb-2">No resumes uploaded yet.</p>
              <Link href="/resumes" className="text-sm font-bold" style={{ color: "#00875A" }}>
                Upload one first
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                onClick={() => setSelectedResume("")}
                className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all"
                style={{
                  background: selectedResume === "" ? "#F3F4F6" : "#FFFFFF",
                  border: `1.5px solid ${selectedResume === "" ? "#9CA3AF" : "#E5E7EB"}`,
                }}>
                <span className="text-sm font-semibold text-gray-500 flex-1">No resume — general practice</span>
                {selectedResume === "" && <span className="text-xs font-black text-gray-400">✓</span>}
              </button>
              {resumeList.map((r) => (
                <button key={r.id} onClick={() => setSelectedResume(r.id)}
                  className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all"
                  style={{
                    background: selectedResume === r.id ? "#E6F4EE" : "#FFFFFF",
                    border: `1.5px solid ${selectedResume === r.id ? "#00875A" : "#E5E7EB"}`,
                  }}>
                  <FileText className="w-4 h-4 shrink-0"
                    style={{ color: selectedResume === r.id ? "#00875A" : "#9CA3AF" }} />
                  <span className="text-sm font-semibold text-gray-800 flex-1 truncate">{r.filename}</span>
                  {selectedResume === r.id && (
                    <span className="text-xs font-black" style={{ color: "#00875A" }}>✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </motion.section>

        {/* Job description */}
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <button className="flex items-center gap-2 mb-3 w-full text-left"
            onClick={() => setShowJD((v) => !v)}>
            <p className="text-xs font-black uppercase tracking-widest" style={{ color: "#6B7280" }}>
              Job description <span className="text-gray-400 font-normal normal-case tracking-normal">(optional)</span>
            </p>
            <motion.span animate={{ rotate: showJD ? 180 : 0 }} transition={{ duration: 0.2 }}
              className="text-gray-400 text-xs ml-auto">▼</motion.span>
          </button>
          <AnimatePresence>
            {showJD && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job description here…"
                  rows={4}
                  className="w-full text-sm text-gray-900 placeholder-gray-400 rounded-xl px-4 py-3 outline-none resize-none transition"
                  style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}
                  onFocus={(e) => (e.target.style.borderColor = "#00875A")}
                  onBlur={(e) => (e.target.style.borderColor = "#E5E7EB")}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {error && (
          <div className="text-sm rounded-xl px-4 py-3 font-medium"
            style={{ background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" }}>
            {error}
          </div>
        )}

        {/* Start button */}
        <motion.button onClick={handleStart} disabled={starting}
          whileHover={!starting ? { scale: 1.02, boxShadow: "0 8px 25px rgba(0,135,90,0.35)" } : {}}
          whileTap={!starting ? { scale: 0.98 } : {}}
          className="w-full font-black text-white py-4 rounded-2xl text-base disabled:opacity-50 transition-all"
          style={{ background: "#00875A", boxShadow: "0 4px 15px rgba(0,135,90,0.3)" }}>
          {starting ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              Starting session…
            </span>
          ) : (
            "Start Session"
          )}
        </motion.button>
      </main>
    </div>
  );
}
