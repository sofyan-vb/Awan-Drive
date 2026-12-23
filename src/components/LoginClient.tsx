"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Loader2, ShieldCheck } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";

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
    <div className="min-h-screen bg-gradient-to-b from-[#9fd1f5] via-[#c7e5fa] to-[#dceffc] relative overflow-hidden flex flex-col items-center justify-between px-4 py-8">
      {/* Sky & Fluffy Cumulus Clouds Background (Matching Reference Image) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Concentric subtle white arc rings */}
        <div className="absolute top-[52%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-white/60" />
        <div className="absolute top-[52%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[760px] h-[760px] rounded-full border border-white/45" />
        <div className="absolute top-[52%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1040px] h-[1040px] rounded-full border border-white/30" />

        {/* Realistic Fluffy Cumulus Clouds SVG Layer */}
        <svg
          className="absolute inset-x-0 bottom-0 w-full h-[68vh] min-h-[420px]"
          viewBox="0 0 1440 620"
          preserveAspectRatio="xMidYMax slice"
          fill="none"
        >
          <defs>
            <filter id="cloudSoft" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="12" />
            </filter>
            <filter id="cloudTexture" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="7" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="34" xChannelSelector="R" yChannelSelector="G" />
              <feGaussianBlur stdDeviation="5" />
            </filter>
            <linearGradient id="cloudLit" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <stop offset="65%" stopColor="#F1F7FD" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#C8DDF0" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="cloudShadow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E6F1FB" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#B4CFE8" stopOpacity="0.65" />
            </linearGradient>
          </defs>

          {/* Distant soft cloud haze */}
          <g filter="url(#cloudSoft)" opacity="0.8">
            <circle cx="150" cy="430" r="140" fill="#FFFFFF" />
            <circle cx="340" cy="390" r="160" fill="#FFFFFF" />
            <circle cx="1100" cy="370" r="170" fill="#FFFFFF" />
            <circle cx="1320" cy="420" r="150" fill="#FFFFFF" />
          </g>

          {/* Mid-layer shaded cumulus undersides */}
          <g filter="url(#cloudTexture)" opacity="0.85">
            <circle cx="90" cy="470" r="130" fill="url(#cloudShadow)" />
            <circle cx="240" cy="430" r="145" fill="url(#cloudShadow)" />
            <circle cx="420" cy="495" r="120" fill="url(#cloudShadow)" />
            <circle cx="720" cy="510" r="155" fill="url(#cloudShadow)" />
            <circle cx="1010" cy="480" r="135" fill="url(#cloudShadow)" />
            <circle cx="1210" cy="420" r="155" fill="url(#cloudShadow)" />
            <circle cx="1370" cy="465" r="130" fill="url(#cloudShadow)" />
          </g>

          {/* Foreground sunlit fluffy white cumulus clouds */}
          <g filter="url(#cloudTexture)">
            {/* Left towering cloud bank */}
            <circle cx="40" cy="510" r="135" fill="url(#cloudLit)" />
            <circle cx="170" cy="455" r="130" fill="url(#cloudLit)" />
            <circle cx="290" cy="515" r="125" fill="url(#cloudLit)" />
            <circle cx="420" cy="555" r="115" fill="url(#cloudLit)" />

            {/* Center low cloud mist */}
            <circle cx="580" cy="575" r="120" fill="url(#cloudLit)" />
            <circle cx="720" cy="555" r="130" fill="url(#cloudLit)" />
            <circle cx="870" cy="575" r="120" fill="url(#cloudLit)" />

            {/* Right towering cloud bank */}
            <circle cx="1030" cy="525" r="125" fill="url(#cloudLit)" />
            <circle cx="1170" cy="465" r="140" fill="url(#cloudLit)" />
            <circle cx="1310" cy="445" r="135" fill="url(#cloudLit)" />
            <circle cx="1420" cy="515" r="130" fill="url(#cloudLit)" />
          </g>

          {/* Solid white bottom cloud floor */}
          <rect x="0" y="565" width="1440" height="70" fill="#FFFFFF" opacity="0.9" filter="url(#cloudSoft)" />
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
