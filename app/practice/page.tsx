"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth-context";
import { practiceSessions, PracticeSessionListItem } from "@/lib/api";
import { Plus, MessageSquare, ChevronRight, Star, Clock, Zap, BookOpen } from "lucide-react";

const MODE_META: Record<string, { label: string; color: string; bg: string; Icon: React.ElementType }> = {
  sim:      { label: "Interview Sim",  color: "#7C3AED", bg: "#F3E8FF", Icon: Star },
  learning: { label: "Learning Mode",  color: "#00875A", bg: "#E6F4EE", Icon: BookOpen },
  speed:    { label: "Speed Round",    color: "#DC2626", bg: "#FEF2F2", Icon: Zap },
};

function groupByDate(sessions: PracticeSessionListItem[]) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = today - 86400000;
  const weekAgo = today - 7 * 86400000;

  const groups: Record<string, PracticeSessionListItem[]> = {
    Today: [],
    Yesterday: [],
    "This Week": [],
    Older: [],
  };

  for (const s of sessions) {
    const t = new Date(s.created_at).getTime();
    if (t >= today) groups["Today"].push(s);
    else if (t >= yesterday) groups["Yesterday"].push(s);
    else if (t >= weekAgo) groups["This Week"].push(s);
    else groups["Older"].push(s);
  }

  return Object.entries(groups).filter(([, v]) => v.length > 0);
}

export default function PracticeListPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<PracticeSessionListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    practiceSessions.list()
      .then(setSessions)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const groups = groupByDate(sessions);

  return (
    <div className="min-h-screen" style={{ background: "#F3F4F6" }}>
      {/* Header */}
      <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Image src="/mirro_logo.png" alt="Mirro" width={28} height={28} className="rounded-lg" />
            <span className="font-black text-gray-900">Mirro</span>
          </Link>
          <Link href="/practice/new">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm text-white"
              style={{ background: "#00875A", boxShadow: "0 2px 8px rgba(0,135,90,0.3)" }}>
              <Plus className="w-4 h-4" />
              New Session
            </motion.div>
          </Link>
        </div>
      </header>

      {/* Hero banner */}
      <div style={{ background: "#E6F4EE", borderBottom: "1px solid #B3DFD0" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6">
          <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#00875A" }}>
            Mirro Coach
          </p>
          <h1 className="text-2xl font-black text-gray-900">Practice Sessions</h1>
          <p className="text-gray-500 text-sm mt-1">
            Every session is saved. Pick up where you left off or start fresh.
          </p>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 rounded-full border-2 border-gray-200 border-t-green-500 animate-spin" />
          </div>
        ) : sessions.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
              style={{ background: "#E6F4EE" }}>
              <MessageSquare className="w-8 h-8" style={{ color: "#00875A" }} />
            </div>
            <h2 className="text-xl font-black text-gray-900 mb-2">No sessions yet</h2>
            <p className="text-gray-500 text-sm mb-6 max-w-xs mx-auto">
              Start your first practice session. Mirro adapts to your resume and learns from every answer.
            </p>
            <Link href="/practice/new">
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white"
                style={{ background: "#00875A", boxShadow: "0 4px 12px rgba(0,135,90,0.3)" }}>
                <Plus className="w-4 h-4" />
                Start First Session
              </motion.div>
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-8">
            {groups.map(([label, items]) => (
              <section key={label}>
                <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: "#9CA3AF" }}>
                  {label}
                </p>
                <div className="space-y-2">
                  {items.map((s, i) => {
                    const meta = MODE_META[s.mode] ?? MODE_META["sim"];
                    const Icon = meta.Icon;
                    const ended = !!s.ended_at;
                    return (
                      <motion.div key={s.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.04 }}>
                        <Link href={`/practice/${s.id}`}>
                          <div className="flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all hover:shadow-sm cursor-pointer"
                            style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}
                            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#B3DFD0")}
                            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#E5E7EB")}>
                            {/* Mode icon */}
                            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                              style={{ background: meta.bg }}>
                              <Icon className="w-4 h-4" style={{ color: meta.color }} />
                            </div>

                            {/* Title + meta */}
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-sm text-gray-900 truncate">{s.title}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs font-semibold px-1.5 py-0.5 rounded-md"
                                  style={{ background: meta.bg, color: meta.color }}>
                                  {meta.label}
                                </span>
                                {ended && s.avg_score != null && (
                                  <span className="text-xs text-gray-400">
                                    avg {s.avg_score}/10
                                  </span>
                                )}
                                {!ended && (
                                  <span className="flex items-center gap-1 text-xs" style={{ color: "#00875A" }}>
                                    <Clock className="w-3 h-3" />
                                    In progress
                                  </span>
                                )}
                              </div>
                            </div>

                            <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
