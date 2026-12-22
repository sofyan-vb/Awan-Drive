"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { Loader2, Lock, Moon, Sun } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";

export function LoginClient({ isGoogleConfigured }: { isGoogleConfigured: boolean }) {
  const [darkMode, setDarkMode] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("awandrive-theme");
    const isDark = saved === "dark";
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("awandrive-theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  };

  const handleGoogleSignIn = () => {
    if (signingIn) return;
    setSigningIn(true);
    signIn("google", { callbackUrl: "/home" });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f1420] flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] bg-white dark:bg-[#171e2e] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-lg p-7 space-y-5">
        {/* Header: Brand + Theme Toggle */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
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
            <div>
              <div className="text-lg font-bold tracking-tight leading-tight">
                <span className="text-slate-900 dark:text-white">Awan</span>
                <span className="text-[#1a56db] dark:text-blue-400">Drive</span>
              </div>
              <p className="text-xs text-slate-400">awan-drive.vercel.app</p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            title="Ganti Mode Gelap/Terang"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Short Description */}
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {APP_CONFIG.tagline}
        </p>

        {/* Access Approval Notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 px-3.5 py-3 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
          <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span>
            Akses khusus undangan dan persetujuan admin. Pengguna baru dapat mengajukan izin akses setelah masuk.
          </span>
        </div>

        {!isGoogleConfigured && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800 leading-relaxed">
            <strong>Konfigurasi Diperlukan:</strong> Isi{" "}
            <code className="bg-amber-100 px-1 py-0.5 rounded">GOOGLE_CLIENT_ID</code> dan{" "}
            <code className="bg-amber-100 px-1 py-0.5 rounded">GOOGLE_CLIENT_SECRET</code> di{" "}
            <code className="bg-amber-100 px-1 py-0.5 rounded">.env.local</code>.
          </div>
        )}

        {/* Primary Google Sign-In Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={signingIn}
          className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-[#1a56db] hover:bg-blue-700 active:scale-[0.99] transition px-5 py-3 text-sm font-semibold text-white shadow-sm disabled:opacity-70"
        >
          {signingIn ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Menghubungkan ke Google...</span>
            </>
          ) : (
            <>
              <span className="w-5 h-5 rounded-full bg-white text-[#1a56db] font-extrabold text-xs flex items-center justify-center">
                G
              </span>
              <span>Masuk dengan Google</span>
            </>
          )}
        </button>

        {/* Footer */}
        <p className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center text-[11px] text-slate-400 leading-relaxed">
          Dengan masuk, Anda menyetujui{" "}
          <span className="text-[#1a56db] dark:text-blue-400 font-medium">
            Ketentuan Layanan
          </span>{" "}
          dan{" "}
          <span className="text-[#1a56db] dark:text-blue-400 font-medium">
            Kebijakan Privasi
          </span>{" "}
          {APP_CONFIG.name}.
        </p>
      </div>
    </div>
  );
}
