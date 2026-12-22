"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import {
  Bell,
  CheckCircle2,
  Clock,
  CloudUpload,
  Compass,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  Hash,
  HelpCircle,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  LogOut,
  Menu,
  MessageSquareShare,
  Moon,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Star,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { formatBytes, formatDate } from "@/lib/format";

export type NavTab =
  | "drive"
  | "channels"
  | "transfers"
  | "recent"
  | "photos"
  | "starred"
  | "trash";

interface UserInfo {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  role?: string;
  quota_bytes: number;
  used_bytes: number;
}

interface AccessUserItem {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  role: string;
  access_status: "pending" | "approved" | "rejected";
  created_at: string;
}

interface SharedUserInfo {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
}

interface FolderItem {
  id: string;
  name: string;
  shared_count: number;
  is_starred: number;
  updated_at: string;
  shared_users?: SharedUserInfo[];
}

interface FileItem {
  id: string;
  folder_id: string | null;
  name: string;
  mime_type: string;
  size_bytes: number;
  category: "document" | "spreadsheet" | "pdf" | "photo" | "other";
  is_starred: number;
  is_trashed: number;
  is_lossless: number;
  share_token: string | null;
  created_at?: string;
  updated_at: string;
}

interface ChannelItem {
  id: string;
  name: string;
  description: string | null;
  invite_code: string;
}

interface ChannelMessage {
  id: string;
  user_name: string;
  content: string;
  file_id: string | null;
  file_name: string | null;
  file_size: number | null;
  created_at: string;
}

interface TransferItem {
  id: string;
  sender_email: string;
  recipient_email: string;
  file_name: string;
  file_size: number;
  note: string;
  status: "pending" | "accepted" | "declined" | "expired";
  expires_at?: string | null;
  created_at: string;
}

const DEMO_AVATARS = [
  "bg-amber-400 text-amber-950",
  "bg-rose-400 text-white",
  "bg-emerald-400 text-emerald-950",
  "bg-sky-400 text-sky-950",
  "bg-violet-400 text-white",
];

function FileTypeIcon({
  category,
  mimeType,
  name,
}: {
  category: FileItem["category"];
  mimeType?: string;
  name?: string;
}) {
  const extMatch = (name ?? "").toLowerCase().match(/\.([a-z0-9]{1,5})$/);
  const ext = extMatch ? extMatch[1] : "";

  type StyleSpec = {
    label: string;
    color: string;
    foldColor: string;
    glyph: "pdf" | "doc" | "sheet" | "ppt" | "image" | "png" | "zip" | "audio" | "video" | "code" | "gear";
  };

  const extMap: Record<string, StyleSpec> = {
    pdf: { label: "PDF", color: "#e11d48", foldColor: "#9f1239", glyph: "pdf" },
    doc: { label: "DOC", color: "#0284c7", foldColor: "#075985", glyph: "doc" },
    docx: { label: "DOC", color: "#0284c7", foldColor: "#075985", glyph: "doc" },
    txt: { label: "TXT", color: "#0ea5e9", foldColor: "#0369a1", glyph: "doc" },
    md: { label: "MD", color: "#0ea5e9", foldColor: "#0369a1", glyph: "doc" },
    xls: { label: "XLS", color: "#65a30d", foldColor: "#3f6212", glyph: "sheet" },
    xlsx: { label: "XLS", color: "#65a30d", foldColor: "#3f6212", glyph: "sheet" },
    csv: { label: "CSV", color: "#65a30d", foldColor: "#3f6212", glyph: "sheet" },
    ppt: { label: "PPT", color: "#0d9488", foldColor: "#115e59", glyph: "ppt" },
    pptx: { label: "PPT", color: "#0d9488", foldColor: "#115e59", glyph: "ppt" },
    jpg: { label: "JPG", color: "#65a30d", foldColor: "#3f6212", glyph: "image" },
    jpeg: { label: "JPG", color: "#65a30d", foldColor: "#3f6212", glyph: "image" },
    png: { label: "PNG", color: "#f97316", foldColor: "#c2410c", glyph: "png" },
    gif: { label: "GIF", color: "#7c3aed", foldColor: "#5b21b6", glyph: "image" },
    svg: { label: "SVG", color: "#f97316", foldColor: "#c2410c", glyph: "code" },
    webp: { label: "WEBP", color: "#f59e0b", foldColor: "#b45309", glyph: "image" },
    raw: { label: "RAW", color: "#e11d48", foldColor: "#9f1239", glyph: "image" },
    zip: { label: "ZIP", color: "#db2777", foldColor: "#9d174d", glyph: "zip" },
    rar: { label: "RAR", color: "#db2777", foldColor: "#9d174d", glyph: "zip" },
    "7z": { label: "7Z", color: "#db2777", foldColor: "#9d174d", glyph: "zip" },
    mp3: { label: "MP3", color: "#ec4899", foldColor: "#9d174d", glyph: "audio" },
    wav: { label: "WAV", color: "#7c3aed", foldColor: "#5b21b6", glyph: "audio" },
    ogg: { label: "OGG", color: "#ec4899", foldColor: "#9d174d", glyph: "audio" },
    m4a: { label: "M4A", color: "#ec4899", foldColor: "#9d174d", glyph: "audio" },
    mp4: { label: "MP4", color: "#7c3aed", foldColor: "#5b21b6", glyph: "video" },
    mov: { label: "MOV", color: "#7c3aed", foldColor: "#5b21b6", glyph: "video" },
    avi: { label: "AVI", color: "#db2777", foldColor: "#9d174d", glyph: "video" },
    mkv: { label: "MKV", color: "#7c3aed", foldColor: "#5b21b6", glyph: "video" },
    js: { label: "JS", color: "#0d9488", foldColor: "#115e59", glyph: "code" },
    ts: { label: "TS", color: "#0284c7", foldColor: "#075985", glyph: "code" },
    html: { label: "HTML", color: "#0ea5e9", foldColor: "#0369a1", glyph: "code" },
    css: { label: "CSS", color: "#f59e0b", foldColor: "#b45309", glyph: "code" },
    php: { label: "PHP", color: "#f59e0b", foldColor: "#b45309", glyph: "code" },
    json: { label: "JSON", color: "#0d9488", foldColor: "#115e59", glyph: "code" },
    exe: { label: "EXE", color: "#f59e0b", foldColor: "#b45309", glyph: "gear" },
    dll: { label: "DLL", color: "#e11d48", foldColor: "#9f1239", glyph: "gear" },
  };

  let spec: StyleSpec | undefined = ext ? extMap[ext] : undefined;
  if (!spec) {
    if (category === "pdf" || mimeType === "application/pdf") {
      spec = extMap.pdf;
    } else if (category === "spreadsheet") {
      spec = extMap.xls;
    } else if (category === "photo" || mimeType?.startsWith("image/")) {
      spec = extMap.jpg;
    } else if (mimeType?.startsWith("video/")) {
      spec = extMap.mp4;
    } else if (mimeType?.startsWith("audio/")) {
      spec = extMap.mp3;
    } else if (category === "document") {
      spec = extMap.doc;
    } else {
      spec = {
        label: ext ? ext.toUpperCase().slice(0, 4) : "FILE",
        color: "#475569",
        foldColor: "#1e293b",
        glyph: "doc",
      };
    }
  }

  return (
    <svg
      className="w-7 h-8 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.08)]"
      viewBox="0 0 32 36"
      fill="none"
      aria-label={spec.label}
    >
      {/* Folded paper sheet */}
      <path
        d="M5 2h15l8 8v23a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1.2"
      />
      {/* Top-right corner fold */}
      <path d="M20 2v6a2 2 0 0 0 2 2h6L20 2Z" fill="#E2E8F0" />

      {/* Ribbon fold shadow */}
      <path d="M1 12.5L3 14.5V12.5H1Z" fill={spec.foldColor} />
      {/* Colored top-left format ribbon */}
      <rect x="1" y="5.5" width="16.5" height="7.5" rx="1.5" fill={spec.color} />
      <text
        x="9.25"
        y="10.7"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={spec.label.length >= 4 ? "4.6" : "5.2"}
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {spec.label}
      </text>

      {/* Center format glyph */}
      {spec.glyph === "pdf" && (
        <path
          d="M15.5 17.5c-.8 3-2.3 5.5-4.5 7.5 2.5-.6 5-.6 8 0-1.6-2-2.6-4.5-3.5-7.5Zm-3 5.2c1.8 1.2 3.6 1.2 6 0"
          stroke={spec.color}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {spec.glyph === "doc" && (
        <g stroke={spec.color} strokeWidth="1.6" strokeLinecap="round">
          <line x1="9" y1="18.5" x2="22" y2="18.5" />
          <line x1="9" y1="22" x2="22" y2="22" />
          <line x1="9" y1="25.5" x2="17" y2="25.5" />
        </g>
      )}
      {spec.glyph === "sheet" && (
        <g stroke={spec.color} strokeWidth="1.3">
          <rect x="9" y="18" width="13" height="9" rx="1" />
          <line x1="9" y1="21" x2="22" y2="21" />
          <line x1="9" y1="24" x2="22" y2="24" />
          <line x1="15.5" y1="18" x2="15.5" y2="27" />
        </g>
      )}
      {spec.glyph === "ppt" && (
        <g fill={spec.color}>
          <path d="M15.5 18a4.8 4.8 0 1 0 4.8 4.8h-4.8V18Z" />
          <path d="M16.8 16.8v4.5h4.5a4.5 4.5 0 0 0-4.5-4.5Z" opacity="0.7" />
        </g>
      )}
      {spec.glyph === "image" && (
        <g>
          <rect x="9" y="18" width="13" height="9.5" rx="1.2" stroke={spec.color} strokeWidth="1.4" />
          <path d="M10.5 26l3.2-3.8 2.2 2.4 2.4-3 2.7 4.4h-10.5Z" fill={spec.color} />
          <circle cx="13" cy="20.6" r="1" fill={spec.color} />
        </g>
      )}
      {spec.glyph === "png" && (
        <g fill={spec.color}>
          <rect x="10" y="18.5" width="3" height="3" />
          <rect x="16" y="18.5" width="3" height="3" />
          <rect x="13" y="21.5" width="3" height="3" />
          <rect x="10" y="24.5" width="3" height="3" />
          <rect x="16" y="24.5" width="3" height="3" />
        </g>
      )}
      {spec.glyph === "zip" && (
        <g fill={spec.color}>
          <rect x="14" y="17.5" width="3" height="1.8" rx="0.5" />
          <rect x="14" y="20.2" width="3" height="1.8" rx="0.5" />
          <rect x="14" y="23" width="3" height="4.5" rx="1" />
        </g>
      )}
      {spec.glyph === "audio" && (
        <g fill={spec.color}>
          <circle cx="12.5" cy="26" r="2" />
          <circle cx="19" cy="24.5" r="2" />
          <path d="M14 26v-7l6.5-1.5v7" stroke={spec.color} strokeWidth="1.6" fill="none" />
        </g>
      )}
      {spec.glyph === "video" && (
        <g>
          <circle cx="15.5" cy="22.8" r="5" stroke={spec.color} strokeWidth="1.5" />
          <path d="M14 20.5l4 2.3-4 2.3v-4.6Z" fill={spec.color} />
        </g>
      )}
      {spec.glyph === "code" && (
        <text
          x="15.5"
          y="25.5"
          textAnchor="middle"
          fill={spec.color}
          fontSize="8.5"
          fontWeight="800"
          fontFamily="monospace"
        >
          {"</>"}
        </text>
      )}
      {spec.glyph === "gear" && (
        <circle cx="15.5" cy="22.8" r="3.6" stroke={spec.color} strokeWidth="2.2" strokeDasharray="2 1.4" />
      )}
    </svg>
  );
}

export function DriveApp({ initialTab = "drive" }: { initialTab?: NavTab }) {
  const [activeTab, setActiveTab] = useState<NavTab>(initialTab);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [photoBytes, setPhotoBytes] = useState(0);
  const [pendingTransfers, setPendingTransfers] = useState(0);

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [activeFolder, setActiveFolder] = useState<FolderItem | null>(null);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [typeFilter, setTypeFilter] = useState<
    "all" | "photo" | "document" | "video" | "audio" | "starred"
  >("all");
  const [sortBy, setSortBy] = useState<"updated" | "name" | "size">("updated");
  const [darkMode, setDarkMode] = useState(false);
  const [lang, setLang] = useState<"id" | "en">("id");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Modals
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [uploadMenuOpen, setUploadMenuOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadTasks, setUploadTasks] = useState<
    Array<{
      id: string;
      name: string;
      loaded: number;
      total: number;
      chunk: number;
      totalChunks: number;
      status: "uploading" | "done" | "error";
    }>
  >([]);
  const [uploadPanelMinimized, setUploadPanelMinimized] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const transferFileInputRef = useRef<HTMLInputElement>(null);
  const [pendingTransferLocalFile, setPendingTransferLocalFile] = useState<File | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<FileItem | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameFolderTarget, setRenameFolderTarget] = useState<FolderItem | null>(null);
  const [renameFolderValue, setRenameFolderValue] = useState("");
  const [shareFolderTarget, setShareFolderTarget] = useState<FolderItem | null>(null);
  const [shareFolderEmail, setShareFolderEmail] = useState("");
  const [shareFolderSuggestOpen, setShareFolderSuggestOpen] = useState(false);
  const [openFolderMenuId, setOpenFolderMenuId] = useState<string | null>(null);
  const [moveTarget, setMoveTarget] = useState<FileItem | null>(null);
  const [moveFolderId, setMoveFolderId] = useState<string>("");
  const [confirmPermanentDelete, setConfirmPermanentDelete] = useState<{
    type: "file" | "folder";
    id: string;
    name: string;
  } | null>(null);
  const [sendToChannelFile, setSendToChannelFile] = useState<FileItem | null>(null);
  const [sendToChannelId, setSendToChannelId] = useState<string>("");
  const [sendToChannelNote, setSendToChannelNote] = useState<string>("");
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [loadingCore, setLoadingCore] = useState(true);
  const [initializing, setInitializing] = useState(true);
  const [initStep, setInitStep] = useState("Menyinkronkan Drive Anda...");
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [loadingTransfers, setLoadingTransfers] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [accessRequestsOpen, setAccessRequestsOpen] = useState(false);
  const [accessRequests, setAccessRequests] = useState<AccessUserItem[]>([]);
  const [pendingAccessCount, setPendingAccessCount] = useState(0);
  const [loadingAccessRequests, setLoadingAccessRequests] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Channels state
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [activeChannel, setActiveChannel] = useState<ChannelItem | null>(null);
  const [channelMessages, setChannelMessages] = useState<ChannelMessage[]>([]);
  const [channelMsgText, setChannelMsgText] = useState("");
  const [channelAttachId, setChannelAttachId] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelDesc, setNewChannelDesc] = useState("");
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [inviteEmailsText, setInviteEmailsText] = useState("");
  const [inviteEmailSuggestOpen, setInviteEmailSuggestOpen] = useState(false);
  const [allowMemberPost, setAllowMemberPost] = useState(true);
  const [availableUsers, setAvailableUsers] = useState<
    Array<{ id: string; name: string; email: string }>
  >([]);
  const [joinCode, setJoinCode] = useState("");
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [joinChannelOpen, setJoinChannelOpen] = useState(false);

  // Transfers state
  const [incomingTransfers, setIncomingTransfers] = useState<TransferItem[]>([]);
  const [outgoingTransfers, setOutgoingTransfers] = useState<TransferItem[]>([]);
  const [transferEmail, setTransferEmail] = useState("");
  const [transferEmailSuggestOpen, setTransferEmailSuggestOpen] = useState(false);
  const [transferFileId, setTransferFileId] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [transferExpiresInHours, setTransferExpiresInHours] = useState("24");
  const [sendingTransfer, setSendingTransfer] = useState(false);
  const [transferSubTab, setTransferSubTab] = useState<"incoming" | "outgoing">("incoming");
  const [sendTransferOpen, setSendTransferOpen] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("awandrive-theme");
    const isDark = saved === "dark";
    setDarkMode(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    const savedLang = localStorage.getItem("awandrive-lang");
    if (savedLang === "en" || savedLang === "id") {
      setLang(savedLang);
    }
  }, []);

  useEffect(() => {
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenuId(null);
        setOpenFolderMenuId(null);
        setUploadMenuOpen(false);
        setNotificationsOpen(false);
        setHelpOpen(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("awandrive-theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  };

  const toggleLang = () => {
    const next = lang === "id" ? "en" : "id";
    setLang(next);
    localStorage.setItem("awandrive-lang", next);
  };

  const t = useCallback(
    (idText: string, enText: string) => (lang === "id" ? idText : enText),
    [lang]
  );

  const folderDisplayName = useCallback(
    (name: string) => {
      const mapId: Record<string, string> = {
        "Design Files": "Berkas Desain",
        "Google Photos": "Foto Google",
        "Training Materials": "Materi Pelatihan",
      };
      const mapEn: Record<string, string> = {
        "Berkas Desain": "Design Files",
        "Foto Google": "Google Photos",
        "Materi Pelatihan": "Training Materials",
      };
      return lang === "id" ? (mapId[name] ?? name) : (mapEn[name] ?? name);
    },
    [lang]
  );

  const fetchCoreData = useCallback(async () => {
    setLoadingCore(true);
    try {
      const scope =
        activeTab === "trash"
          ? "trash"
          : activeTab === "photos"
            ? "photos"
            : activeTab === "starred"
              ? "starred"
              : activeTab === "recent"
                ? "recent"
                : "all";

      const params = new URLSearchParams({ scope });
      if (activeFolder && activeTab === "drive") params.set("folderId", activeFolder.id);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());

      const [meRes, foldersRes, filesRes] = await Promise.all([
        fetch("/api/me"),
        fetch(activeTab === "trash" ? "/api/folders?trashed=1" : "/api/folders"),
        fetch(`/api/files?${params.toString()}`),
      ]);

      setInitStep("Menyiapkan profil, folder, dan daftar file...");
      if (meRes.ok) {
        const meData = await meRes.json();
        setUser(meData.user);
        setPhotoBytes(meData.photoBytes ?? 0);
        setPendingTransfers(meData.pendingTransfers ?? 0);
        if (meData.user?.role === "admin") {
          fetch("/api/access-requests")
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (d) {
                setAccessRequests(d.users ?? []);
                setPendingAccessCount(d.pendingCount ?? 0);
              }
            })
            .catch(() => {});
        }
      }
      if (foldersRes.ok) {
        const fData = await foldersRes.json();
        setFolders(fData.folders ?? []);
      }
      if (filesRes.ok) {
        const fiData = await filesRes.json();
        setFiles(fiData.files ?? []);
      }
    } finally {
      setLoadingCore(false);
      setInitializing(false);
    }
  }, [activeTab, activeFolder, searchQuery]);

  const fetchChannels = useCallback(async (channelId?: string) => {
    setLoadingChannels(true);
    try {
      const url = channelId
        ? `/api/channels?channelId=${encodeURIComponent(channelId)}`
        : "/api/channels";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setChannels(data.channels ?? []);
        setChannelMessages(data.messages ?? []);
        setAvailableUsers(data.users ?? []);
        if (data.channels?.length > 0) {
          setSendToChannelId((prev) => prev || data.channels[0].id);
        }
        if (!channelId && data.channels?.length > 0) {
          setActiveChannel((prev) => prev ?? data.channels[0]);
        }
      }
    } finally {
      setLoadingChannels(false);
    }
  }, []);

  const fetchTransfers = useCallback(async () => {
    setLoadingTransfers(true);
    try {
      const res = await fetch("/api/transfers");
      if (res.ok) {
        const data = await res.json();
        setIncomingTransfers(data.incoming ?? []);
        setOutgoingTransfers(data.outgoing ?? []);
      }
    } finally {
      setLoadingTransfers(false);
    }
  }, []);

  useEffect(() => {
    fetchCoreData();
    fetchChannels();
  }, [fetchCoreData, fetchChannels]);

  useEffect(() => {
    if (previewFile) {
      const isInlinePreviewable =
        previewFile.category === "photo" ||
        previewFile.mime_type === "application/pdf" ||
        previewFile.name.toLowerCase().endsWith(".pdf") ||
        previewFile.mime_type.startsWith("video/") ||
        previewFile.mime_type.startsWith("audio/") ||
        previewFile.mime_type.startsWith("text/") ||
        /\.(txt|md|json|csv|xml|log|js|ts|tsx|css|html)$/i.test(previewFile.name);
      setPreviewLoading(isInlinePreviewable);
    } else {
      setPreviewLoading(false);
    }
  }, [previewFile]);

  useEffect(() => {
    if (activeTab === "channels") {
      fetchChannels(activeChannel?.id);
    } else if (activeTab === "transfers") {
      fetchTransfers();
    }
  }, [activeTab, activeChannel?.id, fetchChannels, fetchTransfers]);

  const uploadChunk = (
    blob: Blob,
    fileName: string,
    mimeType: string,
    uploadId: string,
    chunkIndex: number,
    totalChunks: number,
    baseLoaded: number,
    taskId: string,
    folderId?: string
  ) =>
    new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      const fd = new FormData();
      fd.append("file", blob, fileName);
      fd.append("fileName", fileName);
      fd.append("mimeType", mimeType || "application/octet-stream");
      fd.append("uploadId", uploadId);
      fd.append("chunkIndex", String(chunkIndex));
      fd.append("totalChunks", String(totalChunks));
      if (folderId) fd.append("folderId", folderId);

      xhr.upload.onprogress = (ev) => {
        if (!ev.lengthComputable) return;
        const currentLoaded = baseLoaded + ev.loaded;
        setUploadTasks((prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, loaded: Math.min(t.total, currentLoaded) } : t
          )
        );
      };

      xhr.onload = () => {
        const ok = xhr.status >= 200 && xhr.status < 300;
        if (!ok) {
          setUploadTasks((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, status: "error" } : t))
          );
        }
        resolve(ok);
      };

      xhr.onerror = () => {
        setUploadTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, status: "error" } : t))
        );
        resolve(false);
      };

      xhr.open("POST", "/api/files");
      xhr.send(fd);
    });

  const uploadSingleFileWithProgress = async (
    file: File,
    taskId: string,
    folderId?: string
  ) => {
    const CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB per chunk (atomic for <= 4 MB files)
    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
    const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const start = chunkIndex * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const blob = file.slice(start, end);

      setUploadTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? { ...t, chunk: chunkIndex + 1, totalChunks } : t
        )
      );

      const ok = await uploadChunk(
        blob,
        file.name,
        file.type,
        uploadId,
        chunkIndex,
        totalChunks,
        start,
        taskId,
        folderId
      );
      if (!ok) return false;

      setUploadTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                loaded: end,
                chunk: chunkIndex + 1,
                status: chunkIndex === totalChunks - 1 ? "done" : "uploading",
              }
            : t
        )
      );
    }
    return true;
  };

  const uploadFileList = async (selected: FileList | File[] | null) => {
    const filesToUpload = selected ? Array.from(selected) : [];
    if (filesToUpload.length === 0) return;

    const CHUNK_SIZE = 4 * 1024 * 1024;
    const newTasks = filesToUpload.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      name: file.name,
      loaded: 0,
      total: file.size,
      chunk: 0,
      totalChunks: Math.max(1, Math.ceil(file.size / CHUNK_SIZE)),
      status: "uploading" as const,
    }));

    setUploadPanelMinimized(false);
    setUploadTasks((prev) => [...newTasks, ...prev].slice(0, 10));
    setUploading(true);
    setUploadMenuOpen(false);

    try {
      let successCount = 0;
      let failCount = 0;
      for (let i = 0; i < filesToUpload.length; i++) {
        const ok = await uploadSingleFileWithProgress(
          filesToUpload[i],
          newTasks[i].id,
          activeFolder?.id
        );
        if (ok) {
          successCount++;
          await fetchCoreData();
        } else {
          failCount++;
        }
      }
      if (failCount > 0) {
        showToast(`${failCount} file gagal diunggah`);
      } else if (successCount > 0) {
        showToast(`${successCount} file berhasil diunggah`);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleUploadFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    void uploadFileList(picked);
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const res = await fetch("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newFolderName.trim() }),
    });
    if (res.ok) {
      setNewFolderName("");
      setNewFolderOpen(false);
      showToast("Folder baru berhasil dibuat");
      fetchCoreData();
    }
  };

  const toggleFileStar = async (file: FileItem) => {
    await fetch("/api/files", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: file.id, is_starred: file.is_starred !== 1 }),
    });
    setOpenMenuId(null);
    fetchCoreData();
  };

  const toggleFileTrash = async (file: FileItem, trash: boolean) => {
    await fetch("/api/files", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: file.id, is_trashed: trash }),
    });
    setOpenMenuId(null);
    showToast(trash ? "Dipindahkan ke Sampah" : "File dipulihkan");
    fetchCoreData();
  };

  const deleteFilePermanent = async (file: FileItem) => {
    await fetch(`/api/files?id=${encodeURIComponent(file.id)}`, { method: "DELETE" });
    setOpenMenuId(null);
    showToast("File dihapus permanen");
    fetchCoreData();
  };

  const handleEmptyTrash = async () => {
    for (const file of files) {
      await fetch(`/api/files?id=${encodeURIComponent(file.id)}`, { method: "DELETE" });
    }
    for (const folder of folders) {
      await fetch(`/api/folders?id=${encodeURIComponent(folder.id)}`, { method: "DELETE" });
    }
    showToast("Sampah berhasil dikosongkan");
    fetchCoreData();
  };

  const restoreFolder = async (folder: FolderItem) => {
    await fetch("/api/folders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: folder.id, is_trashed: false }),
    });
    showToast(`Folder "${folderDisplayName(folder.name)}" dipulihkan`);
    fetchCoreData();
  };

  const deleteFolderPermanent = async (folder: FolderItem) => {
    await fetch(`/api/folders?id=${encodeURIComponent(folder.id)}`, { method: "DELETE" });
    showToast(`Folder "${folderDisplayName(folder.name)}" dihapus permanen`);
    fetchCoreData();
  };

  const toggleFolderStar = async (folder: FolderItem) => {
    await fetch("/api/folders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: folder.id, is_starred: folder.is_starred !== 1 }),
    });
    setOpenFolderMenuId(null);
    fetchCoreData();
  };

  const trashFolder = async (folder: FolderItem) => {
    await fetch("/api/folders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: folder.id, is_trashed: true }),
    });
    setOpenFolderMenuId(null);
    if (activeFolder?.id === folder.id) setActiveFolder(null);
    showToast(`Folder "${folder.name}" dipindahkan ke Sampah`);
    fetchCoreData();
  };

  const handleRenameFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameFolderTarget || !renameFolderValue.trim()) return;
    const res = await fetch("/api/folders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: renameFolderTarget.id,
        name: renameFolderValue.trim(),
      }),
    });
    if (res.ok) {
      setRenameFolderTarget(null);
      setRenameFolderValue("");
      showToast("Nama folder berhasil diubah");
      fetchCoreData();
    }
  };

  const handleShareFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareFolderTarget || !shareFolderEmail.trim()) return;
    const res = await fetch("/api/folders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: shareFolderTarget.id,
        shareEmail: shareFolderEmail.trim(),
      }),
    });
    if (res.ok) {
      setShareFolderEmail("");
      setShareFolderSuggestOpen(false);
      showToast("Folder berhasil dibagikan");
      await fetchCoreData();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error ?? "Gagal membagikan folder");
    }
  };

  const handleUnshareFolder = async (folderId: string, userId: string) => {
    const res = await fetch("/api/folders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: folderId, unshareUserId: userId }),
    });
    if (res.ok) {
      showToast("Akses folder dicabut");
      await fetchCoreData();
    }
  };

  const copyShareLink = (file: FileItem) => {
    const link = `${window.location.origin}/api/files/${file.id}/download`;
    navigator.clipboard?.writeText(link);
    showToast("Tautan unduhan disalin");
  };

  const openRenameModal = (file: FileItem) => {
    setRenameTarget(file);
    setRenameValue(file.name);
    setOpenMenuId(null);
  };

  const handleRenameFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim()) return;
    const res = await fetch("/api/files", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: renameTarget.id, name: renameValue.trim() }),
    });
    if (res.ok) {
      setRenameTarget(null);
      setRenameValue("");
      showToast("Nama file berhasil diubah");
      fetchCoreData();
    }
  };

  const openMoveModal = (file: FileItem) => {
    setMoveTarget(file);
    setMoveFolderId(file.folder_id ?? "");
    setOpenMenuId(null);
  };

  const openSendToChannelModal = (file: FileItem) => {
    setSendToChannelFile(file);
    setSendToChannelId(channels[0]?.id ?? "");
    setSendToChannelNote(`Membagikan file: ${file.name}`);
    setOpenMenuId(null);
    fetchChannels();
  };

  const handleSendFileToChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendToChannelFile || !sendToChannelId) return;
    const res = await fetch("/api/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "message",
        channelId: sendToChannelId,
        content: sendToChannelNote.trim() || `Membagikan file: ${sendToChannelFile.name}`,
        fileId: sendToChannelFile.id,
      }),
    });
    if (res.ok) {
      const targetChannel = channels.find((c) => c.id === sendToChannelId) ?? null;
      setSendToChannelFile(null);
      setSendToChannelNote("");
      showToast("File berhasil dikirim ke channel");
      if (targetChannel) {
        setActiveChannel(targetChannel);
        fetchChannels(targetChannel.id);
      }
    }
  };

  const handleMoveFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveTarget) return;
    const res = await fetch("/api/files", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: moveTarget.id,
        folder_id: moveFolderId || null,
      }),
    });
    if (res.ok) {
      setMoveTarget(null);
      showToast("File berhasil dipindahkan");
      fetchCoreData();
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    const inviteEmails = inviteEmailsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create",
        name: newChannelName.trim(),
        description: newChannelDesc.trim() || undefined,
        memberIds: selectedMemberIds,
        inviteEmails,
        allowMemberPost,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setNewChannelName("");
      setNewChannelDesc("");
      setSelectedMemberIds([]);
      setInviteEmailsText("");
      setAllowMemberPost(true);
      setCreateChannelOpen(false);
      setActiveChannel(data.channel);
      showToast(`Channel "${data.channel.name}" dibuat (Kode: ${data.channel.invite_code})`);
      fetchChannels(data.channel.id);
    }
  };

  const handleJoinChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    const res = await fetch("/api/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join", inviteCode: joinCode.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setJoinCode("");
      setJoinChannelOpen(false);
      setActiveChannel(data.channel);
      showToast("Berhasil bergabung ke channel");
      fetchChannels(data.channel.id);
    } else {
      showToast("Kode undangan tidak ditemukan");
    }
  };

  const handleSendChannelMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChannel || !channelMsgText.trim()) return;
    const res = await fetch("/api/channels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "message",
        channelId: activeChannel.id,
        content: channelMsgText.trim(),
        fileId: channelAttachId || undefined,
      }),
    });
    if (res.ok) {
      setChannelMsgText("");
      setChannelAttachId("");
      fetchChannels(activeChannel.id);
    }
  };

  const handleSendTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferEmail.trim() || (!transferFileId && !pendingTransferLocalFile) || sendingTransfer) return;
    setSendingTransfer(true);
    try {
      let targetFileId = transferFileId;
      if (pendingTransferLocalFile) {
        const fd = new FormData();
        fd.append("file", pendingTransferLocalFile);
        const upRes = await fetch("/api/files", { method: "POST", body: fd });
        if (!upRes.ok) {
          const err = await upRes.json().catch(() => ({}));
          showToast(err.error ?? "Gagal mengunggah file");
          return;
        }
        const upData = await upRes.json();
        targetFileId = upData.file?.id ?? "";
        if (!targetFileId) {
          showToast("Gagal mendapatkan ID file unggahan");
          return;
        }
      }

      const res = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientEmail: transferEmail.trim(),
          fileId: targetFileId,
          note: transferNote.trim(),
          expiresInHours: transferExpiresInHours
            ? Number(transferExpiresInHours)
            : null,
        }),
      });
      if (res.ok) {
        setTransferEmail("");
        setTransferNote("");
        setTransferFileId("");
        setPendingTransferLocalFile(null);
        setTransferExpiresInHours("24");
        setSendTransferOpen(false);
        showToast("Kiriman file berhasil dikirim");
        fetchTransfers();
        fetchCoreData();
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error ?? "Gagal mengirim file");
      }
    } catch {
      showToast("Terjadi kesalahan jaringan saat mengirim file");
    } finally {
      setSendingTransfer(false);
    }
  };

  const handleTransferStatus = async (id: string, status: "accepted" | "declined") => {
    await fetch("/api/transfers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    fetchTransfers();
    fetchCoreData();
  };

  const fetchAccessRequests = useCallback(async () => {
    setLoadingAccessRequests(true);
    try {
      const res = await fetch("/api/access-requests");
      if (res.ok) {
        const data = await res.json();
        setAccessRequests(data.users ?? []);
        setPendingAccessCount(data.pendingCount ?? 0);
      }
    } finally {
      setLoadingAccessRequests(false);
    }
  }, []);

  const handleAccessDecision = async (
    userId: string,
    accessStatus: "approved" | "rejected"
  ) => {
    const res = await fetch("/api/access-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, accessStatus }),
    });
    if (res.ok) {
      showToast(
        accessStatus === "approved"
          ? "Akses pengguna disetujui"
          : "Akses pengguna ditolak"
      );
      fetchAccessRequests();
    }
  };

  const quotaPct = useMemo(() => {
    if (!user || !user.quota_bytes) return 0;
    return Math.min(100, Math.round((user.used_bytes / user.quota_bytes) * 100));
  }, [user]);

  const photoPct = useMemo(() => {
    return Math.min(100, Math.round((photoBytes / APP_CONFIG.photoQuotaBytes) * 100));
  }, [photoBytes]);

  const selectedFile = useMemo(
    () => files.find((f) => f.id === selectedFileId) ?? null,
    [files, selectedFileId]
  );

  const activeShareFolder = useMemo(
    () =>
      shareFolderTarget
        ? folders.find((f) => f.id === shareFolderTarget.id) ?? shareFolderTarget
        : null,
    [folders, shareFolderTarget]
  );

  const filteredFiles = useMemo(() => {
    const list = files.filter((f) => {
      if (typeFilter === "all") return true;
      if (typeFilter === "starred") return f.is_starred === 1;
      if (typeFilter === "photo") return f.category === "photo";
      if (typeFilter === "document") {
        return f.category === "document" || f.category === "spreadsheet" || f.category === "pdf";
      }
      if (typeFilter === "video") return f.mime_type.startsWith("video/");
      if (typeFilter === "audio") return f.mime_type.startsWith("audio/");
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name, "id");
      if (sortBy === "size") return b.size_bytes - a.size_bytes;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  }, [files, typeFilter, sortBy]);

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "drive", label: t("Drive Saya", "My Drive"), icon: Compass },
    { id: "channels", label: t("Channel Publik", "Public Channels"), icon: MessageSquareShare },
    { id: "transfers", label: t("Kiriman", "Transfers"), icon: Send, badge: pendingTransfers },
    { id: "recent", label: t("Terbaru", "Recent"), icon: Clock },
    { id: "photos", label: t("Foto", "Photos"), icon: ImageIcon },
    { id: "starred", label: t("Berbintang", "Starred"), icon: Star },
    { id: "trash", label: t("Sampah", "Trash"), icon: Trash2 },
  ];

  const sectionTitle = {
    drive: t("Drive Saya", "My Drive"),
    channels: t("Channel Publik", "Public Channels"),
    transfers: t("Kiriman Antar Pengguna", "User Transfers"),
    recent: t("Terbaru", "Recent"),
    photos: t("Foto (Lossless)", "Photos (Lossless)"),
    starred: t("Berbintang", "Starred"),
    trash: t("Sampah", "Trash"),
  }[activeTab];

  const userInitial = user?.name?.charAt(0).toUpperCase() || "A";

  if (initializing) {
    return (
      <div className="min-h-screen w-full bg-[#f8fafc] dark:bg-[#0f1420] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-[#171e2e] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-lg p-7 text-center space-y-4">
          <div className="flex items-center justify-center gap-2.5">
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
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {APP_CONFIG.name}
            </span>
          </div>
          <div className="flex items-center justify-center gap-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Loader2 className="w-4 h-4 text-[#1a56db] animate-spin shrink-0" />
            <span>{initStep}</span>
          </div>
          <p className="text-[11px] text-slate-400">
            {t(
              "Memuat ulang daftar file, folder, dan notifikasi akun Anda...",
              "Reloading your files, folders, and account notifications..."
            )}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-white dark:bg-[#121622]">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleUploadFiles}
      />
      <input
        ref={transferFileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null;
          e.target.value = "";
          if (picked) {
            setPendingTransferLocalFile(picked);
            setTransferFileId("");
            setSendTransferOpen(true);
          }
        }}
      />

      {/* Fullscreen App Shell */}
      <div className="w-full min-h-screen bg-white dark:bg-[#121622] overflow-hidden flex flex-col lg:flex-row relative">
        {/* LEFT SIDEBAR */}
        <aside
          className={`${
            mobileNavOpen ? "flex" : "hidden lg:flex"
          } w-full lg:w-[220px] shrink-0 flex-col bg-white dark:bg-[#121622] z-30`}
        >
          {/* White Top-Left Brand Corner */}
          <div className="h-16 px-5 flex items-center justify-between bg-white dark:bg-[#121622]">
            <button
              type="button"
              onClick={() => {
                setActiveTab("drive");
                setActiveFolder(null);
              }}
              className="flex items-center gap-2 text-left"
            >
              <svg className="w-8 h-8 shrink-0" viewBox="0 0 87.3 78" fill="none">
                <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5l5.4 9.35z" fill="#0066DA" />
                <path d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5A9.06 9.06 0 0 0 0 53h27.5l16.15-28z" fill="#00AC47" />
                <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.5 7.9 12.3z" fill="#EA4335" />
                <path d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2L43.65 25z" fill="#00832D" />
                <path d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2L59.8 53z" fill="#2684FC" />
                <path d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5L73.4 26.5z" fill="#FFBA00" />
                <circle cx="43.65" cy="43" r="17" fill="#1a56db" stroke="#FFFFFF" strokeWidth="2.5" />
                <path d="M51.8 48.5H36.2a5.5 5.5 0 0 1-.65-10.96 7.2 7.2 0 0 1 13.95 1.72 4.7 4.7 0 0 1 2.3 9.24Z" fill="#FFFFFF" />
              </svg>
              <span className="font-bold text-[17px] tracking-tight text-slate-800 dark:text-white">
                {APP_CONFIG.name}
              </span>
            </button>
            <button
              type="button"
              className="lg:hidden p-1.5 text-slate-500"
              onClick={() => setMobileNavOpen(false)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Signature Royal Blue Curved Sidebar */}
          <div className="flex-1 bg-[#1a56db] text-white rounded-tr-[28px] px-4 py-5 flex flex-col justify-between">
            <div>
              {/* White Pill Upload Button */}
              <div className="relative mb-5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setUploadMenuOpen((v) => !v);
                  }}
                  className="w-full bg-white hover:bg-blue-50 text-[#1a56db] font-semibold text-xs py-2.5 px-3.5 rounded-full shadow-sm flex items-center justify-center gap-1.5 transition active:scale-[0.99]"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>
                    {uploading
                      ? t("Mengunggah...", "Uploading...")
                      : t("Unggah File Baru", "Upload New File")}
                  </span>
                </button>

                {uploadMenuOpen && (
                  <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 py-1.5 z-40">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-blue-50 dark:hover:bg-slate-700 flex items-center gap-2.5"
                    >
                      <Upload className="w-4 h-4 text-[#1a56db]" />
                      <span>Unggah File</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadMenuOpen(false);
                        setNewFolderOpen(true);
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-blue-50 dark:hover:bg-slate-700 flex items-center gap-2.5"
                    >
                      <FolderPlus className="w-4 h-4 text-[#1a56db]" />
                      <span>Folder Baru</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadMenuOpen(false);
                        setActiveTab("channels");
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-blue-50 dark:hover:bg-slate-700 flex items-center gap-2.5"
                    >
                      <MessageSquareShare className="w-4 h-4 text-[#1a56db]" />
                      <span>Buat Channel Publik</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Navigation Items */}
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setActiveFolder(null);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition ${
                        active
                          ? "bg-white/20 text-white shadow-xs"
                          : "text-blue-100/85 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge && item.badge > 0 ? (
                        <span className="bg-amber-400 text-amber-950 text-[11px] font-bold px-2 py-0.5 rounded-full">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Storage Details */}
            <div className="pt-4 mt-4 border-t border-white/15">
              <p className="text-[10px] font-bold tracking-wider text-blue-200 uppercase mb-3">
                {t("Detail Penyimpanan", "Storage Details")}
              </p>

              <div className="space-y-3">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-white mb-1">
                    <CloudUpload className="w-3.5 h-3.5 text-blue-100 shrink-0" />
                    <span>{t("Penyimpanan", "Storage")}</span>
                  </div>
                  <div className="h-1 w-full bg-white/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white rounded-full transition-all"
                      style={{ width: `${Math.max(quotaPct, 2)}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-blue-100/85 mt-1">
                    {formatBytes(user?.used_bytes ?? 0)} {t("dari", "of")}{" "}
                    {formatBytes(user?.quota_bytes ?? APP_CONFIG.defaultQuotaBytes)}{" "}
                    {t("terpakai", "used")}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-white mb-1">
                    <svg className="w-3.5 h-3.5 text-blue-100 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2a4.5 4.5 0 0 0-4.5 4.5V11H12V2Zm10 10a4.5 4.5 0 0 0-4.5-4.5H13V12h9ZM12 22a4.5 4.5 0 0 0 4.5-4.5V13H12v9ZM2 12a4.5 4.5 0 0 0 4.5 4.5H11V12H2Z" />
                    </svg>
                    <span>{t("Foto", "Photos")}</span>
                  </div>
                  <div className="h-1 w-full bg-white/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-300 rounded-full transition-all"
                      style={{ width: `${Math.max(photoPct, 2)}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-blue-100/85 mt-1">
                    {formatBytes(photoBytes)} {t("dari", "of")}{" "}
                    {formatBytes(APP_CONFIG.photoQuotaBytes)} {t("terpakai", "used")}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  showToast(
                    t(
                      "Kapasitas akun Anda saat ini 20 GB (Gratis)",
                      "Your current account storage is 20 GB (Free)"
                    )
                  )
                }
                className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-white/95 hover:text-white transition"
              >
                <span>{t("Tambah Kapasitas", "Upgrade Storage")}</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </aside>

        {/* RIGHT MAIN AREA */}
        <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-[#121622]">
          {/* TOP HEADER */}
          <header className="h-16 px-5 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Cari di Drive...", "Search Drive...")}
                  className="w-full bg-[#f4f6fa] dark:bg-[#1c2233] text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-400 rounded-xl pl-9 pr-3.5 py-2 outline-none focus:ring-2 focus:ring-[#1a56db]/30 transition"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4 text-slate-500 dark:text-slate-300">
              {user?.role === "admin" && (
                <button
                  type="button"
                  onClick={() => {
                    setAccessRequestsOpen(true);
                    fetchAccessRequests();
                  }}
                  title={t("Persetujuan Akses Pengguna", "User Access Approvals")}
                  className="relative p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <ShieldCheck className="w-[18px] h-[18px] text-[#1a56db] dark:text-blue-400" />
                  {pendingAccessCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {pendingAccessCount}
                    </span>
                  )}
                </button>
              )}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    const next = !notificationsOpen;
                    setNotificationsOpen(next);
                    setHelpOpen(false);
                    if (next) fetchTransfers();
                  }}
                  title={t("Notifikasi", "Notifications")}
                  className={`relative p-2 rounded-full transition ${
                    notificationsOpen
                      ? "bg-blue-50 dark:bg-blue-950/60 text-[#1a56db]"
                      : "hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {pendingTransfers > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                  )}
                </button>

                {notificationsOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setNotificationsOpen(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-bold text-slate-800 dark:text-white">
                          {t("Notifikasi", "Notifications")}
                        </span>
                        <span className="text-[11px] font-semibold text-[#1a56db]">
                          {pendingTransfers} {t("menunggu", "pending")}
                        </span>
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {incomingTransfers.filter((tr) => tr.status === "pending").length === 0 ? (
                          <div className="p-5 text-center text-xs text-slate-400">
                            {t(
                              "Tidak ada kiriman file baru yang menunggu.",
                              "No pending file notifications."
                            )}
                          </div>
                        ) : (
                          incomingTransfers
                            .filter((tr) => tr.status === "pending")
                            .map((tr) => (
                              <div key={tr.id} className="p-3.5 space-y-2 text-xs">
                                <div>
                                  <p className="font-semibold text-slate-800 dark:text-white truncate">
                                    {tr.file_name} ({formatBytes(tr.file_size)})
                                  </p>
                                  <p className="text-slate-500 truncate">
                                    {t("Dari", "From")}: {tr.sender_email}
                                  </p>
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleTransferStatus(tr.id, "accepted")}
                                    className="px-3 py-1 rounded-lg bg-[#1a56db] text-white font-semibold hover:bg-blue-700"
                                  >
                                    {t("Terima", "Accept")}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleTransferStatus(tr.id, "declined")}
                                    className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold"
                                  >
                                    {t("Tolak", "Decline")}
                                  </button>
                                </div>
                              </div>
                            ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => {
                    setHelpOpen((v) => !v);
                    setNotificationsOpen(false);
                  }}
                  title={t("Bantuan & Pintasan", "Help & Shortcuts")}
                  className={`p-2 rounded-full transition ${
                    helpOpen
                      ? "bg-blue-50 dark:bg-blue-950/60 text-[#1a56db]"
                      : "hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <HelpCircle className="w-[18px] h-[18px]" />
                </button>

                {helpOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setHelpOpen(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 p-4 space-y-3 text-xs">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                        <span className="font-bold text-slate-800 dark:text-white">
                          {t("Bantuan AwanDrive", "AwanDrive Help")}
                        </span>
                        <button
                          type="button"
                          onClick={() => setHelpOpen(false)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2 text-slate-600 dark:text-slate-300">
                        <p>
                          <strong>{t("Pratinjau Cepat:", "Quick Preview:")}</strong>{" "}
                          {t(
                            "Klik 2x pada file untuk melihat isi tanpa mengunduh.",
                            "Double-click a file to preview without downloading."
                          )}
                        </p>
                        <p>
                          <strong>{t("Seret & Lepas:", "Drag & Drop:")}</strong>{" "}
                          {t(
                            "Tarik file dari komputer langsung ke area Drive untuk mengunggah.",
                            "Drag files from your computer directly into Drive to upload."
                          )}
                        </p>
                        <p>
                          <strong>{t("Pintasan:", "Shortcut:")}</strong>{" "}
                          {t(
                            "Tekan Esc untuk menutup menu atau jendela.",
                            "Press Esc to close open menus or popups."
                          )}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                        <span>
                          {t("Terpakai:", "Used:")} {formatBytes(user?.used_bytes ?? 0)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            fetchCoreData();
                            setHelpOpen(false);
                            showToast(t("Data Drive dimuat ulang", "Drive data refreshed"));
                          }}
                          className="font-semibold text-[#1a56db] hover:underline"
                        >
                          {t("Sinkronkan Data", "Sync Data")}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={toggleLang}
                title={t("Ganti Bahasa: Indonesia", "Switch Language: English")}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center"
              >
                {lang === "id" ? (
                  <svg className="w-5 h-5 rounded-full overflow-hidden shadow-xs border border-slate-200 dark:border-slate-700" viewBox="0 0 24 24">
                    <rect width="24" height="12" y="0" fill="#DC2626" />
                    <rect width="24" height="12" y="12" fill="#FFFFFF" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5 rounded-full overflow-hidden shadow-xs border border-slate-200 dark:border-slate-700" viewBox="0 0 24 24">
                    <rect width="24" height="24" fill="#1E3A8A" />
                    <path d="M0 0L24 24M24 0L0 24" stroke="#FFFFFF" strokeWidth="4" />
                    <path d="M0 0L24 24M24 0L0 24" stroke="#DC2626" strokeWidth="2" />
                    <path d="M12 0V24M0 12H24" stroke="#FFFFFF" strokeWidth="6" />
                    <path d="M12 0V24M0 12H24" stroke="#DC2626" strokeWidth="3.5" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                title={t("Ganti Mode Gelap/Terang", "Toggle Dark/Light Mode")}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                {darkMode ? (
                  <Sun className="w-[18px] h-[18px] text-amber-400" />
                ) : (
                  <Moon className="w-[18px] h-[18px]" />
                )}
              </button>

              <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200 dark:border-slate-700">
                <span className="hidden sm:inline text-sm font-medium text-slate-700 dark:text-slate-200 max-w-[130px] truncate">
                  {user?.name ?? "Pengguna"}
                </span>
                {user?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatar_url}
                    alt={user.name}
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-[#1a56db]/20"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#1a56db] text-white text-xs font-bold flex items-center justify-center">
                    {userInitial}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  title="Keluar Akun"
                  className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          {/* MAIN CONTENT + DETAIL INSPECTOR */}
          <div className="flex flex-1 overflow-hidden">
          <main
            onDragOver={(e) => {
              if (activeTab === "drive" || activeTab === "photos") {
                e.preventDefault();
                setIsDraggingOver(true);
              }
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={(e) => {
              if (activeTab === "drive" || activeTab === "photos") {
                e.preventDefault();
                setIsDraggingOver(false);
                uploadFileList(e.dataTransfer.files);
              }
            }}
            className={`flex-1 p-5 sm:p-6 overflow-y-auto transition ${
              isDraggingOver ? "bg-blue-50/60 dark:bg-blue-950/20 ring-2 ring-inset ring-[#1a56db]/40" : ""
            }`}
          >
            {/* Title Bar */}
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-[#1a56db] dark:text-blue-400">
                  {sectionTitle}
                </h1>
                {activeFolder && activeTab === "drive" && (
                  <div className="flex items-center gap-1.5 text-sm text-slate-500">
                    <ChevronRight className="w-4 h-4" />
                    <button
                      type="button"
                      onClick={() => setActiveFolder(null)}
                      className="font-semibold text-slate-700 dark:text-slate-200 hover:underline"
                    >
                      {folderDisplayName(activeFolder.name)}
                    </button>
                  </div>
                )}
              </div>

              {(activeTab === "drive" ||
                activeTab === "photos" ||
                activeTab === "recent" ||
                activeTab === "starred" ||
                activeTab === "trash") && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewMode(viewMode === "list" ? "grid" : "list")}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                    title="Ganti tampilan Grid/List"
                  >
                    {viewMode === "list" ? (
                      <LayoutGrid className="w-4 h-4" />
                    ) : (
                      <List className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailOpen((v) => !v)}
                    className={`p-2 rounded-lg border transition ${
                      detailOpen
                        ? "bg-blue-100 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-[#1a56db] dark:text-blue-400"
                        : "border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                    title="Detail Item"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* CHANNELS VIEW */}
            {activeTab === "channels" ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-[#192033] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Daftar Channel
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Kirim file layaknya chat
                      </p>
                    </div>
                    {channels.length > 0 && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setJoinChannelOpen(true)}
                          className="px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                        >
                          Gabung
                        </button>
                        <button
                          type="button"
                          onClick={() => setCreateChannelOpen(true)}
                          className="w-8 h-8 rounded-full bg-[#1a56db] text-white flex items-center justify-center hover:bg-blue-700 transition shadow-sm"
                          title="Buat Channel"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-1">
                    {loadingChannels && channels.length === 0 ? (
                      <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-6 flex items-center justify-center gap-2.5 text-xs font-semibold text-slate-500">
                        <Loader2 className="w-4 h-4 text-[#1a56db] animate-spin" />
                        <span>Memuat daftar channel...</span>
                      </div>
                    ) : channels.length === 0 ? (
                      <div className="border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center space-y-1.5">
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Belum ada channel
                        </p>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Buat channel baru atau gabung dengan kode undangan di panel kanan.
                        </p>
                      </div>
                    ) : (
                      channels.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => setActiveChannel(ch)}
                          className={`w-full text-left p-3 rounded-xl transition ${
                            activeChannel?.id === ch.id
                              ? "bg-[#1a56db] text-white shadow-sm"
                              : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700"
                          }`}
                        >
                          <div className="font-semibold text-sm">{ch.name}</div>
                          <div className="text-[11px] opacity-80 mt-0.5">
                            Kode: {ch.invite_code}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="lg:col-span-2 bg-white dark:bg-[#192033] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col min-h-[420px]">
                  {activeChannel ? (
                    <>
                      <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-700">
                        <div>
                          <h3 className="font-bold text-slate-800 dark:text-white">
                            {activeChannel.name}
                          </h3>
                          <p className="text-xs text-slate-500">
                            Kode Undangan:{" "}
                            <span className="font-mono font-semibold text-[#1a56db]">
                              {activeChannel.invite_code}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex-1 space-y-3 overflow-y-auto mb-4">
                        {channelMessages.length === 0 ? (
                          <p className="text-sm text-slate-400 text-center py-12">
                            Belum ada pesan atau file di channel ini.
                          </p>
                        ) : (
                          channelMessages.map((msg) => (
                            <div
                              key={msg.id}
                              className="bg-white dark:bg-slate-800 rounded-xl p-3.5 shadow-sm"
                            >
                              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                  {msg.user_name}
                                </span>
                                <span>{formatDate(msg.created_at)}</span>
                              </div>
                              <p className="text-sm text-slate-700 dark:text-slate-200">
                                {msg.content}
                              </p>
                              {msg.file_name && msg.file_id && (
                                <a
                                  href={`/api/files/${msg.file_id}/download`}
                                  className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-[#1a56db] bg-blue-50 dark:bg-blue-950/60 px-3 py-1.5 rounded-lg"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>
                                    {msg.file_name} ({formatBytes(msg.file_size ?? 0)})
                                  </span>
                                </a>
                              )}
                            </div>
                          ))
                        )}
                      </div>

                      <form onSubmit={handleSendChannelMsg} className="flex flex-wrap gap-2">
                        <select
                          value={channelAttachId}
                          onChange={(e) => setChannelAttachId(e.target.value)}
                          className="text-xs rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 max-w-[180px]"
                        >
                          <option value="">Tanpa lampiran</option>
                          {files.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={channelMsgText}
                          onChange={(e) => setChannelMsgText(e.target.value)}
                          placeholder="Tulis pesan atau keterangan file..."
                          className="flex-1 text-sm rounded-xl px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                        />
                        <button
                          type="submit"
                          className="bg-[#1a56db] text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-blue-700"
                        >
                          Kirim
                        </button>
                      </form>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-10 max-w-md mx-auto">
                      <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#1a56db] flex items-center justify-center mb-5">
                        <MessageSquareShare className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                        Channel File {APP_CONFIG.name}
                      </h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                        Buat channel terlebih dahulu dan undang user agar semua anggota dapat saling kirim dokumen, foto lossless, dan chat di satu aliran channel.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setCreateChannelOpen(true)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1a56db] text-white text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Buat Channel Pertama</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setJoinChannelOpen(true)}
                          className="px-5 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                        >
                          Gabung via Kode
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : activeTab === "transfers" ? (
              /* TRANSFERS VIEW */
              <div className="bg-white dark:bg-[#192033] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      Kirim Antar User
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Kirim atau terima dokumen langsung antar anggota tanpa upload ulang.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => transferFileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1a56db] hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Upload &amp; Kirim File</span>
                  </button>
                </div>

                <div className="inline-flex p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                  <button
                    type="button"
                    onClick={() => setTransferSubTab("incoming")}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      transferSubTab === "incoming"
                        ? "bg-[#1a56db] text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Diterima
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransferSubTab("outgoing")}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      transferSubTab === "outgoing"
                        ? "bg-[#1a56db] text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Terkirim
                  </button>
                </div>

                {loadingTransfers ? (
                  <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-8 flex items-center justify-center gap-3 text-xs font-semibold text-slate-500">
                    <Loader2 className="w-4 h-4 text-[#1a56db] animate-spin" />
                    <span>Memuat riwayat kiriman file...</span>
                  </div>
                ) : transferSubTab === "incoming" ? (
                  incomingTransfers.length === 0 ? (
                    <div className="border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center space-y-1.5">
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Belum ada file yang dikirim ke akun Anda.
                      </p>
                      <p className="text-xs text-slate-400">
                        Klik Upload &amp; Kirim File di atas, atau buka Drive lalu klik ikon Kirim pada dokumen yang ingin dibagikan.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {incomingTransfers.map((tr) => (
                        <div
                          key={tr.id}
                          className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-semibold text-sm text-slate-800 dark:text-white">
                              {tr.file_name}{" "}
                              <span className="text-xs font-normal text-slate-400">
                                ({formatBytes(tr.file_size)})
                              </span>
                            </div>
                            <div className="text-xs text-slate-500">
                              Dari: {tr.sender_email} {tr.note ? `• "${tr.note}"` : ""}
                              {tr.expires_at && (
                                <span className="ml-1.5 text-amber-600 dark:text-amber-400">
                                  • Batas: {formatDate(tr.expires_at)}
                                </span>
                              )}
                            </div>
                          </div>
                          {tr.status === "pending" ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleTransferStatus(tr.id, "accepted")}
                                className="px-3 py-1.5 rounded-lg bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700"
                              >
                                Terima
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTransferStatus(tr.id, "declined")}
                                className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-semibold"
                              >
                                Tolak
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold uppercase text-emerald-600">
                              {tr.status}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )
                ) : outgoingTransfers.length === 0 ? (
                  <div className="border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center space-y-1.5">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Belum ada file yang Anda kirim.
                    </p>
                    <p className="text-xs text-slate-400">
                      Klik Upload &amp; Kirim File di atas untuk mengirim dokumen ke pengguna lain.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {outgoingTransfers.map((tr) => (
                      <div
                        key={tr.id}
                        className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 rounded-xl p-3.5 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-semibold text-sm text-slate-800 dark:text-white">
                            {tr.file_name}{" "}
                            <span className="text-xs font-normal text-slate-400">
                              ({formatBytes(tr.file_size)})
                            </span>
                          </div>
                          <div className="text-xs text-slate-500">
                            Kepada: {tr.recipient_email} {tr.note ? `• "${tr.note}"` : ""}
                            {tr.expires_at && (
                              <span className="ml-1.5 text-amber-600 dark:text-amber-400">
                                • Batas: {formatDate(tr.expires_at)}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-semibold uppercase text-slate-500">
                          {tr.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* DRIVE / FILES VIEW (MATCHING REFERENCE IMAGE) */
              <>
                {/* QUICK ACCESS FOLDER CARDS */}
                {activeTab === "drive" && !activeFolder && folders.length > 0 && (
                  <section className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-[11px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                        {t("Akses Cepat", "Quick Access")}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setNewFolderOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/50 text-[#1a56db] dark:text-blue-300 text-[11px] font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition shadow-xs"
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                        <span>{t("Folder Baru", "New Folder")}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      {folders.map((folder) => {
                        const sharedUsers = folder.shared_users ?? [];
                        return (
                          <div
                            key={folder.id}
                            onClick={() => setActiveFolder(folder)}
                            className="group text-left relative pt-3 cursor-pointer transition-transform duration-200 hover:-translate-y-1"
                          >
                            {/* 3D Back Tab & Folder Rim */}
                            <div className="relative flex items-end">
                              <div className="w-20 h-3.5 rounded-t-lg ml-0 transition-colors bg-gradient-to-b from-[#f59e0b] to-[#d97706] border border-b-0 border-[#d97706] group-hover:from-[#d97706] group-hover:to-[#b45309] group-hover:border-[#b45309] shadow-xs" />
                              {/* Subtle paper sheet edge peeking out */}
                              <div className="flex-1 h-1.5 mr-2 rounded-tr-md bg-[#fffbeb] border-t border-r border-[#fde68a] group-hover:bg-white group-hover:border-[#fcd34d] transition-colors" />
                            </div>
                            {/* 3D Front Folder Flap */}
                            <div className="rounded-b-2xl rounded-tr-xl p-3.5 transition-all duration-200 relative bg-gradient-to-b from-[#fde68a] via-[#fcd34d] to-[#fbbf24] border border-[#f59e0b]/70 border-b-[3px] border-b-[#d97706] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_8px_18px_-6px_rgba(15,23,42,0.14),0_2px_6px_-1px_rgba(15,23,42,0.06)] group-hover:from-[#fcd34d] group-hover:via-[#fbbf24] group-hover:to-[#f59e0b] group-hover:border-[#d97706] group-hover:border-b-[#b45309] group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_20px_-8px_rgba(15,23,42,0.18)] text-amber-950">
                              <div className="flex items-center justify-between mb-1.5">
                                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-900/75 group-hover:text-amber-950 transition-colors">
                                  {t("Dibagikan ke", "Shared With")}
                                </p>
                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenFolderMenuId(
                                        openFolderMenuId === folder.id ? null : folder.id
                                      );
                                    }}
                                    title="Menu folder"
                                    className="p-1 rounded-lg transition text-amber-900/75 hover:bg-amber-600/20 hover:text-amber-950"
                                  >
                                    <MoreHorizontal className="w-4 h-4" />
                                  </button>

                                  {openFolderMenuId === folder.id && (
                                    <>
                                      <div
                                        className="fixed inset-0 z-40"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setOpenFolderMenuId(null);
                                        }}
                                      />
                                      <div
                                        onClick={(e) => e.stopPropagation()}
                                        className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 py-1.5 z-50 text-left text-xs text-slate-700 dark:text-slate-200"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setActiveFolder(folder);
                                            setOpenFolderMenuId(null);
                                          }}
                                          className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700"
                                        >
                                          <FolderPlus className="w-3.5 h-3.5" />
                                          <span>{t("Buka Folder", "Open Folder")}</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setShareFolderTarget(folder);
                                            setShareFolderEmail("");
                                            setOpenFolderMenuId(null);
                                          }}
                                          className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700"
                                        >
                                          <Users className="w-3.5 h-3.5" />
                                          <span>{t("Bagikan Folder", "Share Folder")}</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => toggleFolderStar(folder)}
                                          className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700"
                                        >
                                          <Star className="w-3.5 h-3.5" />
                                          <span>
                                            {folder.is_starred ? "Hapus bintang" : "Tambahkan bintang"}
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRenameFolderTarget(folder);
                                            setRenameFolderValue(folder.name);
                                            setOpenFolderMenuId(null);
                                          }}
                                          className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700"
                                        >
                                          <Pencil className="w-3.5 h-3.5" />
                                          <span>Ubah nama</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => trashFolder(folder)}
                                          className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                          <span>Pindahkan ke sampah</span>
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 mb-4 min-h-[28px]">
                                {sharedUsers.length === 0 ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShareFolderTarget(folder);
                                      setShareFolderEmail("");
                                    }}
                                    className="text-[11px] font-medium hover:underline text-left text-amber-900/80 group-hover:text-amber-950 transition-colors"
                                  >
                                    {t("Belum dibagikan", "Not shared yet")}
                                  </button>
                                ) : (
                                  <div className="flex items-center -space-x-2">
                                    {sharedUsers.slice(0, 4).map((su, idx) =>
                                      su.avatar_url ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          key={su.id}
                                          src={su.avatar_url}
                                          alt={su.name}
                                          title={`${su.name} (${su.email})`}
                                          className="w-7 h-7 rounded-full object-cover border-2 border-white dark:border-[#1b2234] group-hover:border-[#1a56db]"
                                        />
                                      ) : (
                                        <div
                                          key={su.id}
                                          title={`${su.name} (${su.email})`}
                                          className={`w-7 h-7 rounded-full border-2 border-white dark:border-[#1b2234] group-hover:border-[#1a56db] ${DEMO_AVATARS[idx % DEMO_AVATARS.length]} text-[11px] font-bold flex items-center justify-center`}
                                        >
                                          {su.name.charAt(0).toUpperCase()}
                                        </div>
                                      )
                                    )}
                                    {sharedUsers.length > 4 && (
                                      <div className="w-7 h-7 rounded-full border-2 border-white dark:border-[#1b2234] group-hover:border-[#1a56db] bg-slate-200 dark:bg-slate-700 group-hover:bg-blue-800 text-slate-700 dark:text-slate-200 group-hover:text-white text-[10px] font-bold flex items-center justify-center">
                                        +{sharedUsers.length - 4}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              <p className="text-[9px] font-bold uppercase tracking-wider text-amber-900/75 group-hover:text-amber-950 transition-colors">
                                Folder
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <p className="text-[13px] font-bold truncate text-amber-950 transition-colors">
                                  {folderDisplayName(folder.name)}
                                </p>
                                {folder.is_starred === 1 && (
                                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* ALL FILES TABLE / GRID */}
                <section>
                  {/* Filter Chips & Sort Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          { id: "all", label: "✓ Semua Jenis" },
                          { id: "photo", label: "Foto" },
                          { id: "document", label: "Dokumen" },
                          { id: "video", label: "Video" },
                          { id: "audio", label: "Audio" },
                          { id: "starred", label: "☆ Berbintang" },
                        ] as const
                      ).map((chip) => {
                        const active = typeFilter === chip.id;
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setTypeFilter(chip.id)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                              active
                                ? "bg-sky-100 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800 text-[#1a56db] dark:text-sky-300"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                            }`}
                          >
                            {chip.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>Urutkan:</span>
                      <select
                        value={sortBy}
                        onChange={(e) =>
                          setSortBy(e.target.value as "updated" | "name" | "size")
                        }
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-[#1a56db]/30"
                      >
                        <option value="updated">Terbaru diubah</option>
                        <option value="name">Nama (A-Z)</option>
                        <option value="size">Ukuran terbesar</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-xs font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                      {activeTab === "trash"
                        ? `SAMPAH (${folders.length + filteredFiles.length})`
                        : `FILE (${filteredFiles.length})`}
                    </h2>
                  </div>

                  {activeTab === "trash" && folders.length > 0 && (
                    <div className="mb-5 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Folder di Sampah ({folders.length})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {folders.map((folder) => (
                          <div
                            key={folder.id}
                            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#192033] p-4 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#1a56db] flex items-center justify-center shrink-0">
                                <FolderPlus className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">
                                  {folderDisplayName(folder.name)}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  Folder • {formatDate(folder.updated_at)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => restoreFolder(folder)}
                                title="Pulihkan"
                                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmPermanentDelete({
                                    type: "folder",
                                    id: folder.id,
                                    name: folderDisplayName(folder.name),
                                  })
                                }
                                title="Hapus Permanen"
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {loadingCore ? (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#192033] p-8 space-y-4">
                      <div className="flex items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        <Loader2 className="w-4 h-4 text-[#1a56db] animate-spin shrink-0" />
                        <span>
                          Memuat &amp; menganalisis daftar file, folder, dan kapasitas penyimpanan...
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {[1, 2, 3].map((row) => (
                          <div
                            key={row}
                            className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800/80 animate-pulse"
                          />
                        ))}
                      </div>
                    </div>
                  ) : filteredFiles.length === 0 ? (
                    activeTab === "trash" ? (
                      folders.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-[#f8fafd] dark:bg-[#181e2e] p-10 text-center">
                          <Trash2 className="w-9 h-9 text-slate-400 mx-auto mb-3" />
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Sampah kosong
                          </p>
                          <p className="text-xs text-slate-400 mt-1">
                            File atau folder yang Anda pindahkan ke sampah akan tampil di sini sebelum dihapus permanen.
                          </p>
                        </div>
                      ) : null
                    ) : activeTab === "starred" ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-[#f8fafd] dark:bg-[#181e2e] p-10 text-center">
                        <Star className="w-9 h-9 text-amber-400 mx-auto mb-3" />
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Belum ada file berbintang
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Tandai file penting dengan ikon bintang melalui menu titik tiga agar mudah ditemukan di sini.
                        </p>
                      </div>
                    ) : activeTab === "recent" ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-[#f8fafd] dark:bg-[#181e2e] p-10 text-center">
                        <Clock className="w-9 h-9 text-[#1a56db] mx-auto mb-3 opacity-80" />
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Belum ada aktivitas terbaru
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          File yang baru Anda unggah atau ubah akan muncul otomatis di sini.
                        </p>
                      </div>
                    ) : searchQuery.trim() || typeFilter !== "all" ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-[#f8fafd] dark:bg-[#181e2e] p-10 text-center">
                        <Search className="w-9 h-9 text-slate-400 mx-auto mb-3" />
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Tidak ada file yang cocok
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Coba ubah kata kunci pencarian atau pilih filter jenis file lain.
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-[#f8fafd] dark:bg-[#181e2e] p-10 text-center">
                        <Upload className="w-9 h-9 text-[#1a56db] mx-auto mb-3 opacity-80" />
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                          Belum ada file di sini
                        </p>
                        <p className="text-xs text-slate-400 mt-1 mb-4">
                          Klik tombol &ldquo;Unggah File Baru&rdquo; di sidebar untuk mengunggah
                          dokumen atau foto lossless.
                        </p>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="bg-[#1a56db] hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-full transition"
                        >
                          Unggah File Pertama
                        </button>
                      </div>
                    )
                  ) : viewMode === "grid" ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {filteredFiles.map((file) => {
                        const isSelected = selectedFileId === file.id;
                        return (
                          <div
                            key={file.id}
                            onClick={() => setSelectedFileId(file.id)}
                            onDoubleClick={() => setPreviewFile(file)}
                            className={`cursor-pointer rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                              isSelected
                                ? "border-[#1a56db] bg-[#eaf0fb] dark:bg-[#1f2942]"
                                : "border-slate-100 dark:border-slate-800 bg-[#f8fafd] dark:bg-[#192033] hover:border-slate-200"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <FileTypeIcon category={file.category} mimeType={file.mime_type} name={file.name} />
                              <div className="flex items-center gap-1">
                                {activeTab === "trash" ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleFileTrash(file, false);
                                      }}
                                      title="Pulihkan"
                                      className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                    >
                                      <RotateCcw className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfirmPermanentDelete({
                                          type: "file",
                                          id: file.id,
                                          name: file.name,
                                        });
                                      }}
                                      title="Hapus Permanen"
                                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setPreviewFile(file);
                                      }}
                                      title="Pratinjau"
                                      className="p-1.5 text-slate-400 hover:text-[#1a56db]"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        copyShareLink(file);
                                      }}
                                      title="Salin tautan"
                                      className="p-1.5 text-slate-400 hover:text-[#1a56db]"
                                    >
                                      <Link2 className="w-4 h-4" />
                                    </button>
                                    <a
                                      href={`/api/files/${file.id}/download`}
                                      onClick={(e) => e.stopPropagation()}
                                      title="Unduh"
                                      className="p-1.5 text-slate-400 hover:text-[#1a56db]"
                                    >
                                      <Download className="w-4 h-4" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openSendToChannelModal(file);
                                      }}
                                      title="Kirim ke Channel Publik"
                                      className="p-1.5 text-slate-400 hover:text-[#1a56db]"
                                    >
                                      <Hash className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleFileStar(file);
                                      }}
                                      title={file.is_starred ? "Hapus bintang" : "Tambahkan bintang"}
                                      className={`p-1.5 ${
                                        file.is_starred
                                          ? "text-amber-400"
                                          : "text-slate-400 hover:text-amber-400"
                                      }`}
                                    >
                                      <Star
                                        className={`w-4 h-4 ${
                                          file.is_starred ? "fill-amber-400" : ""
                                        }`}
                                      />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">
                                {file.name}
                              </p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {formatBytes(file.size_bytes)} • {formatDate(file.updated_at)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#192033] overflow-x-auto md:overflow-visible">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
                            <th className="py-2.5 pl-4 pr-3 w-[42%]">{t("Nama", "Name")}</th>
                            <th className="py-2.5 px-3 w-[11%]">{t("Pemilik", "Owner")}</th>
                            <th className="py-2.5 px-3 w-[18%]">{t("Terakhir Diubah", "Last Modified")}</th>
                            <th className="py-2.5 px-3 w-[13%]">{t("Ukuran", "Size")}</th>
                            <th className="py-2.5 pl-3 pr-4 w-[16%] text-right">{t("Aksi", "Actions")}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100/70 dark:divide-slate-800/70">
                          {filteredFiles.map((file) => {
                            const isSelected = selectedFileId === file.id;
                            return (
                              <tr
                                key={file.id}
                                onClick={() => setSelectedFileId(file.id)}
                                onDoubleClick={() => setPreviewFile(file)}
                                className={`cursor-pointer transition ${
                                  isSelected
                                    ? "bg-[#eaf0fb] dark:bg-[#1f2942]"
                                    : "hover:bg-[#f4f7fc] dark:hover:bg-[#1d253b]"
                                }`}
                              >
                                <td className="py-2.5 pl-4 pr-3">
                                  <div className="flex items-center gap-2.5">
                                    <FileTypeIcon category={file.category} mimeType={file.mime_type} name={file.name} />
                                    <span className="text-[13px] font-medium text-slate-700 dark:text-slate-100 truncate max-w-[260px]">
                                      {file.name}
                                    </span>
                                    {file.is_starred === 1 && (
                                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400">
                                  Saya
                                </td>
                                <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {formatDate(file.updated_at)}
                                </td>
                                <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {formatBytes(file.size_bytes)}
                                </td>
                                <td className="py-3 pl-3 pr-4 text-right">
                                  {activeTab === "trash" ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleFileTrash(file, false);
                                        }}
                                        title="Pulihkan"
                                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                      >
                                        <RotateCcw className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setConfirmPermanentDelete({
                                            type: "file",
                                            id: file.id,
                                            name: file.name,
                                          });
                                        }}
                                        title="Hapus Permanen"
                                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ) : (
                                  <div className="relative inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        copyShareLink(file);
                                      }}
                                      title="Salin tautan"
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#1a56db] hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <Link2 className="w-4 h-4" />
                                    </button>
                                    <a
                                      href={`/api/files/${file.id}/download`}
                                      onClick={(e) => e.stopPropagation()}
                                      title="Unduh"
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#1a56db] hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <Download className="w-4 h-4" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openSendToChannelModal(file);
                                      }}
                                      title="Kirim ke Channel Publik"
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#1a56db] hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <Hash className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenMenuId(
                                          openMenuId === file.id ? null : file.id
                                        );
                                      }}
                                      title="Menu lainnya"
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      <MoreHorizontal className="w-4 h-4" />
                                    </button>

                                    {openMenuId === file.id && (
                                      <>
                                        <div
                                          className="fixed inset-0 z-40"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setOpenMenuId(null);
                                          }}
                                        />
                                        <div
                                          onClick={(e) => e.stopPropagation()}
                                          className="absolute right-0 top-full mt-1 w-52 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 py-1.5 z-50 text-left text-xs"
                                        >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setPreviewFile(file);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>Pratinjau</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedFileId(file.id);
                                          setDetailOpen(true);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                                      >
                                        <Info className="w-3.5 h-3.5" />
                                        <span>Detail Item</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openSendToChannelModal(file)}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                                      >
                                        <Hash className="w-3.5 h-3.5" />
                                        <span>Kirim ke Channel Publik</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setTransferFileId(file.id);
                                          setSendTransferOpen(true);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                                      >
                                        <Send className="w-3.5 h-3.5" />
                                        <span>Kirim ke User Langsung</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => toggleFileStar(file)}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                                      >
                                        <Star className="w-3.5 h-3.5" />
                                        <span>
                                          {file.is_starred
                                            ? "Hapus bintang"
                                            : "Tambahkan bintang"}
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openRenameModal(file)}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                        <span>Ubah nama</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openMoveModal(file)}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                                      >
                                        <FolderPlus className="w-3.5 h-3.5" />
                                        <span>Pindahkan ke Folder</span>
                                      </button>
                                      <div className="my-1 border-t border-slate-100 dark:border-slate-700" />
                                      <button
                                        type="button"
                                        onClick={() => toggleFileTrash(file, true)}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Pindahkan ke sampah</span>
                                      </button>
                                    </div>
                                      </>
                                    )}
                                  </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}
          </main>

          {/* DETAIL ITEM INSPECTOR PANEL */}
          {detailOpen &&
            (activeTab === "drive" ||
              activeTab === "photos" ||
              activeTab === "recent" ||
              activeTab === "starred" ||
              activeTab === "trash") && (
              <aside className="hidden lg:flex w-80 border-l border-slate-100 dark:border-slate-800 bg-white dark:bg-[#131826] p-5 flex-col shrink-0 overflow-y-auto">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                    Detail Item
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDetailOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {!selectedFile ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-3 py-12">
                    <div className="w-11 h-11 rounded-full border-2 border-slate-300 dark:border-slate-600 text-slate-400 flex items-center justify-center mb-3">
                      <Info className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white mb-1">
                      Ringkasan Detail
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {folders.length} folder, {files.length} file. Pilih file untuk melihat detail lengkapnya.
                    </p>
                  </div>
                ) : (
                  <div className="py-4 space-y-5">
                    <div className="flex items-center gap-3">
                      <FileTypeIcon category={selectedFile.category} mimeType={selectedFile.mime_type} name={selectedFile.name} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 dark:text-white truncate">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {selectedFile.mime_type}
                        </p>
                      </div>
                    </div>

                    {selectedFile.category === "photo" && (
                      <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/api/files/${selectedFile.id}/download?inline=1`}
                          alt={selectedFile.name}
                          className="w-full h-40 object-cover"
                        />
                      </div>
                    )}

                    <div className="space-y-3 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Ukuran</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {formatBytes(selectedFile.size_bytes)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Lokasi</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[160px]">
                          {activeFolder ? activeFolder.name : "Drive Saya"}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Diubah</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {formatDate(selectedFile.updated_at)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Dibuat</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {formatDate(selectedFile.created_at ?? selectedFile.updated_at)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setPreviewFile(selectedFile)}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Pratinjau</span>
                      </button>
                      <a
                        href={`/api/files/${selectedFile.id}/download`}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => openRenameModal(selectedFile)}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Ganti Nama</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyShareLink(selectedFile)}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Salin Link</span>
                      </button>
                    </div>
                  </div>
                )}
              </aside>
            )}
          </div>
        </div>
      </div>

      {/* New Folder Modal */}
      {newFolderOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateFolder}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 dark:text-white">Folder Baru</h3>
              <button
                type="button"
                onClick={() => setNewFolderOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              required
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nama folder..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
            />
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setNewFolderOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700"
              >
                Buat Folder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Channel Modal */}
      {createChannelOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreateChannel}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-800 dark:text-white">
                Buat Channel Publik Baru
              </h3>
              <button
                type="button"
                onClick={() => setCreateChannelOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Nama Channel
              </label>
              <input
                type="text"
                autoFocus
                required
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
                placeholder="Mis. aset-tim atau file-kuliah"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Deskripsi (opsional)
              </label>
              <input
                type="text"
                value={newChannelDesc}
                onChange={(e) => setNewChannelDesc(e.target.value)}
                placeholder="Berbagi dokumen dan foto proyek bersama..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Undang Anggota {APP_CONFIG.name} (opsional)
              </label>
              <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 p-2.5 space-y-2">
                {availableUsers.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-2">
                    Belum ada anggota lain yang terdaftar.
                  </p>
                ) : (
                  availableUsers.map((u) => {
                    const checked = selectedMemberIds.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 cursor-pointer text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedMemberIds((prev) => [...prev, u.id]);
                            } else {
                              setSelectedMemberIds((prev) =>
                                prev.filter((id) => id !== u.id)
                              );
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-[#1a56db] focus:ring-[#1a56db]"
                        />
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          {u.name}
                        </span>
                        <span className="text-slate-400 truncate">({u.email})</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="relative">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Undang via Email (pisahkan dengan koma, opsional)
              </label>
              <input
                type="text"
                value={inviteEmailsText}
                onFocus={() => setInviteEmailSuggestOpen(true)}
                onBlur={() => setInviteEmailSuggestOpen(false)}
                onChange={(e) => {
                  setInviteEmailsText(e.target.value);
                  setInviteEmailSuggestOpen(true);
                }}
                placeholder="teman@gmail.com, rekan@gmail.com"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
              />
              {(() => {
                const parts = inviteEmailsText.split(",");
                const lastToken = (parts[parts.length - 1] ?? "").trim().toLowerCase();
                if (!inviteEmailSuggestOpen || lastToken.length < 1) return null;
                const matches = availableUsers.filter(
                  (u) =>
                    u.email.toLowerCase().includes(lastToken) ||
                    u.name.toLowerCase().includes(lastToken)
                );
                if (matches.length === 0) return null;
                return (
                  <div className="absolute left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 py-1">
                    {matches.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          const prefix = parts
                            .slice(0, -1)
                            .map((p) => p.trim())
                            .filter(Boolean);
                          const next = [...prefix, u.email].join(", ") + ", ";
                          setInviteEmailsText(next);
                          setInviteEmailSuggestOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-blue-50 dark:hover:bg-slate-700 flex items-center gap-2.5 text-xs"
                      >
                        <div className="w-6 h-6 rounded-full bg-[#1a56db] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-white truncate">
                            {u.name}
                          </p>
                          <p className="text-slate-400 truncate">{u.email}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={allowMemberPost}
                onChange={(e) => setAllowMemberPost(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-[#1a56db] focus:ring-[#1a56db]"
              />
              <span>Izinkan semua anggota mengirim file &amp; pesan chat</span>
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#1a56db] hover:bg-blue-700 text-white text-sm font-semibold transition shadow-sm"
            >
              Buat Channel
            </button>
          </form>
        </div>
      )}

      {/* Join Channel Modal */}
      {joinChannelOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleJoinChannel}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 dark:text-white">Gabung via Kode</h3>
              <button
                type="button"
                onClick={() => setJoinChannelOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              required
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Kode undangan (mis. A1B2C3)"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none uppercase focus:ring-2 focus:ring-[#1a56db]"
            />
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setJoinChannelOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700"
              >
                Gabung
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Send Transfer Modal */}
      {sendTransferOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSendTransfer}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 dark:text-white">
                Kirim File ke Pengguna
              </h3>
              <button
                type="button"
                onClick={() => setSendTransferOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Email Google Penerima
              </label>
              <input
                type="email"
                autoFocus
                required
                value={transferEmail}
                onFocus={() => setTransferEmailSuggestOpen(true)}
                onBlur={() => setTransferEmailSuggestOpen(false)}
                onChange={(e) => {
                  setTransferEmail(e.target.value);
                  setTransferEmailSuggestOpen(true);
                }}
                placeholder="Ketik nama atau Gmail..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
              />
              {(() => {
                const q = transferEmail.trim().toLowerCase();
                if (!transferEmailSuggestOpen || q.length < 1) return null;
                const matches = availableUsers.filter(
                  (u) =>
                    u.email.toLowerCase().includes(q) ||
                    u.name.toLowerCase().includes(q)
                );
                if (matches.length === 0) return null;
                return (
                  <div className="absolute left-0 right-0 mt-1 max-h-44 overflow-y-auto bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 py-1">
                    {matches.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setTransferEmail(u.email);
                          setTransferEmailSuggestOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-blue-50 dark:hover:bg-slate-700 flex items-center gap-2.5 text-xs"
                      >
                        <div className="w-6 h-6 rounded-full bg-[#1a56db] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-white truncate">
                            {u.name}
                          </p>
                          <p className="text-slate-400 truncate">{u.email}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                {pendingTransferLocalFile ? "File dari Komputer" : "Pilih File dari Drive"}
              </label>
              {pendingTransferLocalFile ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-white truncate">
                      {pendingTransferLocalFile.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatBytes(pendingTransferLocalFile.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => transferFileInputRef.current?.click()}
                    className="text-[#1a56db] font-semibold hover:underline shrink-0"
                  >
                    Ganti File
                  </button>
                </div>
              ) : (
                <select
                  required
                  value={transferFileId}
                  onChange={(e) => setTransferFileId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
                >
                  <option value="">-- Pilih file dari Drive --</option>
                  {files.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({formatBytes(f.size_bytes)})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                placeholder="Berikut file dokumen..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Batas Waktu
              </label>
              <select
                value={transferExpiresInHours}
                onChange={(e) => setTransferExpiresInHours(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
              >
                <option value="1">1 Jam</option>
                <option value="24">24 Jam (1 Hari)</option>
                <option value="168">7 Hari</option>
                <option value="720">30 Hari</option>
                <option value="">Tanpa Batas Waktu</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSendTransferOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={sendingTransfer}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sendingTransfer ? "Mengirim..." : "Kirim Sekarang"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Share Folder Modal */}
      {activeShareFolder && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-800 dark:text-white truncate pr-3">
                {t("Bagikan Folder", "Share Folder")}: {folderDisplayName(activeShareFolder.name)}
              </h3>
              <button
                type="button"
                onClick={() => setShareFolderTarget(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleShareFolder} className="space-y-3">
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  {t("Tambah pengguna via Gmail", "Add user via Gmail")}
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={shareFolderEmail}
                    onFocus={() => setShareFolderSuggestOpen(true)}
                    onBlur={() => setShareFolderSuggestOpen(false)}
                    onChange={(e) => {
                      setShareFolderEmail(e.target.value);
                      setShareFolderSuggestOpen(true);
                    }}
                    placeholder={t("Ketik nama atau Gmail...", "Type name or Gmail...")}
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700 shrink-0"
                  >
                    {t("Bagikan", "Share")}
                  </button>
                </div>

                {(() => {
                  const q = shareFolderEmail.trim().toLowerCase();
                  if (!shareFolderSuggestOpen || q.length < 1) return null;
                  const matches = availableUsers.filter(
                    (u) =>
                      u.email.toLowerCase().includes(q) ||
                      u.name.toLowerCase().includes(q)
                  );
                  if (matches.length === 0) return null;
                  return (
                    <div className="absolute left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 py-1">
                      {matches.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setShareFolderEmail(u.email);
                            setShareFolderSuggestOpen(false);
                          }}
                          className="w-full px-3.5 py-2 text-left hover:bg-blue-50 dark:hover:bg-slate-700 flex items-center gap-2.5 text-xs"
                        >
                          <div className="w-6 h-6 rounded-full bg-[#1a56db] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 dark:text-white truncate">
                              {u.name}
                            </p>
                            <p className="text-slate-400 truncate">{u.email}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </form>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                {t("Orang yang memiliki akses", "People with access")}
              </p>
              <div className="flex items-center justify-between text-xs py-1">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-full bg-[#1a56db] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {userInitial}
                  </div>
                  <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {user?.name} ({t("Pemilik", "Owner")})
                  </span>
                </div>
              </div>
              {(activeShareFolder.shared_users ?? []).map((su) => (
                <div
                  key={su.id}
                  className="flex items-center justify-between gap-2 text-xs py-1"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold flex items-center justify-center shrink-0">
                      {su.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {su.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">{su.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnshareFolder(activeShareFolder.id, su.id)}
                    className="text-rose-600 hover:underline font-semibold shrink-0"
                  >
                    {t("Cabut", "Remove")}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Permanent Delete Modal */}
      {confirmPermanentDelete && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 dark:text-white">
                Hapus Permanen?
              </h3>
              <button
                type="button"
                onClick={() => setConfirmPermanentDelete(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Apakah Anda yakin ingin menghapus{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                &ldquo;{confirmPermanentDelete.name}&rdquo;
              </strong>{" "}
              secara permanen? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmPermanentDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmPermanentDelete;
                  setConfirmPermanentDelete(null);
                  if (target.type === "file") {
                    await deleteFilePermanent({ id: target.id } as FileItem);
                  } else {
                    await deleteFolderPermanent({
                      id: target.id,
                      name: target.name,
                    } as FolderItem);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename Folder Modal */}
      {renameFolderTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleRenameFolder}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 dark:text-white">Ubah Nama Folder</h3>
              <button
                type="button"
                onClick={() => setRenameFolderTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              required
              value={renameFolderValue}
              onChange={(e) => setRenameFolderValue(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
            />
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setRenameFolderTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename File Modal */}
      {renameTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleRenameFile}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 dark:text-white">Ganti Nama File</h3>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              required
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
            />
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Move File Modal */}
      {moveTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleMoveFile}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800 dark:text-white">
                Pindahkan ke Folder
              </h3>
              <button
                type="button"
                onClick={() => setMoveTarget(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-3 truncate">
              File: <strong className="text-slate-700 dark:text-slate-200">{moveTarget.name}</strong>
            </p>
            <select
              value={moveFolderId}
              onChange={(e) => setMoveFolderId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
            >
              <option value="">Drive Saya (Root)</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setMoveTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700"
              >
                Pindahkan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Send File to Channel Modal */}
      {sendToChannelFile && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-800 dark:text-white truncate pr-3">
                Kirim &ldquo;{sendToChannelFile.name}&rdquo; ke Channel
              </h3>
              <button
                type="button"
                onClick={() => setSendToChannelFile(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {channels.length === 0 ? (
              <div className="py-7 text-center space-y-3">
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  Anda belum memiliki channel.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                  Buat channel terlebih dahulu dan undang user untuk mengirim file secara publik di alur chat channel.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSendToChannelFile(null);
                    setCreateChannelOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1a56db] hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat Channel Sekarang</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendFileToChannel} className="pt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    Pilih Channel Tujuan
                  </label>
                  <select
                    required
                    value={sendToChannelId}
                    onChange={(e) => setSendToChannelId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
                  >
                    {channels.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        # {ch.name} (Kode: {ch.invite_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    Pesan / Keterangan (opsional)
                  </label>
                  <input
                    type="text"
                    value={sendToChannelNote}
                    onChange={(e) => setSendToChannelNote(e.target.value)}
                    placeholder="Tulis keterangan file..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1a56db]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSendToChannelFile(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1a56db] hover:bg-blue-700 text-white text-xs font-semibold"
                  >
                    <Hash className="w-3.5 h-3.5" />
                    <span>Kirim ke Channel</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Preview File Modal */}
      {previewFile && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <FileTypeIcon category={previewFile.category} mimeType={previewFile.mime_type} name={previewFile.name} />
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-white truncate">
                    {previewFile.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {formatBytes(previewFile.size_bytes)} • {formatDate(previewFile.updated_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/api/files/${previewFile.id}/download`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="relative flex-1 overflow-auto bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 min-h-[380px]">
              {previewLoading && (
                <div className="absolute inset-0 bg-slate-50/90 dark:bg-slate-950/90 flex flex-col items-center justify-center gap-2.5 z-10">
                  <Loader2 className="w-6 h-6 text-[#1a56db] animate-spin" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Memuat &amp; menganalisis isi file ({formatBytes(previewFile.size_bytes)})...
                  </p>
                </div>
              )}
              {previewFile.category === "photo" ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={`/api/files/${previewFile.id}/download?inline=1`}
                  alt={previewFile.name}
                  onLoad={() => setPreviewLoading(false)}
                  onError={() => setPreviewLoading(false)}
                  className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-sm"
                />
              ) : previewFile.mime_type === "application/pdf" ||
                previewFile.name.toLowerCase().endsWith(".pdf") ? (
                <iframe
                  src={`/api/files/${previewFile.id}/download?inline=1`}
                  title={previewFile.name}
                  onLoad={() => setPreviewLoading(false)}
                  className="w-full h-[70vh] rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
                />
              ) : previewFile.mime_type.startsWith("video/") ? (
                <video
                  src={`/api/files/${previewFile.id}/download?inline=1`}
                  controls
                  onLoadedData={() => setPreviewLoading(false)}
                  onError={() => setPreviewLoading(false)}
                  className="max-w-full max-h-[70vh] rounded-lg shadow-sm"
                />
              ) : previewFile.mime_type.startsWith("audio/") ? (
                <audio
                  src={`/api/files/${previewFile.id}/download?inline=1`}
                  controls
                  onLoadedData={() => setPreviewLoading(false)}
                  onError={() => setPreviewLoading(false)}
                  className="w-full max-w-md"
                />
              ) : previewFile.mime_type.startsWith("text/") ||
                /\.(txt|md|json|csv|xml|log|js|ts|tsx|css|html)$/i.test(previewFile.name) ? (
                <iframe
                  src={`/api/files/${previewFile.id}/download?inline=1`}
                  title={previewFile.name}
                  onLoad={() => setPreviewLoading(false)}
                  className="w-full h-[70vh] rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
                />
              ) : (
                <div className="text-center space-y-3">
                  <FileTypeIcon category={previewFile.category} mimeType={previewFile.mime_type} name={previewFile.name} />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Pratinjau langsung belum tersedia untuk tipe file ini ({previewFile.mime_type})
                  </p>
                  <a
                    href={`/api/files/${previewFile.id}/download`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a56db] text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh File</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Upload Progress Card */}
      {uploadTasks.length > 0 && (
        <div className="fixed bottom-5 right-5 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60">
            <span className="text-sm font-bold text-slate-800 dark:text-white">
              {uploadTasks.every((t) => t.status !== "uploading")
                ? `Unggahan Selesai (${uploadTasks.filter((t) => t.status === "done").length}/${uploadTasks.length})`
                : `Mengunggah (${uploadTasks.filter((t) => t.status === "done").length}/${uploadTasks.length})`}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setUploadPanelMinimized((v) => !v)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
                title={uploadPanelMinimized ? "Tampilkan" : "Perkecil"}
              >
                {uploadPanelMinimized ? "▲" : "▼"}
              </button>
              <button
                type="button"
                onClick={() => setUploadTasks([])}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                title="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!uploadPanelMinimized && (
            <div className="p-3 space-y-2.5 max-h-64 overflow-y-auto">
              {uploadTasks.map((task) => {
                const pct =
                  task.total > 0
                    ? Math.min(100, Math.round((task.loaded / task.total) * 100))
                    : task.status === "done"
                      ? 100
                      : 0;
                return (
                  <div
                    key={task.id}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/50 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {task.name}
                      </span>
                      {task.status === "done" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : task.status === "error" ? (
                        <X className="w-4 h-4 text-rose-500 shrink-0" />
                      ) : (
                        <span className="text-[11px] font-semibold text-[#1a56db] shrink-0">
                          {pct}%
                        </span>
                      )}
                    </div>

                    <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          task.status === "done"
                            ? "bg-emerald-500"
                            : task.status === "error"
                              ? "bg-rose-500"
                              : "bg-[#1a56db]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        {task.status === "done"
                          ? `${t("Selesai", "Done")} (${task.totalChunks}/${task.totalChunks})`
                          : task.status === "error"
                            ? t("Gagal mengunggah", "Upload failed")
                            : `Chunk ${task.chunk}/${task.totalChunks}`}
                      </span>
                      <span>
                        {formatBytes(task.loaded)} / {formatBytes(task.total)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Admin Access Requests Modal */}
      {accessRequestsOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#1a56db]" />
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">
                  {t("Persetujuan Akses Pengguna", "User Access Approvals")}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAccessRequestsOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingAccessRequests ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 text-[#1a56db] animate-spin" />
                <span>{t("Memuat daftar pengguna...", "Loading users...")}</span>
              </div>
            ) : accessRequests.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                {t(
                  "Belum ada pengguna lain yang mengajukan akses.",
                  "No other users have requested access yet."
                )}
              </p>
            ) : (
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {accessRequests.map((u) => (
                  <div
                    key={u.id}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#1a56db] text-white font-bold flex items-center justify-center shrink-0">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-white truncate">
                          {u.name}
                        </p>
                        <p className="text-slate-400 truncate">{u.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {u.access_status === "approved" ? (
                        <>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 font-semibold">
                            {t("Disetujui", "Approved")}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAccessDecision(u.id, "rejected")}
                            className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 font-semibold hover:bg-rose-100"
                          >
                            {t("Cabut", "Revoke")}
                          </button>
                        </>
                      ) : u.access_status === "rejected" ? (
                        <>
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 font-semibold">
                            {t("Ditolak", "Rejected")}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAccessDecision(u.id, "approved")}
                            className="px-2.5 py-1 rounded-lg bg-[#1a56db] text-white font-semibold hover:bg-blue-700"
                          >
                            {t("Setujui", "Approve")}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAccessDecision(u.id, "approved")}
                            className="px-3 py-1 rounded-lg bg-[#1a56db] text-white font-semibold hover:bg-blue-700"
                          >
                            {t("Setujui", "Approve")}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAccessDecision(u.id, "rejected")}
                            className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-200"
                          >
                            {t("Tolak", "Reject")}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed right-6 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 z-50 transition-all ${
            uploadTasks.length > 0 ? "bottom-[19rem]" : "bottom-6"
          }`}
        >
          <Copy className="w-3.5 h-3.5 text-blue-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
