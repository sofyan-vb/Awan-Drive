# AwanDrive

Aplikasi Cloud Pribadi modern dengan tampilan Google Drive-style (sidebar biru melengkung, Quick Access folder cards, All Files table) yang dilengkapi:
- **Login Wajib Google OAuth 2.0** (NextAuth.js)
- **Drive & Folder Management** (Upload, Download, Folder Baru, Starred, Trash, Pencarian)
- **Channel Publik** (Berbagi file berbasis chat/stream + kode undangan)
- **Kiriman Antar Pengguna** (Kirim file langsung ke email Google pengguna lain)
- **Database SQLite** (`data/awandrive.db` via `node:sqlite`) & penyimpanan file lokal (`uploads/`)

## Cara Menjalankan

1. **Konfigurasi Google OAuth** di [Google Cloud Console](https://console.cloud.google.com/apis/credentials):
   - Buat **OAuth 2.0 Client ID** (Application type: *Web application*).
   - Tambahkan **Authorized redirect URI**:
     `http://localhost:3000/api/auth/callback/google`
   - Salin `Client ID` dan `Client Secret` ke file `.env.local`:
     ```env
     NEXTAUTH_URL=http://localhost:3000
     NEXTAUTH_SECRET=isi-dengan-string-acak-minimal-32-karakter
     GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
     GOOGLE_CLIENT_SECRET=your-client-secret
     ```

2. **Jalankan server development**:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` — pengguna yang belum login akan otomatis diarahkan ke `/login` untuk masuk menggunakan akun Google.
"# Awan-Drive" 
