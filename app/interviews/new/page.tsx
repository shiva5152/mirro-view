"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { resumes, interviews, Resume } from "@/lib/api";
import { Server, Monitor, Layers, Network, Binary, Users, Loader2, FileText, ChevronDown, ChevronLeft } from "lucide-react";

const TYPES = [
  { value: "backend",       label: "Backend",       Icon: Server,  desc: "APIs, databases, system internals" },
  { value: "frontend",      label: "Frontend",      Icon: Monitor, desc: "UI frameworks, performance, UX" },
  { value: "fullstack",     label: "Full Stack",    Icon: Layers,  desc: "End-to-end product development" },
  { value: "system_design", label: "System Design", Icon: Network, desc: "Architecture, scalability, trade-offs" },
  { value: "dsa",           label: "DSA",           Icon: Binary,  desc: "Algorithms, data structures" },
  { value: "behavioral",    label: "Behavioral",    Icon: Users,   desc: "Leadership, teamwork, soft skills" },
];

const DIFFICULTIES = [
  { value: "junior", label: "Junior", desc: "Fundamentals & basics" },
  { value: "mid",    label: "Mid-Level", desc: "Practical experience" },
  { value: "senior", label: "Senior", desc: "Architecture & depth" },
];

export default function NewInterviewPage() {
  const router = useRouter();
  const [resumeList, setResumeList] = useState<Resume[]>([]);
  const [selectedResume, setSelectedResume] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [difficulty, setDifficulty] = useState("mid");
  const [jobDescription, setJobDescription] = useState("");
  const [showJD, setShowJD] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { resumes.list().then(setResumeList).catch(console.error); }, []);

  const handleStart = async () => {
    if (!selectedResume || !selectedType) { setError("Please select a resume and interview type."); return; }
    setError("");
    setLoading(true);
    try {
      const iv = await interviews.create(selectedResume, selectedType, difficulty, jobDescription || undefined);
      router.push(`/interviews/${iv.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create interview");
      setLoading(false);
    }
  };

  const canStart = selectedResume && selectedType && !loading;
  const stepsComplete = [!!selectedResume, !!selectedType].filter(Boolean).length;

  return (
    <div className="min-h-screen" style={{ background: "#F3F4F6" }}>
      <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-3xl mx-auto px-6 py-3.5 flex items-center gap-4">
          <Link href="/dashboard" className="flex items-center gap-1.5 text-gray-400 hover:text-gray-700 transition text-sm font-medium">
            <ChevronLeft className="w-4 h-4" />Dashboard
          </Link>
          <div className="w-px h-4 bg-gray-200" />
          <span className="font-black text-gray-900">New Interview</span>
        </div>
      </header>

      <div style={{ background: "#E6F4EE", borderBottom: "1px solid #B3DFD0" }}>
        <div className="max-w-3xl mx-auto px-6 py-6">
          <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#00875A" }}>✦ Mirro</p>
          <h1 className="text-2xl font-black text-gray-900">Start a Mock Interview</h1>
          <p className="text-gray-500 text-sm mt-1">AI reads your resume and generates 5 personalised questions tailored to your level.</p>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-8">

        {/* Step 1 — Resume */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0"
              style={{ background: selectedResume ? "#00875A" : "#9CA3AF" }}>
              {selectedResume ? "✓" : "1"}
            </div>
            <p className="font-black text-gray-900">Select Resume</p>
          </div>

          {resumeList.length === 0 ? (
            <div className="rounded-2xl p-8 text-center"
              style={{ background: "#FFFFFF", border: "1.5px dashed #D1D5DB" }}>
              <p className="text-gray-500 text-sm mb-3">No resumes uploaded yet.</p>
              <Link href="/resumes" className="text-sm font-bold" style={{ color: "#00875A" }}>
                Upload a resume first →
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {resumeList.map((r) => (
                <motion.button key={r.id} onClick={() => setSelectedResume(r.id)}
                  whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }}
                  className="w-full flex items-center gap-4 rounded-2xl px-5 py-4 text-left transition-all"
                  style={{
                    background: selectedResume === r.id ? "#E6F4EE" : "#FFFFFF",
                    border: `1.5px solid ${selectedResume === r.id ? "#00875A" : "#E5E7EB"}`,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: selectedResume === r.id ? "#B3DFD0" : "#F3F4F6" }}>
                    <FileText className="w-5 h-5" style={{ color: selectedResume === r.id ? "#00875A" : "#9CA3AF" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 text-sm truncate">{r.filename}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all"
                    style={{
                      borderColor: selectedResume === r.id ? "#00875A" : "#D1D5DB",
                      background: selectedResume === r.id ? "#00875A" : "transparent",
                    }}>
                    {selectedResume === r.id && <span className="text-white text-xs font-black">✓</span>}
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </motion.section>

        {/* Step 2 — Interview Type */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0"
              style={{ background: selectedType ? "#00875A" : "#9CA3AF" }}>
              {selectedType ? "✓" : "2"}
            </div>
            <p className="font-black text-gray-900">Interview Type</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {TYPES.map((t) => {
              const TypeIcon = t.Icon;
              const isSelected = selectedType === t.value;
              return (
                <motion.button key={t.value} onClick={() => setSelectedType(t.value)}
                  whileHover={{ y: -2, boxShadow: "0 8px 20px rgba(0,0,0,0.08)" }}
                  whileTap={{ scale: 0.97 }}
                  className="rounded-2xl p-4 text-left transition-all"
                  style={{
                    background: isSelected ? "#E6F4EE" : "#FFFFFF",
                    border: `1.5px solid ${isSelected ? "#00875A" : "#E5E7EB"}`,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  }}>
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
                    style={{ background: isSelected ? "#B3DFD0" : "#F3F4F6" }}>
                    <TypeIcon className="w-4 h-4" style={{ color: isSelected ? "#00875A" : "#9CA3AF" }} />
                  </div>
                  <p className="font-black text-sm text-gray-900">{t.label}</p>
                  <p className="text-xs text-gray-400 mt-1 leading-relaxed">{t.desc}</p>
                </motion.button>
              );
            })}
          </div>
        </motion.section>

        {/* Step 3 — Difficulty */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0"
              style={{ background: "#00875A" }}>
              3
            </div>
            <p className="font-black text-gray-900">Difficulty Level</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {DIFFICULTIES.map((d) => {
              const isSelected = difficulty === d.value;
              return (
                <motion.button key={d.value} onClick={() => setDifficulty(d.value)}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className="rounded-2xl px-4 py-4 text-left transition-all"
                  style={{
                    background: isSelected ? "#E6F4EE" : "#FFFFFF",
                    border: `1.5px solid ${isSelected ? "#00875A" : "#E5E7EB"}`,
                  }}>
                  <p className="font-black text-sm text-gray-900">{d.label}</p>
                  <p className="text-xs text-gray-400 mt-1">{d.desc}</p>
                </motion.button>
              );
            })}
          </div>
        </motion.section>

        {/* Step 4 — Job Description (optional) */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.13 }}>
          <button
            onClick={() => setShowJD((v) => !v)}
            className="flex items-center gap-3 mb-3 w-full text-left"
          >
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0"
              style={{ background: jobDescription ? "#00875A" : "#9CA3AF" }}>
              {jobDescription ? "✓" : "4"}
            </div>
            <p className="font-black text-gray-900 flex-1">Job Description <span className="text-gray-400 font-normal text-sm">(optional)</span></p>
            <ChevronDown
              className="w-4 h-4 text-gray-400 transition-transform"
              style={{ transform: showJD ? "rotate(180deg)" : "rotate(0deg)" }}
            />
          </button>
          <AnimatePresence>
            {showJD && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <p className="text-xs text-gray-500 mb-2 leading-relaxed">
                  Paste the job description to get questions tailored to that specific role and company expectations.
                </p>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste job description here…"
                  rows={5}
                  className="w-full text-sm text-gray-900 placeholder-gray-400 rounded-xl px-4 py-3 outline-none resize-none transition"
                  style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}
                  onFocus={(e) => e.target.style.borderColor = "#00875A"}
                  onBlur={(e) => e.target.style.borderColor = "#E5E7EB"}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="rounded-xl px-4 py-3 text-sm font-semibold"
              style={{ background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" }}>
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress summary */}
        {(selectedResume || selectedType) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="rounded-xl px-4 py-3 text-xs text-gray-500 flex items-center gap-2"
            style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
            <span className="font-bold" style={{ color: "#00875A" }}>{stepsComplete}/2</span> required steps complete
            {difficulty && <span>· <span className="font-semibold text-gray-700">{difficulty}</span> difficulty</span>}
            {jobDescription && <span>· JD mode active</span>}
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <motion.button onClick={handleStart} disabled={!canStart}
            whileHover={canStart ? { scale: 1.02, boxShadow: "0 8px 25px rgba(0,135,90,0.4)" } : {}}
            whileTap={canStart ? { scale: 0.98 } : {}}
            className="w-full font-black text-white py-4 rounded-2xl text-base disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            style={{ background: "#00875A", boxShadow: canStart ? "0 4px 15px rgba(0,135,90,0.3)" : "none" }}>
            {loading ? (
              <span className="flex items-center justify-center gap-2.5">
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating questions…
              </span>
            ) : "Generate Questions & Start →"}
          </motion.button>
          {loading && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="text-center text-xs text-gray-400 mt-3">
              AI is reading your resume and crafting 5 personalised questions — takes about 10 seconds
            </motion.p>
          )}
        </motion.div>
      </main>
    </div>
  );
}
