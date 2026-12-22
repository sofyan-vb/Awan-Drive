export async function sendAccessRequestNotification(params: {
  requesterEmail: string;
  requesterName: string;
}) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const adminEmail = (
    process.env.ADMIN_EMAIL || "sofyanvabregas@gmail.com"
  ).trim();

  if (!apiKey || !adminEmail) return;

  const appUrl = (
    process.env.NEXTAUTH_URL || "https://awan-drive.vercel.app"
  ).replace(/\/+$/, "");

  const subject = `[AwanDrive] Permintaan Akses Baru: ${params.requesterName}`;
  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;">
      <h2 style="margin:0 0 12px;color:#1a56db;font-size:18px;">Permintaan Akses AwanDrive</h2>
      <p style="margin:0 0 16px;color:#334155;font-size:14px;line-height:1.6;">
        Pengguna baru mencoba masuk dengan Google dan menunggu persetujuan Anda:
      </p>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:20px;font-size:13px;color:#0f172a;">
        <div><strong>Nama:</strong> ${params.requesterName}</div>
        <div style="margin-top:4px;"><strong>Email:</strong> ${params.requesterEmail}</div>
      </div>
      <a href="${appUrl}/home" style="display:inline-block;background:#1a56db;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;padding:10px 18px;border-radius:10px;">
        Buka AwanDrive &amp; Tinjau
      </a>
    </div>
  `;

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "AwanDrive <onboarding@resend.dev>",
        to: [adminEmail],
        subject,
        html,
      }),
    });
  } catch (err) {
    console.error("Gagal mengirim email notifikasi akses:", err);
  }
}
