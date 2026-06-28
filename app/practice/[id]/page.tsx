"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import type { Components } from "react-markdown";
import { useAuth } from "@/lib/auth-context";
import { practiceSessions, chatStream, PracticeMsg, PracticeSession } from "@/lib/api";
import {
  Mic, MicOff, Send, Volume2, VolumeX, ChevronLeft,
  Loader2, Star, AlertCircle, CheckCircle2, TrendingUp, Copy, Check,
} from "lucide-react";

// ── Copy button for code blocks ───────────────────────────────────────────────

function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={copy}
      className="flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded transition-all"
      style={{
        background: copied ? "rgba(0,135,90,0.2)" : "rgba(255,255,255,0.1)",
        color: copied ? "#4ADE80" : "#9CA3AF",
      }}
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

// ── Markdown renderer ────────────────────────────────────────────────────────

const mdComponents: Components = {
  code(props) {
    const { children, className } = props;
    const match = /language-(\w+)/.exec(className ?? "");
    const isBlock = !!match;
    const code = String(children).replace(/\n$/, "");
    if (isBlock) {
      return (
        <div className="relative group my-2" style={{ borderRadius: 10, overflow: "hidden" }}>
          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-2"
            style={{ background: "#1a1a2e", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            <span className="text-xs font-mono" style={{ color: "#6B7280" }}>{match![1]}</span>
            <CopyButton code={code} />
          </div>
          <SyntaxHighlighter
            style={oneDark}
            language={match![1]}
            PreTag="div"
            customStyle={{ margin: 0, borderRadius: 0, fontSize: 13 }}
          >
            {code}
          </SyntaxHighlighter>
        </div>
      );
    }
    return (
      <code
        className="px-1.5 py-0.5 rounded font-mono text-xs"
        style={{ background: "#F3F4F6", color: "#1A1A1A" }}
      >
        {children}
      </code>
    );
  },
  p({ children }) {
    return <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>;
  },
  ul({ children }) {
    return <ul className="list-disc list-inside mb-2 space-y-0.5">{children}</ul>;
  },
  ol({ children }) {
    return <ol className="list-decimal list-inside mb-2 space-y-0.5">{children}</ol>;
  },
  li({ children }) {
    return <li className="text-sm">{children}</li>;
  },
  strong({ children }) {
    return <strong className="font-bold">{children}</strong>;
  },
  blockquote({ children }) {
    return (
      <blockquote
        className="border-l-2 pl-3 italic text-gray-500 my-2"
        style={{ borderColor: "#B3DFD0" }}
      >
        {children}
      </blockquote>
    );
  },
};

function AIMessage({ content }: { content: string }) {
  return (
    <div className="text-sm text-gray-900">
      <ReactMarkdown components={mdComponents}>{content}</ReactMarkdown>
    </div>
  );
}

// ── Typing dots ───────────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
          transition={{ duration: 0.9, delay: i * 0.18, repeat: Infinity }}
          className="w-2 h-2 rounded-full"
          style={{ background: "#9CA3AF" }}
        />
      ))}
    </div>
  );
}

// ── Score badge ───────────────────────────────────────────────────────────────

function ScoreBadge({ score }: { score: number }) {
  const color = score >= 7 ? "#00875A" : score >= 5 ? "#D97706" : "#DC2626";
  const bg    = score >= 7 ? "#E6F4EE" : score >= 5 ? "#FFFBEB" : "#FEF2F2";
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-black px-2 py-0.5 rounded-full"
      style={{ background: bg, color }}
    >
      <Star className="w-3 h-3" />
      {score}/10
    </span>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PracticeSessionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [session, setSession]               = useState<PracticeSession | null>(null);
  const [messages, setMessages]             = useState<PracticeMsg[]>([]);
  const [streamingContent, setStreamingContent] = useState("");   // token-by-token buffer
  const [input, setInput]                   = useState("");
  const [loading, setLoading]               = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);
  const [voiceOut, setVoiceOut]             = useState(true);
  const [listening, setListening]           = useState(false);
  const [speaking, setSpeaking]             = useState(false);
  const [ending, setEnding]                 = useState(false);
  const [summary, setSummary]               = useState<null | {
    summary: string; avg_score: number | null;
    covered: string[]; weak: string[]; strong: string[]; next_focus: string;
  }>(null);

  const bottomRef      = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const inputRef       = useRef<HTMLInputElement>(null);

  // Load session (restores full chat on refresh)
  useEffect(() => {
    if (!id) return;
    practiceSessions.get(id)
      .then((s) => {
        setSession(s);
        setMessages(s.messages ?? []);
        if (s.ended_at && s.summary) {
          setSummary({ summary: s.summary, avg_score: s.avg_score, covered: [], weak: [], strong: [], next_focus: "" });
        }
      })
      .catch(() => router.push("/practice"))
      .finally(() => setLoadingSession(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent, loading]);

  const speakText = (text: string) => {
    if (!voiceOut || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.95;
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((v) => v.lang.startsWith("en") && !v.localService)
      ?? voices.find((v) => v.lang.startsWith("en"));
    if (preferred) utt.voice = preferred;
    setSpeaking(true);
    utt.onend  = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utt);
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const SR =
      typeof window !== "undefined"
        ? (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
        : null;
    if (!SR) { alert("Speech recognition requires Chrome or Edge."); return; }
    const r = new SR();
    r.continuous = false;
    r.interimResults = false;
    r.lang = "en-US";
    r.onresult = (e: any) => {
      const t = e.results[0][0].transcript;
      setInput((prev) => (prev ? prev + " " + t : t));
      inputRef.current?.focus();
    };
    r.onend  = () => setListening(false);
    r.onerror = () => setListening(false);
    recognitionRef.current = r;
    r.start();
    setListening(true);
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading || !id) return;
    setInput("");

    const userMsg: PracticeMsg = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    setStreamingContent("");

    try {
      const result = await chatStream(id, text, (token) => {
        setStreamingContent((prev) => prev + token);
      });

      // Stream done — commit full message to state
      setStreamingContent("");
      setMessages(result.messages);
      speakText(result.message);
    } catch {
      setStreamingContent("");
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: "Sorry, something went wrong. Please try again.",
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleEndSession = async () => {
    if (!id || ending) return;
    setEnding(true);
    try {
      const res = await practiceSessions.end(id);
      setSummary(res);
      window.speechSynthesis?.cancel();
      setSpeaking(false);
    } catch {
      setEnding(false);
    }
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loadingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F3F4F6" }}>
        <div className="w-6 h-6 rounded-full border-2 border-gray-200 border-t-green-500 animate-spin" />
      </div>
    );
  }

  // ── Summary screen ────────────────────────────────────────────────────────
  if (summary) {
    return (
      <div className="min-h-screen" style={{ background: "#F3F4F6" }}>
        <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3.5 flex items-center gap-3">
            <Link href="/practice" className="flex items-center gap-1.5 text-gray-400 hover:text-gray-700 transition text-sm font-medium">
              <ChevronLeft className="w-4 h-4" />All Sessions
            </Link>
            <div className="w-px h-4 bg-gray-200" />
            <span className="font-black text-gray-900">Session Summary</span>
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-5">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl p-6 text-center"
            style={{ background: "#E6F4EE", border: "1.5px solid #B3DFD0" }}>
            {summary.avg_score != null ? (
              <>
                <p className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: "#00875A" }}>Average Score</p>
                <p className="text-6xl font-black" style={{ color: "#00875A" }}>
                  {summary.avg_score}<span className="text-2xl text-green-300">/10</span>
                </p>
              </>
            ) : (
              <p className="text-lg font-black text-gray-900">Session Complete</p>
            )}
            <p className="text-gray-600 text-sm mt-3 leading-relaxed">{summary.summary}</p>
          </motion.div>

          {(summary.strong.length > 0 || summary.weak.length > 0) && (
            <div className="grid grid-cols-2 gap-3">
              {summary.strong.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                  className="rounded-2xl p-4" style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}>
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-4 h-4" style={{ color: "#00875A" }} />
                    <p className="text-xs font-black uppercase tracking-widest" style={{ color: "#00875A" }}>Strong</p>
                  </div>
                  <ul className="space-y-1.5">
                    {summary.strong.map((s) => (
                      <li key={s} className="text-xs text-gray-600 flex items-start gap-1.5">
                        <span className="mt-1 w-1 h-1 rounded-full shrink-0" style={{ background: "#00875A" }} />{s}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
              {summary.weak.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                  className="rounded-2xl p-4" style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}>
                  <div className="flex items-center gap-2 mb-3">
                    <AlertCircle className="w-4 h-4 text-amber-500" />
                    <p className="text-xs font-black uppercase tracking-widest text-amber-600">Improve</p>
                  </div>
                  <ul className="space-y-1.5">
                    {summary.weak.map((s) => (
                      <li key={s} className="text-xs text-gray-600 flex items-start gap-1.5">
                        <span className="mt-1 w-1 h-1 rounded-full shrink-0 bg-amber-400" />{s}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </div>
          )}

          {summary.next_focus && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="rounded-2xl p-4 flex items-start gap-3"
              style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}>
              <TrendingUp className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#7C3AED" }} />
              <div>
                <p className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: "#7C3AED" }}>Next Focus</p>
                <p className="text-sm text-gray-600">{summary.next_focus}</p>
              </div>
            </motion.div>
          )}

          {/* Chat history */}
          {messages.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
              <p className="text-xs font-black uppercase tracking-widest mb-3" style={{ color: "#9CA3AF" }}>
                Session Transcript
              </p>
              <div className="space-y-3">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    {msg.role === "assistant" && (
                      <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mr-2 mt-1 text-xs font-black text-white"
                        style={{ background: "#00875A" }}>
                        M
                      </div>
                    )}
                    <div className="max-w-[85%]">
                      <div className="rounded-2xl px-4 py-2.5"
                        style={msg.role === "user"
                          ? { background: "#00875A", color: "#FFFFFF", borderBottomRightRadius: 6 }
                          : { background: "#FFFFFF", border: "1px solid #E5E7EB", borderBottomLeftRadius: 6 }}>
                        {msg.role === "user" ? (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                          <AIMessage content={msg.content} />
                        )}
                      </div>
                      {msg.role === "assistant" && msg.score != null && (
                        <div className="mt-1.5 ml-1 flex flex-wrap items-center gap-2">
                          <ScoreBadge score={msg.score} />
                          {msg.feedback && (
                            <span className="text-xs text-gray-400 leading-relaxed">{msg.feedback}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          <div className="flex gap-3">
            <Link href="/practice/new" className="flex-1">
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                className="w-full text-center font-bold text-sm py-3.5 rounded-xl text-white"
                style={{ background: "#00875A", boxShadow: "0 4px 12px rgba(0,135,90,0.3)" }}>
                Start New Session
              </motion.div>
            </Link>
            <Link href="/practice" className="flex-1">
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                className="w-full text-center font-bold text-sm py-3.5 rounded-xl text-gray-700"
                style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}>
                All Sessions
              </motion.div>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ── Chat screen ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#F3F4F6" }}>
      {/* Header */}
      <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2">
          <Link href="/practice"
            className="flex items-center gap-1.5 text-gray-400 hover:text-gray-700 transition text-sm font-medium shrink-0">
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Sessions</span>
          </Link>
          <div className="w-px h-4 bg-gray-200 shrink-0" />
          <p className="font-bold text-sm text-gray-900 truncate flex-1">{session?.title ?? "Practice"}</p>

          <button
            onClick={() => {
              if (speaking) { window.speechSynthesis?.cancel(); setSpeaking(false); }
              setVoiceOut((v) => !v);
            }}
            className="flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg transition shrink-0"
            style={{
              background: voiceOut ? "#E6F4EE" : "#F3F4F6",
              color:      voiceOut ? "#00875A" : "#9CA3AF",
              border:     `1px solid ${voiceOut ? "#B3DFD0" : "#E5E7EB"}`,
            }}>
            {voiceOut ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{speaking ? "Speaking…" : voiceOut ? "Voice" : "Muted"}</span>
          </button>

          <motion.button onClick={handleEndSession} disabled={ending || messages.length < 3}
            whileHover={!ending ? { scale: 1.03 } : {}} whileTap={!ending ? { scale: 0.97 } : {}}
            className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition shrink-0 disabled:opacity-40"
            style={{ background: "#F3F4F6", color: "#6B7280", border: "1px solid #E5E7EB" }}>
            {ending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            End
          </motion.button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.22 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>

                {msg.role === "assistant" && (
                  <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 mr-2.5 mt-1 text-xs font-black text-white"
                    style={{ background: "#00875A" }}>
                    M
                  </div>
                )}

                <div className="max-w-[80%]">
                  <div
                    className="rounded-2xl px-4 py-3"
                    style={msg.role === "user"
                      ? { background: "#00875A", color: "#FFFFFF", borderBottomRightRadius: 6 }
                      : { background: "#FFFFFF", border: "1px solid #E5E7EB", borderBottomLeftRadius: 6 }}>
                    {msg.role === "user" ? (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <AIMessage content={msg.content} />
                    )}
                  </div>

                  {/* Per-answer score + feedback */}
                  {msg.role === "assistant" && msg.score != null && (
                    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 }}
                      className="mt-2 ml-1 flex flex-wrap items-start gap-2">
                      <ScoreBadge score={msg.score} />
                      {msg.feedback && (
                        <span className="text-xs text-gray-500 leading-relaxed flex-1 min-w-[140px]">
                          {msg.feedback}
                        </span>
                      )}
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Live streaming bubble */}
          {(loading || streamingContent) && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-black text-white"
                style={{ background: "#00875A" }}>
                M
              </div>
              <div className="max-w-[80%] rounded-2xl px-4 py-3"
                style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderBottomLeftRadius: 6 }}>
                {streamingContent ? (
                  <>
                    <AIMessage content={streamingContent} />
                    <span className="inline-block w-0.5 h-3.5 ml-0.5 align-middle animate-pulse"
                      style={{ background: "#00875A" }} />
                  </>
                ) : (
                  <TypingDots />
                )}
              </div>
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input bar */}
      <div style={{ background: "#FFFFFF", borderTop: "1px solid #E5E7EB" }}>
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center gap-2 rounded-2xl px-3 py-2"
            style={{ background: "#F9FAFB", border: "1.5px solid #E5E7EB" }}>
            <button onClick={toggleMic}
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all"
              style={{
                background: listening ? "#FEF2F2" : "#F3F4F6",
                border: `1px solid ${listening ? "#FECACA" : "#E5E7EB"}`,
              }}>
              {listening ? (
                <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>
                  <MicOff className="w-4 h-4" style={{ color: "#DC2626" }} />
                </motion.div>
              ) : (
                <Mic className="w-4 h-4 text-gray-400" />
              )}
            </button>

            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder={listening ? "Listening…" : "Type your answer…"}
              disabled={loading}
              className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 outline-none disabled:opacity-50"
            />

            <motion.button
              onClick={sendMessage}
              disabled={!input.trim() || loading}
              whileHover={input.trim() && !loading ? { scale: 1.05 } : {}}
              whileTap={input.trim()   && !loading ? { scale: 0.95 } : {}}
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all disabled:opacity-30"
              style={{ background: input.trim() && !loading ? "#00875A" : "#E5E7EB" }}>
              <Send className="w-3.5 h-3.5"
                style={{ color: input.trim() && !loading ? "#FFFFFF" : "#9CA3AF" }} />
            </motion.button>
          </div>

          <p className="text-center text-xs text-gray-400 mt-2">
            Press{" "}
            <kbd className="px-1 py-0.5 rounded text-xs" style={{ background: "#F3F4F6", border: "1px solid #E5E7EB" }}>
              Enter
            </kbd>{" "}
            to send{" · "}
            <button onClick={toggleMic} className="font-semibold hover:underline"
              style={{ color: listening ? "#DC2626" : "#00875A" }}>
              {listening ? "stop mic" : "use mic"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
