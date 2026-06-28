"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import fixWebmDuration from "fix-webm-duration";
import { interviews, InterviewDetail, uploadToR2 } from "@/lib/api";
import { Video, Square, RotateCcw, Save, ChevronRight, ChevronLeft, Loader2, Brain, Volume2, VolumeX } from "lucide-react";

type AnswerState = "idle" | "recording" | "recorded" | "uploading" | "done";

export default function InterviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [interview, setInterview] = useState<InterviewDetail | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answerStates, setAnswerStates] = useState<AnswerState[]>([]);
  const [blobs, setBlobs] = useState<(Blob | null)[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speaking, setSpeaking] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const recordingStartRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    interviews.get(id).then((iv) => {
      setInterview(iv);
      setAnswerStates(new Array(iv.questions.length).fill("idle"));
      setBlobs(new Array(iv.questions.length).fill(null));
    });
    return () => stopCamera();
  }, [id]);

  useEffect(() => {
    if (interview?.status === "completed") router.push(`/interviews/${id}/report`);
  }, [interview?.status, id, router]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const startRecording = async () => {
    setError("");
    setElapsed(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        videoRef.current.play();
      }
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8,opus" });
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        const duration = Date.now() - recordingStartRef.current;
        const raw = new Blob(chunksRef.current, { type: "video/webm" });
        const blob = await fixWebmDuration(raw, duration);
        setBlobs((prev) => prev.map((b, i) => (i === currentQ ? blob : b)));
        setAnswerStates((prev) => prev.map((s, i) => (i === currentQ ? "recorded" : s)));
        stopCamera();
        if (videoRef.current) {
          videoRef.current.srcObject = null;
          videoRef.current.src = URL.createObjectURL(blob);
          videoRef.current.muted = false;
        }
      };
      recorderRef.current = recorder;
      recordingStartRef.current = Date.now();
      recorder.start(1000);
      setAnswerStates((prev) => prev.map((s, i) => (i === currentQ ? "recording" : s)));
      timerRef.current = setInterval(() => setElapsed((n) => n + 1), 1000);
    } catch {
      setError("Camera/microphone access denied. Please allow camera access and try again.");
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const uploadAnswer = async () => {
    const blob = blobs[currentQ];
    if (!blob) return;
    setAnswerStates((prev) => prev.map((s, i) => (i === currentQ ? "uploading" : s)));
    try {
      const { upload_url, key } = await interviews.getAnswerUploadURL(id, currentQ);
      await uploadToR2(upload_url, blob, "video/webm");
      await interviews.confirmAnswer(id, currentQ, key);
      setAnswerStates((prev) => prev.map((s, i) => (i === currentQ ? "done" : s)));
      if (currentQ < (interview?.questions.length ?? 0) - 1) {
        setTimeout(() => setCurrentQ((q) => q + 1), 600);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setAnswerStates((prev) => prev.map((s, i) => (i === currentQ ? "recorded" : s)));
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      await interviews.submit(id);
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Submit failed");
      setSubmitting(false);
    }
  };

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const speakQuestion = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1.0;
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((v) => v.lang.startsWith("en") && !v.localService)
      ?? voices.find((v) => v.lang.startsWith("en"));
    if (preferred) utterance.voice = preferred;
    setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  // Auto-read question when it changes (only if voice is enabled)
  useEffect(() => {
    if (!voiceEnabled || !interview) return;
    const q = interview.questions[currentQ];
    if (!q) return;
    const t = setTimeout(() => speakQuestion(q.question), 400);
    return () => {
      clearTimeout(t);
      window.speechSynthesis?.cancel();
      setSpeaking(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQ, voiceEnabled, !!interview]);

  if (!interview) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F3F4F6" }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin" style={{ color: "#00875A" }} />
          <p className="text-sm text-gray-400">Loading interview…</p>
        </div>
      </div>
    );
  }

  if (interview.status === "processing" || interview.status === "submitted") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F3F4F6" }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-sm mx-auto px-6">
          <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6"
            style={{ background: "#E6F4EE" }}>
            <Brain className="w-10 h-10" style={{ color: "#00875A" }} />
          </div>
          <h2 className="text-2xl font-black text-gray-900 mb-2">AI is analysing your interview</h2>
          <p className="text-sm text-gray-500 leading-relaxed mb-8">
            Transcribing your answers and generating a personalised report. This usually takes 1–3 minutes.
          </p>
          <div className="flex items-center justify-center gap-2 mb-8">
            {[0, 1, 2].map((i) => (
              <motion.div key={i} animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.2, delay: i * 0.2, repeat: Infinity }}
                className="w-2.5 h-2.5 rounded-full" style={{ background: "#00875A" }} />
            ))}
          </div>
          <Link href="/dashboard" className="text-sm font-semibold text-gray-400 hover:text-gray-700 transition">
            Back to dashboard
          </Link>
        </motion.div>
      </div>
    );
  }

  const q = interview.questions[currentQ];
  const state = answerStates[currentQ] ?? "idle";
  const allDone = answerStates.every((s) => s === "done");
  const doneCount = answerStates.filter((s) => s === "done").length;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#F3F4F6" }}>
      <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-3xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-1.5 text-gray-400 hover:text-gray-700 transition text-sm font-medium">
            <ChevronLeft className="w-4 h-4" />Dashboard
          </Link>
          <span className="text-sm font-black text-gray-900 capitalize">
            {interview.type.replace("_", " ")} Interview
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (speaking) { window.speechSynthesis?.cancel(); setSpeaking(false); }
                setVoiceEnabled((v) => !v);
              }}
              title={voiceEnabled ? "Mute question audio" : "Enable question audio"}
              className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg transition"
              style={{
                background: voiceEnabled ? "#E6F4EE" : "#F3F4F6",
                color: voiceEnabled ? "#00875A" : "#9CA3AF",
                border: `1px solid ${voiceEnabled ? "#B3DFD0" : "#E5E7EB"}`,
              }}>
              {voiceEnabled
                ? <Volume2 className="w-3.5 h-3.5" />
                : <VolumeX className="w-3.5 h-3.5" />}
              {speaking ? "Speaking…" : voiceEnabled ? "Audio on" : "Audio off"}
            </button>
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg"
              style={{ background: "#F3F4F6", color: "#6B7280" }}>
              {doneCount}/{interview.questions.length} saved
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-6 py-8 space-y-6">
        {/* Progress */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            {interview.questions.map((_, i) => (
              <button key={i} onClick={() => setCurrentQ(i)}
                className="flex-1 h-2 rounded-full transition-all"
                style={{
                  background: answerStates[i] === "done" ? "#00875A" : i === currentQ ? "#9CA3AF" : "#E5E7EB",
                }} />
            ))}
          </div>
          <p className="text-xs text-gray-400 font-semibold">Question {currentQ + 1} of {interview.questions.length}</p>
        </motion.div>

        {/* Question card */}
        <AnimatePresence mode="wait">
          <motion.div key={currentQ}
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25 }}
            className="rounded-2xl p-6"
            style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide px-2.5 py-1 rounded-lg"
                style={{ background: "#E6F4EE", color: "#00875A" }}>
                Q{currentQ + 1}
              </span>
              {state === "done" && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg"
                  style={{ background: "#DCFCE7", color: "#16A34A" }}>✓ Saved</span>
              )}
            </div>
            <p className="text-gray-900 font-semibold leading-relaxed text-base">{q.question}</p>
            {q.expected_topics?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-gray-100">
                {q.expected_topics.map((t) => (
                  <span key={t} className="text-xs px-2.5 py-1 rounded-full font-medium"
                    style={{ background: "#F9FAFB", color: "#6B7280", border: "1px solid #E5E7EB" }}>
                    {t}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Video */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="relative rounded-2xl overflow-hidden aspect-video"
          style={{ background: "#111827", boxShadow: "0 4px 24px rgba(0,0,0,0.12)" }}>
          <video ref={videoRef} className="w-full h-full object-cover"
            controls={state === "recorded"} playsInline />
          {state === "idle" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(0,135,90,0.2)", border: "2px solid rgba(0,135,90,0.4)" }}>
                <Video className="w-7 h-7" style={{ color: "rgba(0,135,90,0.8)" }} />
              </div>
              <p className="text-white/50 text-sm">Camera will start when you begin recording</p>
            </div>
          )}
          {state === "recording" && (
            <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full"
              style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)" }}>
              <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1, repeat: Infinity }}
                className="w-2.5 h-2.5 rounded-full bg-red-500" />
              <span className="text-xs font-mono text-white font-bold">{fmtTime(elapsed)}</span>
            </div>
          )}
        </motion.div>

        {/* Controls */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="flex gap-3">
          {state === "idle" && (
            <motion.button onClick={startRecording} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="flex-1 flex items-center justify-center gap-2.5 font-bold text-white py-4 rounded-2xl"
              style={{ background: "#DC2626", boxShadow: "0 4px 16px rgba(220,38,38,0.3)" }}>
              <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
                className="w-3 h-3 rounded-full bg-white" />
              Start Recording
            </motion.button>
          )}
          {state === "recording" && (
            <motion.button onClick={stopRecording} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="flex-1 flex items-center justify-center gap-2.5 font-bold text-gray-700 py-4 rounded-2xl"
              style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
              <Square className="w-4 h-4 fill-gray-800 text-gray-800" />
              Stop Recording
            </motion.button>
          )}
          {state === "recorded" && (
            <>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setAnswerStates((prev) => prev.map((s, i) => (i === currentQ ? "idle" : s)));
                  setBlobs((prev) => prev.map((b, i) => (i === currentQ ? null : b)));
                  if (videoRef.current) { videoRef.current.src = ""; videoRef.current.srcObject = null; }
                }}
                className="flex-1 flex items-center justify-center gap-2 font-bold py-4 rounded-2xl text-gray-600"
                style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}>
                <RotateCcw className="w-4 h-4" />
                Re-record
              </motion.button>
              <motion.button onClick={uploadAnswer}
                whileHover={{ scale: 1.02, boxShadow: "0 8px 25px rgba(0,135,90,0.35)" }}
                whileTap={{ scale: 0.97 }}
                className="flex-1 flex items-center justify-center gap-2 font-bold text-white py-4 rounded-2xl"
                style={{ background: "#00875A", boxShadow: "0 4px 15px rgba(0,135,90,0.3)" }}>
                <Save className="w-4 h-4" />
                Save Answer
              </motion.button>
            </>
          )}
          {state === "uploading" && (
            <button disabled className="flex-1 flex items-center justify-center gap-2.5 font-bold text-white py-4 rounded-2xl"
              style={{ background: "#00875A", opacity: 0.8 }}>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving…
            </button>
          )}
          {state === "done" && currentQ < interview.questions.length - 1 && (
            <motion.button onClick={() => setCurrentQ((q) => q + 1)}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="flex-1 flex items-center justify-center gap-2 font-bold py-4 rounded-2xl"
              style={{ background: "#DCFCE7", color: "#16A34A", border: "1.5px solid #86EFAC" }}>
              Next Question
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          )}
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="rounded-xl px-4 py-3 text-sm font-semibold"
              style={{ background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" }}>
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Submit */}
        <AnimatePresence>
          {allDone && (
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
              className="rounded-2xl p-6"
              style={{ background: "#E6F4EE", border: "1.5px solid #B3DFD0" }}>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ background: "#B3DFD0" }}>
                  <Brain className="w-6 h-6" style={{ color: "#00875A" }} />
                </div>
                <div className="flex-1">
                  <p className="font-black text-gray-900 mb-1">All {interview.questions.length} answers saved</p>
                  <p className="text-sm text-gray-500 mb-5 leading-relaxed">
                    Submit to start AI analysis. You'll get a detailed performance report in 1–3 minutes.
                  </p>
                  <motion.button onClick={handleSubmit} disabled={submitting}
                    whileHover={{ scale: 1.02, boxShadow: "0 8px 25px rgba(0,135,90,0.3)" }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full font-black text-white py-4 rounded-xl disabled:opacity-60 transition-all"
                    style={{ background: "#00875A", boxShadow: "0 4px 12px rgba(0,135,90,0.25)" }}>
                    {submitting ? (
                      <span className="flex items-center justify-center gap-2.5">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Submitting…
                      </span>
                    ) : "Submit Interview for Analysis →"}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {interview.questions.length > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            {interview.questions.map((_, i) => (
              <button key={i} onClick={() => setCurrentQ(i)}
                className="w-8 h-8 rounded-full text-xs font-black transition-all"
                style={{
                  background: answerStates[i] === "done" ? "#DCFCE7" : i === currentQ ? "#E6F4EE" : "#F3F4F6",
                  color: answerStates[i] === "done" ? "#16A34A" : i === currentQ ? "#00875A" : "#9CA3AF",
                  border: `1.5px solid ${answerStates[i] === "done" ? "#86EFAC" : i === currentQ ? "#B3DFD0" : "#E5E7EB"}`,
                }}>
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
