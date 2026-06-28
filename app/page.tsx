"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { FileText, Video, BarChart3, RefreshCw, Upload, ListChecks, Brain } from "lucide-react";

const FEATURES = [
  { Icon: FileText, title: "Resume-tailored questions", desc: "AI reads your resume and generates questions specific to your experience, skills, and target role — not generic templates." },
  { Icon: Video, title: "Video recording & playback", desc: "Record yourself answering in a real interview setting. Review your delivery, pacing, and body language before the real thing." },
  { Icon: BarChart3, title: "Detailed score report", desc: "Technical accuracy, communication clarity, and resume alignment — each scored with strengths and specific improvements." },
  { Icon: RefreshCw, title: "Unlimited practice", desc: "Upload multiple resumes, run different interview types, and track how your scores improve over time." },
];

const STEPS = [
  { n: "01", Icon: Upload,     title: "Upload your resume", desc: "Drop a PDF or TXT. The AI reads your skills, experience, and projects to generate contextual questions." },
  { n: "02", Icon: ListChecks, title: "Pick an interview type", desc: "Backend, Frontend, Full Stack, System Design, DSA, or Behavioral — tailored to your target role." },
  { n: "03", Icon: Video,      title: "Record your answers", desc: "Answer each question on video. Take your time — there's no pressure, just practice." },
  { n: "04", Icon: Brain,      title: "Get your AI report", desc: "Within minutes, receive a scored breakdown with actionable feedback on every answer." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: "#FFFFFF" }}>
      {/* Nav */}
      <nav style={{ borderBottom: "1px solid #E5E7EB", background: "#FFFFFF" }}>
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Image src="/mirro_logo.png" alt="Mirro" width={32} height={32} className="rounded-lg" />
            <span className="font-black text-lg" style={{ color: "#1A1A1A" }}>Mirro</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-semibold px-4 py-2 rounded-lg transition hover:bg-gray-50"
              style={{ color: "#1A1A1A" }}>
              Sign in
            </Link>
            <Link href="/register">
              <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="inline-block text-sm font-bold text-white px-5 py-2.5 rounded-lg cursor-pointer"
                style={{ background: "#00875A" }}>
                Get started free
              </motion.span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-16 pb-20">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-8"
            style={{ background: "#E6F4EE", color: "#00875A", border: "1px solid #B3DFD0" }}>
            ✦ AI-Powered Interview Prep
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-none tracking-tight mb-6"
            style={{ color: "#1A1A1A" }}>
            Practice smarter.<br />
            <span style={{ color: "#00875A" }}>Get the offer.</span>
          </h1>
          <p className="text-lg text-gray-500 max-w-2xl leading-relaxed mb-10">
            Upload your resume and get AI-generated interview questions tailored to your exact experience.
            Record video answers, then get a scored report with actionable feedback — in under 3 minutes.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/register">
              <motion.span
                whileHover={{ scale: 1.03, boxShadow: "0 8px 30px rgba(0,135,90,0.35)" }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 text-base font-bold text-white px-8 py-4 rounded-xl cursor-pointer transition-all"
                style={{ background: "#00875A", boxShadow: "0 4px 16px rgba(0,135,90,0.25)" }}>
                Start for free →
              </motion.span>
            </Link>
            <Link href="/login" className="text-sm font-semibold text-gray-500 hover:text-gray-800 transition">
              Already have an account? Sign in
            </Link>
          </div>
        </motion.div>

        {/* Stats bar */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="mt-16 grid grid-cols-3 rounded-2xl overflow-hidden"
          style={{ border: "1px solid #E5E7EB" }}>
          {[
            { value: "< 3 min", label: "to generate your first question set" },
            { value: "3 scores", label: "per report — technical, communication, fit" },
            { value: "6 types", label: "Backend, Frontend, DSA, System Design & more" },
          ].map((s, i) => (
            <div key={i} className="px-8 py-6 text-center"
              style={{
                background: i === 1 ? "#FAFAFA" : "#FFFFFF",
                borderRight: i < 2 ? "1px solid #E5E7EB" : "none",
              }}>
              <p className="text-3xl font-black mb-1" style={{ color: "#00875A" }}>{s.value}</p>
              <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* AI insight banner — Glassdoor-style green card */}
      <section style={{ background: "#E6F4EE", borderTop: "1px solid #B3DFD0", borderBottom: "1px solid #B3DFD0" }}>
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#00875A" }}>✦ AI Resume Analysis</p>
            <h2 className="text-2xl font-black text-gray-900">Is your answer strong enough?</h2>
            <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-xl">
              Our AI scores your answers on technical depth, communication clarity, and alignment with your own resume —
              giving you the exact feedback a real interviewer would never share.
            </p>
          </div>
          <Link href="/register">
            <motion.span whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              className="shrink-0 inline-flex items-center gap-2 font-bold text-white px-6 py-3.5 rounded-xl text-sm cursor-pointer"
              style={{ background: "#00875A" }}>
              ✦ Get AI Insights →
            </motion.span>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="mb-12">
          <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#00875A" }}>Features</p>
          <h2 className="text-4xl font-black text-gray-900">Everything you need to<br />nail the interview.</h2>
        </motion.div>
        <div className="grid sm:grid-cols-2 gap-5">
          {FEATURES.map((f, i) => {
            const FIcon = f.Icon;
            return (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.07 }}
                whileHover={{ y: -3, boxShadow: "0 12px 40px rgba(0,0,0,0.09)" }}
                className="rounded-2xl p-7 transition-all cursor-default"
                style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-5"
                  style={{ background: "#E6F4EE" }}>
                  <FIcon className="w-5 h-5" style={{ color: "#00875A" }} />
                </div>
                <h3 className="font-black text-gray-900 text-lg mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section style={{ background: "#F9FAFB", borderTop: "1px solid #E5E7EB", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-6xl mx-auto px-6 py-20">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="mb-12">
            <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#00875A" }}>How it works</p>
            <h2 className="text-4xl font-black text-gray-900">From upload to offer-ready<br />in four steps.</h2>
          </motion.div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((s, i) => {
              const SIcon = s.Icon;
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                  className="rounded-2xl p-6"
                  style={{ background: "#FFFFFF", border: "1px solid #E5E7EB" }}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: "#E6F4EE" }}>
                      <SIcon className="w-4 h-4" style={{ color: "#00875A" }} />
                    </div>
                    <span className="text-2xl font-black" style={{ color: "#E5E7EB" }}>{s.n}</span>
                  </div>
                  <h3 className="font-black text-gray-900 mb-2">{s.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="rounded-3xl overflow-hidden relative"
          style={{ background: "#00875A" }}>
          <div className="absolute inset-0 opacity-10"
            style={{ backgroundImage: "radial-gradient(circle at 20% 50%, white 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
          <div className="relative px-10 py-16 sm:px-16 sm:py-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-10">
            <div>
              <h2 className="text-4xl font-black text-white leading-tight mb-3">
                Your next job starts<br />with one mock interview.
              </h2>
              <p className="text-green-100 text-base leading-relaxed max-w-lg">
                Free to use. No credit card required. Upload your resume and start practicing in under 2 minutes.
              </p>
            </div>
            <Link href="/register">
              <motion.span whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}
                className="shrink-0 inline-flex items-center gap-2 font-black bg-white px-8 py-4 rounded-xl text-base cursor-pointer"
                style={{ color: "#00875A" }}>
                Get started free →
              </motion.span>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: "1px solid #E5E7EB", background: "#FFFFFF" }}>
        <div className="max-w-6xl mx-auto px-6 py-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Image src="/mirro_logo.png" alt="Mirro" width={24} height={24} className="rounded-md" />
            <span className="text-sm font-bold text-gray-800">Mirro</span>
          </div>
          <p className="text-xs text-gray-400">AI-powered interview preparation platform</p>
        </div>
      </footer>
    </div>
  );
}
