import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { GoogleOAuthProvider } from "@react-oauth/google";
import RouteGuard from "@/components/route-guard";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mirro — Practice Smarter. Get the Offer.",
  description: "AI-powered mock interview platform with real-time feedback, video recording, and detailed performance reports.",
  icons: {
    icon: "/mirro_logo.png",
    apple: "/mirro_logo.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.className} h-full`}>
      <body className="min-h-full" style={{ background: "#F3F4F6", color: "#1A1A1A" }}>
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}>
          <AuthProvider>
            <RouteGuard>{children}</RouteGuard>
          </AuthProvider>
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}
