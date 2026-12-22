"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { Clock, LogOut, RefreshCw, ShieldAlert } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";

export function AccessPendingClient({
  email,
  name,
  status,
}: {
  email: string;
  name: string;
  status: "pending" | "rejected";
}) {
  const [checking, setChecking] = useState(false);

  const handleRecheck = () => {
    setChecking(true);
    window.location.reload();
  };

  const isRejected = status === "rejected";

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f1420] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-[#171e2e] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-lg p-7 space-y-5 text-center">
        <div
          className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
            isRejected
              ? "bg-rose-50 dark:bg-rose-950/50 text-rose-600"
              : "bg-amber-50 dark:bg-amber-950/50 text-amber-600"
          }`}
        >
          {isRejected ? (
            <ShieldAlert className="w-6 h-6" />
          ) : (
            <Clock className="w-6 h-6" />
          )}
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {isRejected ? "Akses Ditolak" : "Menunggu Persetujuan Admin"}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {isRejected
              ? `Akun ${email} (${name}) belum diizinkan untuk mengakses ${APP_CONFIG.name}. Hubungi admin jika ini adalah kekeliruan.`
              : `Permintaan akses untuk ${email} (${name}) telah tercatat. Anda dapat masuk ke ruang kerja ${APP_CONFIG.name} setelah admin menyetujui akun Anda.`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleRecheck}
            disabled={checking}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1a56db] hover:bg-blue-700 text-white text-xs font-semibold py-2.5 px-4 transition disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checking ? "animate-spin" : ""}`} />
            <span>{checking ? "Memeriksa status..." : "Periksa Status"}</span>
          </button>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold py-2.5 px-4 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
