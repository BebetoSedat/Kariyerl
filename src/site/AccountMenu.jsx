import { useEffect, useRef, useState } from "react";
import {
  UserRound,
  Settings,
  LayoutDashboard,
  Bookmark,
  FileText,
  Users,
  Building2,
  ShieldCheck,
  LogOut,
  ChevronDown,
  HelpCircle,
  Moon,
  Sun,
} from "lucide-react";
import { hashFor } from "../navigation.js";
import "./account.css";
import Avatar from "./Avatar.jsx";
import { useTheme, setTheme } from "./theme.js";
export default function AccountMenu({ user, onNavigate, onLogout }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false),
    root = useRef(null),
    trigger = useRef(null),
    panel = useRef(null);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector("[role=menuitem]")?.focus();
    const outside = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false);
    };
    const escape = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open]);
  const items = [
    ...(user.accountType === "employer"
      ? [
          ["employer", "İşveren paneli", LayoutDashboard],
          ["employer-jobs", "İlanlarım", FileText],
          ["employer-applications", "Gelen başvurular", Users],
          ["company", "Şirket profili", Building2],
        ]
      : [
          ["profile", "Profilimi düzenle", UserRound],
          ["career", "Kariyer panelim", LayoutDashboard],
          ["saved", "Kaydedilen ilanlar", Bookmark],
          ["applications", "Başvurularım", FileText],
        ]),
    ["settings", "Hesap ayarları", Settings],
    ...(user.role === "admin"
      ? [["admin", "Yönetim paneli", ShieldCheck]]
      : []),
    ["contact", "Destek ve iletişim", HelpCircle],
  ];
  function keys(e) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const nodes = [...panel.current.querySelectorAll("[role=menuitem]")],
      at = nodes.indexOf(document.activeElement);
    nodes[
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? nodes.length - 1
          : (at + (e.key === "ArrowDown" ? 1 : -1) + nodes.length) %
            nodes.length
    ]?.focus();
  }
  return (
    <div
      className="account-control"
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        className="account-trigger"
        aria-label={"Hesap menüsü: " + (user.name || user.username)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Avatar user={user} />
        <span className="account-trigger-name">
          <strong>{user.name || user.username}</strong>
          <small>
            {user.role === "admin"
              ? "Yönetici hesabı"
              : user.accountType === "employer"
                ? "İşveren hesabı"
                : "İş arayan hesabı"}
          </small>
        </span>
        <ChevronDown size={14} className={open ? "is-open" : ""} />
      </button>
      {open && (
        <div
          ref={panel}
          id="account-menu"
          className="account-dropdown"
          role="menu"
          aria-label="Hesap seçenekleri"
          onKeyDown={keys}
        >
          <div className="account-identity">
            <strong>{user.name}</strong>
            <span>@{user.username}</span>
            <small>{user.email}</small>
          </div>
          {items.map(([key, label, Icon]) => (
            <a
              role="menuitem"
              href={hashFor(key)}
              key={key}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                setOpen(false);
                onNavigate(key);
                if (key === "profile")
                  window.dispatchEvent(new Event("open-career-profile"));
              }}
            >
              <Icon size={17} />
              {label}
              {key === "admin" && (
                <span className="account-admin-tag">Admin</span>
              )}
            </a>
          ))}
          <div className="account-menu-bottom">
            <button
              role="menuitem"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              Görünüm: {theme === "dark" ? "Açık tema" : "Koyu tema"}
            </button>
            <button
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
            >
              <LogOut size={17} /> Güvenli çıkış
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
