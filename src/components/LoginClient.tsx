"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Loader2, ShieldCheck } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";

function GoogleDrivePlainLogo({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 87.3 78" fill="none">
      <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5l5.4 9.35z" fill="#0066DA" />
      <path d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5A9.06 9.06 0 0 0 0 53h27.5l16.15-28z" fill="#00AC47" />
      <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.5 7.9 12.3z" fill="#EA4335" />
      <path d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2L43.65 25z" fill="#00832D" />
      <path d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2L59.8 53z" fill="#2684FC" />
      <path d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5L73.4 26.5z" fill="#FFBA00" />
    </svg>
  );
}

function AwanDriveLogo({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 87.3 78" fill="none">
      <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5l5.4 9.35z" fill="#0066DA" />
      <path d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5A9.06 9.06 0 0 0 0 53h27.5l16.15-28z" fill="#00AC47" />
      <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.5 7.9 12.3z" fill="#EA4335" />
      <path d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2L43.65 25z" fill="#00832D" />
      <path d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2L59.8 53z" fill="#2684FC" />
      <path d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5L73.4 26.5z" fill="#FFBA00" />
      <circle cx="43.65" cy="43" r="17" fill="#1a56db" stroke="#FFFFFF" strokeWidth="2.5" />
      <path d="M51.8 48.5H36.2a5.5 5.5 0 0 1-.65-10.96 7.2 7.2 0 0 1 13.95 1.72 4.7 4.7 0 0 1 2.3 9.24Z" fill="#FFFFFF" />
    </svg>
  );
}

export function LoginClient({ isGoogleConfigured }: { isGoogleConfigured: boolean }) {
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = () => {
    if (signingIn) return;
    setSigningIn(true);
    signIn("google", { callbackUrl: "/home" });
  };

  return (
    <div className="min-h-screen bg-[#f9fbff] relative overflow-hidden flex flex-col items-center justify-between px-4 py-8">
      {/* Decorative Background Illustrations (AwanDrive Theme) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Top-left soft geometric burst */}
        <svg className="absolute -top-12 -left-10 w-64 h-64 text-slate-200/55" viewBox="0 0 200 200" fill="currentColor">
          <path d="M100 0l22 52 54-16-24 50 48 28-52 20 14 54-50-24-28 48-20-52-54 14 24-50L0 86l52-20L38 12l50 24L100 0z" />
        </svg>

        {/* Top-right soft starburst */}
        <svg className="absolute top-6 -right-12 w-56 h-56 text-slate-200/50" viewBox="0 0 200 200" fill="currentColor">
          <path d="M100 5l15 48 45-25-18 47 50 12-43 26 32 40-50-8-2 50-32-38-36 35 8-50-48 4 36-35-38-32 50-2-6-50 40 32L100 5z" />
        </svg>

        {/* Bottom-left soft sparkle */}
        <svg className="hidden sm:block absolute bottom-20 left-24 w-12 h-12 text-slate-200/80" viewBox="0 0 48 48" fill="currentColor">
          <path d="M24 0l5 19 19 5-19 5-5 19-5-19-19-5 19-5 5-19z" />
        </svg>

        {/* Left floating AwanDrive Logo & Cloud Ring */}
        <div className="hidden md:flex absolute left-[7%] lg:left-[12%] top-[44%] -translate-y-1/2 items-center justify-center">
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg className="absolute inset-0 w-full h-full -rotate-12" viewBox="0 0 120 120" fill="none">
              <ellipse cx="60" cy="60" rx="52" ry="18" stroke="#1a56db" strokeOpacity="0.28" strokeWidth="2.5" strokeDasharray="6 4" />
            </svg>
            <div className="w-16 h-16 rounded-2xl bg-white shadow-[0_10px_30px_rgba(26,86,219,0.12)] border border-blue-100/80 flex items-center justify-center">
              <GoogleDrivePlainLogo className="w-10 h-10" />
            </div>
          </div>
        </div>

        {/* Right green accent sparkle */}
        <svg className="hidden sm:block absolute right-[12%] top-[30%] w-8 h-8 text-emerald-500/80" viewBox="0 0 48 48" fill="currentColor">
          <path d="M24 2l5.5 16.5L46 24l-16.5 5.5L24 46l-5.5-16.5L2 24l16.5-5.5L24 2z" />
        </svg>

        {/* Right floating File Transfer Illustration */}
        <div className="hidden md:block absolute right-[6%] lg:right-[11%] top-[54%] -translate-y-1/2">
          <svg className="w-44 h-36" viewBox="0 0 190 150" fill="none">
            {/* Curved transfer path */}
            <path
              d="M28 96 C62 118, 108 112, 134 68"
              stroke="#1a56db"
              strokeOpacity="0.35"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="5 5"
            />
            <path d="M127 68l9-3-2 9" stroke="#1a56db" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

            {/* Source File Card (PDF) */}
            <g transform="translate(10, 42) rotate(-8)">
              <rect width="46" height="56" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
              <rect x="7" y="10" width="22" height="9" rx="3" fill="#e11d48" />
              <text x="18" y="16.8" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800">PDF</text>
              <line x1="9" y1="28" x2="36" y2="28" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="9" y1="36" x2="30" y2="36" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="9" y1="44" x2="24" y2="44" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
            </g>

            {/* Target Folder / Cloud Card */}
            <g transform="translate(118, 16) rotate(6)">
              <path d="M4 10a4 4 0 0 1 4-4h14l5 5h23a4 4 0 0 1 4 4v29a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V10Z" fill="#fcd34d" stroke="#f59e0b" strokeWidth="1.4" />
              <rect x="11" y="21" width="32" height="18" rx="4" fill="#FFFFFF" fillOpacity="0.85" />
              <path d="M27 25v8m0-8-3 3m3-3 3 3" stroke="#1a56db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </svg>
        </div>

        {/* Bottom-right soft shape */}
        <svg className="absolute -bottom-16 -right-10 w-64 h-64 text-slate-200/45" viewBox="0 0 200 200" fill="currentColor">
          <path d="M100 0l22 52 54-16-24 50 48 28-52 20 14 54-50-24-28 48-20-52-54 14 24-50L0 86l52-20L38 12l50 24L100 0z" />
        </svg>
      </div>

      {/* Top Brand Header (Like Scholarly Reference) */}
      <div className="relative z-10 flex items-center gap-2.5 pt-2">
        <AwanDriveLogo className="w-7 h-7 shrink-0" />
        <span className="text-lg font-bold tracking-tight text-slate-900">
          {APP_CONFIG.name}
        </span>
      </div>

      {/* Centered Login Card (Google Login Button Unchanged) */}
      <div className="relative z-10 w-full max-w-[380px] bg-white rounded-2xl shadow-[0_18px_50px_rgba(15,23,42,0.08)] border border-slate-100 p-8 text-center space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Masuk
          </h1>
          <p className="text-xs text-slate-400">
            Masuk dengan akun Google untuk mengakses Drive Anda.
          </p>
        </div>

        {!isGoogleConfigured && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800 text-left leading-relaxed">
            <strong>Konfigurasi Diperlukan:</strong> Isi{" "}
            <code className="bg-amber-100 px-1 py-0.5 rounded">GOOGLE_CLIENT_ID</code> dan{" "}
            <code className="bg-amber-100 px-1 py-0.5 rounded">GOOGLE_CLIENT_SECRET</code> di{" "}
            <code className="bg-amber-100 px-1 py-0.5 rounded">.env.local</code>.
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={signingIn}
          className="w-full flex items-center justify-center gap-3 rounded-full border border-slate-200 bg-white hover:bg-blue-50/60 hover:border-[#1a56db]/40 active:scale-[0.99] transition px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm disabled:opacity-70"
        >
          {signingIn ? (
            <>
              <Loader2 className="w-4 h-4 text-[#1a56db] animate-spin" />
              <span className="text-[#1a56db]">Menghubungkan ke Google...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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
            </>
          )}
        </button>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 leading-none">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1a56db] shrink-0" />
          <span>Akses pengguna baru perlu persetujuan admin.</span>
        </div>
      </div>

      {/* Bottom Footer */}
      <p className="relative z-10 text-[11px] text-slate-400 text-center pb-1">
        &copy; {new Date().getFullYear()} {APP_CONFIG.name} &bull; Drive Pribadi &amp; Transfer File
      </p>
    </div>
  );
}
