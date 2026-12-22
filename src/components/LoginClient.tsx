"use client";

import { signIn } from "next-auth/react";
import { Cloud, Image as ImageIcon, MessageSquareShare, Send } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";

export function LoginClient({ isGoogleConfigured }: { isGoogleConfigured: boolean }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1649b8] via-[#1a56db] to-[#2563eb] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl bg-white rounded-[28px] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Royal Blue Panel */}
        <div className="bg-[#1a56db] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-white/10" />
          <div className="absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-white/10" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2.5 bg-white/15 px-3.5 py-2 rounded-full text-sm font-semibold mb-8">
              <Cloud className="w-4 h-4" />
              <span>{APP_CONFIG.name}</span>
            </div>

            <h1 className="text-3xl font-bold leading-tight mb-3">
              Cloud Pribadi Modern untuk Semua File Anda.
            </h1>
            <p className="text-blue-100 text-sm leading-relaxed">
              {APP_CONFIG.tagline}
            </p>
          </div>

          <div className="relative z-10 mt-10 space-y-3.5 text-sm text-blue-50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                <ImageIcon className="w-4 h-4" />
              </div>
              <span>Penyimpanan foto lossless &amp; dokumen terstruktur</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                <MessageSquareShare className="w-4 h-4" />
              </div>
              <span>Channel Publik untuk berbagi file layaknya chat</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                <Send className="w-4 h-4" />
              </div>
              <span>Kirim file langsung antar pengguna via email</span>
            </div>
          </div>
        </div>

        {/* Right Login Panel */}
        <div className="p-8 sm:p-10 flex flex-col justify-center bg-white">
          <div className="mb-8">
            <div className="flex items-center gap-2 text-[#1a56db] font-bold text-xl mb-2">
              <svg className="w-9 h-9 shrink-0" viewBox="0 0 87.3 78" fill="none">
                <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5l5.4 9.35z" fill="#0066DA" />
                <path d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5A9.06 9.06 0 0 0 0 53h27.5l16.15-28z" fill="#00AC47" />
                <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.5 7.9 12.3z" fill="#EA4335" />
                <path d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2L43.65 25z" fill="#00832D" />
                <path d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2L59.8 53z" fill="#2684FC" />
                <path d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5L73.4 26.5z" fill="#FFBA00" />
                <circle cx="43.65" cy="43" r="17" fill="#1a56db" stroke="#FFFFFF" strokeWidth="2.5" />
                <path d="M51.8 48.5H36.2a5.5 5.5 0 0 1-.65-10.96 7.2 7.2 0 0 1 13.95 1.72 4.7 4.7 0 0 1 2.3 9.24Z" fill="#FFFFFF" />
              </svg>
              <span>{APP_CONFIG.name}</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Masuk ke Akun Anda</h2>
          </div>

          {!isGoogleConfigured && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 leading-relaxed">
              <strong>Konfigurasi Diperlukan:</strong> Isi{" "}
              <code className="bg-amber-100 px-1 py-0.5 rounded">GOOGLE_CLIENT_ID</code> dan{" "}
              <code className="bg-amber-100 px-1 py-0.5 rounded">GOOGLE_CLIENT_SECRET</code> di{" "}
              <code className="bg-amber-100 px-1 py-0.5 rounded">.env.local</code> agar Google Auth aktif.
            </div>
          )}

          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: "/home" })}
            className="w-full flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-[0.99] transition px-5 py-3.5 text-sm font-semibold text-slate-700 shadow-sm"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Masuk dengan Google</span>
          </button>
        </div>
      </div>
    </div>
  );
}
