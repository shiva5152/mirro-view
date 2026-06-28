"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/lib/auth-context";
import { auth } from "@/lib/api";
import { FileText, Video, BarChart3 } from "lucide-react";

export default function LoginPage() {
  const { login, loginWithToken } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try { await login(email, password); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : "Login failed"); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex" style={{ background: "#F3F4F6" }}>
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-115 shrink-0 p-12 text-white relative overflow-hidden"
        style={{ background: "#00875A" }}>
        <div className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "radial-gradient(circle at 30% 70%, white 1px, transparent 1px)", backgroundSize: "36px 36px" }} />
        <div className="relative">
          <div className="flex items-center gap-2.5 mb-16">
            <Image src="/mirro_logo.png" alt="Mirro" width={36} height={36} className="rounded-xl bg-white p-1" />
            <span className="font-black text-xl">Mirro</span>
          </div>
          <h2 className="text-4xl font-black leading-tight mb-4">Master your interview.<br />Get the offer.</h2>
          <p className="text-green-100 text-base leading-relaxed">
            AI-powered mock interviews with real-time feedback tailored to your resume and target role.
          </p>
        </div>
        <div className="relative space-y-3">
          {[
            { Icon: FileText, text: "Resume-aware AI questions" },
            { Icon: Video,    text: "Video recording & analysis" },
            { Icon: BarChart3, text: "Detailed performance reports" },
          ].map((f) => (
            <div key={f.text} className="flex items-center gap-3 rounded-xl px-4 py-3"
              style={{ background: "rgba(255,255,255,0.12)" }}>
              <f.Icon className="w-4 h-4 shrink-0 text-white" />
              <span className="text-sm font-semibold">{f.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <Image src="/mirro_logo.png" alt="Mirro" width={32} height={32} className="rounded-lg" />
            <span className="font-black text-gray-900">Mirro</span>
          </div>

          <h1 className="text-3xl font-black text-gray-900 mb-1">Welcome back</h1>
          <p className="text-gray-500 text-sm mb-6">Sign in to continue your interview prep</p>

          {/* Google */}
          <div className="mb-5">
            <GoogleLogin
              onSuccess={async (res) => {
                if (!res.credential) return;
                try {
                  const data = await auth.google(res.credential);
                  loginWithToken(data.token, data.user);
                } catch (err: unknown) {
                  setError(err instanceof Error ? err.message : "Google sign-in failed");
                }
              }}
              onError={() => setError("Google sign-in failed")}
              width="368"
              text="signin_with"
              shape="rectangular"
              size="large"
            />
          </div>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px" style={{ background: "#E5E7EB" }} />
            <span className="text-xs text-gray-400 font-medium">or sign in with email</span>
            <div className="flex-1 h-px" style={{ background: "#E5E7EB" }} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                placeholder="you@example.com"
                className="w-full text-sm text-gray-900 placeholder-gray-400 rounded-xl px-4 py-3.5 outline-none transition"
                style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}
                onFocus={(e) => e.target.style.borderColor = "#00875A"}
                onBlur={(e) => e.target.style.borderColor = "#E5E7EB"} />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                placeholder="••••••••"
                className="w-full text-sm text-gray-900 placeholder-gray-400 rounded-xl px-4 py-3.5 outline-none transition"
                style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}
                onFocus={(e) => e.target.style.borderColor = "#00875A"}
                onBlur={(e) => e.target.style.borderColor = "#E5E7EB"} />
            </div>

            {error && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="text-sm rounded-xl px-4 py-3 font-medium"
                style={{ background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" }}>
                {error}
              </motion.div>
            )}

            <motion.button type="submit" disabled={loading}
              whileHover={{ scale: 1.02, boxShadow: "0 8px 24px rgba(0,135,90,0.35)" }}
              whileTap={{ scale: 0.98 }}
              className="w-full font-bold text-white py-4 rounded-xl disabled:opacity-60 text-sm transition-all"
              style={{ background: "#00875A", boxShadow: "0 4px 12px rgba(0,135,90,0.25)" }}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Signing in…
                </span>
              ) : "Sign in →"}
            </motion.button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            No account?{" "}
            <Link href="/register" className="font-bold transition" style={{ color: "#00875A" }}>
              Create one free
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
