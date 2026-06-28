"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { resumes, Resume, uploadToR2 } from "@/lib/api";
import { FileText, Upload, Loader2, ChevronLeft } from "lucide-react";

export default function ResumesPage() {
  const [list, setList] = useState<Resume[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { resumes.list().then(setList).catch(console.error); }, []);

  const upload = async (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "pdf" && ext !== "txt") { setError("Only PDF and TXT files are supported."); return; }
    setError("");
    setUploading(true);
    try {
      const { upload_url, key, content_type } = await resumes.getUploadURL(file.name);
      await uploadToR2(upload_url, file, content_type);
      const saved = await resumes.confirmUpload(key, file.name);
      setList((prev) => [saved, ...prev]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) upload(f); };
  const handleDrop = (e: React.DragEvent) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) upload(f); };

  return (
    <div className="min-h-screen" style={{ background: "#F3F4F6" }}>
      <header style={{ background: "#FFFFFF", borderBottom: "1px solid #E5E7EB" }}>
        <div className="max-w-3xl mx-auto px-6 py-3.5 flex items-center gap-4">
          <Link href="/dashboard" className="flex items-center gap-1.5 text-gray-400 hover:text-gray-700 transition text-sm font-medium">
            <ChevronLeft className="w-4 h-4" />Dashboard
          </Link>
          <div className="w-px h-4 bg-gray-200" />
          <span className="font-black text-gray-900">Resumes</span>
        </div>
      </header>

      <div style={{ background: "#E6F4EE", borderBottom: "1px solid #B3DFD0" }}>
        <div className="max-w-3xl mx-auto px-6 py-6">
          <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "#00875A" }}>✦ AI Resume Analysis</p>
          <h1 className="text-2xl font-black text-gray-900">Your Resumes</h1>
          <p className="text-gray-500 text-sm mt-1">AI reads your resume to generate personalised interview questions based on your actual experience.</p>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <input ref={fileRef} type="file" accept=".pdf,.txt" className="hidden" onChange={handleFileChange} />
          <motion.div
            onClick={() => !uploading && fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            animate={{
              borderColor: dragOver ? "#00875A" : "#D1D5DB",
              background: dragOver ? "#E6F4EE" : "#FFFFFF",
            }}
            className="rounded-2xl p-16 text-center cursor-pointer transition-all border-2 border-dashed"
            whileHover={{ borderColor: "#00875A" }}>
            {uploading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-10 h-10 animate-spin" style={{ color: "#00875A" }} />
                <p className="text-sm font-semibold text-gray-600">Uploading your resume…</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                  style={{ background: "#E6F4EE" }}>
                  <Upload className="w-7 h-7" style={{ color: "#00875A" }} />
                </div>
                <div>
                  <p className="font-black text-gray-900">Drop your resume here</p>
                  <p className="text-sm text-gray-400 mt-1">
                    or <span style={{ color: "#00875A" }} className="font-bold">browse files</span> · PDF or TXT · Max 5 MB
                  </p>
                </div>
              </div>
            )}
          </motion.div>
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

        {list.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
            <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3">Uploaded Resumes</p>
            <div className="space-y-2">
              <AnimatePresence>
                {list.map((r, i) => (
                  <motion.div key={r.id}
                    initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                    className="flex items-center gap-4 rounded-2xl px-5 py-4"
                    style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: "#E6F4EE" }}>
                      <FileText className="w-5 h-5" style={{ color: "#00875A" }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 text-sm truncate">{r.filename}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                      </p>
                    </div>
                    <span className="text-xs font-black uppercase px-2.5 py-1 rounded-lg"
                      style={{ background: "#F3F4F6", color: "#6B7280" }}>
                      {r.file_type}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
