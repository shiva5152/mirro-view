"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/lib/auth-context";
import { auth } from "@/lib/api";
import { Check } from "lucide-react";

export default function RegisterPage() {
  const { register, loginWithToken } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try { await register(form.name, form.email, form.password); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : "Registration failed"); }
    finally { setLoading(false); }
  };

  const fields = [
    { key: "name" as const, label: "Full Name", type: "text", placeholder: "Shiva Shah" },
    { key: "email" as const, label: "Email", type: "email", placeholder: "you@example.com" },
    { key: "password" as const, label: "Password", type: "password", placeholder: "Min 8 characters", min: 8 },
  ];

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
          <h2 className="text-4xl font-black leading-tight mb-4">Your next big role<br />starts here.</h2>
          <p className="text-green-100 leading-relaxed">
            Practice with AI-generated questions tailored to your resume. Get the feedback that moves the needle.
          </p>
        </div>
        <div className="relative">
          <div className="rounded-2xl p-6" style={{ background: "rgba(255,255,255,0.12)" }}>
            <p className="text-sm font-bold mb-4 text-green-100">What you get</p>
            <ul className="space-y-2.5">
              {["Resume-tailored question generation", "Video answer recording & playback", "Technical + communication scoring", "Actionable improvement feedback"].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-green-50">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: "rgba(255,255,255,0.25)" }}>
                    <Check className="w-3 h-3 text-white" />
                  </div>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <Image src="/mirro_logo.png" alt="Mirro" width={32} height={32} className="rounded-lg" />
            <span className="font-black text-gray-900">Mirro</span>
          </div>

          <h1 className="text-3xl font-black text-gray-900 mb-1">Create your account</h1>
          <p className="text-gray-500 text-sm mb-6">Free forever · No credit card required</p>

          {/* Google */}
          <div className="mb-5">
            <GoogleLogin
              onSuccess={async (res) => {
                if (!res.credential) return;
                try {
                  const data = await auth.google(res.credential);
                  loginWithToken(data.token, data.user);
                } catch (err: unknown) {
                  setError(err instanceof Error ? err.message : "Google sign-up failed");
                }
              }}
              onError={() => setError("Google sign-up failed")}
              width="368"
              text="signup_with"
              shape="rectangular"
              size="large"
            />
          </div>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px" style={{ background: "#E5E7EB" }} />
            <span className="text-xs text-gray-400 font-medium">or sign up with email</span>
            <div className="flex-1 h-px" style={{ background: "#E5E7EB" }} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {fields.map((f) => (
              <div key={f.key}>
                <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wide">{f.label}</label>
                <input
                  type={f.type} value={form[f.key]} onChange={set(f.key)}
                  required placeholder={f.placeholder}
                  minLength={f.min}
                  className="w-full text-sm text-gray-900 placeholder-gray-400 rounded-xl px-4 py-3.5 outline-none transition"
                  style={{ background: "#FFFFFF", border: "1.5px solid #E5E7EB" }}
                  onFocus={(e) => e.target.style.borderColor = "#00875A"}
                  onBlur={(e) => e.target.style.borderColor = "#E5E7EB"}
                />
              </div>
            ))}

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
                  Creating account…
                </span>
              ) : "Create free account →"}
            </motion.button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link href="/login" className="font-bold" style={{ color: "#00875A" }}>Sign in</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
