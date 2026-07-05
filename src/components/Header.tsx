"use client";

import { FileText, GitBranch, Sparkles, Zap } from "lucide-react";

interface HeaderProps {
  onReset?: () => void;
  showReset?: boolean;
}

export default function Header({ onReset, showReset }: HeaderProps) {
  return (
    <header
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 animate-fade-in"
      style={{ width: "min(92vw, 760px)" }}
    >
      <div className="nav-capsule flex items-center justify-between px-5 py-3">
        {/* Logo */}
        <button
          onClick={onReset}
          className="flex items-center gap-2.5 group"
          style={{ background: "none", border: "none", cursor: "pointer" }}
          aria-label="DocCraft AI home"
        >
          <div
            className="flex items-center justify-center w-8 h-8 rounded-xl"
            style={{ background: "var(--accent-forest)" }}
          >
            <FileText size={16} color="#A8D5B5" strokeWidth={2} />
          </div>
          <span
            style={{
              fontFamily: "'Instrument Serif', serif",
              fontSize: "1.1rem",
              fontStyle: "italic",
              color: "var(--accent-forest)",
              letterSpacing: "-0.02em",
            }}
          >
            DocCraft AI
          </span>
        </button>

        {/* Center badge */}
        <div className="badge badge-clay flex items-center gap-1.5">
          <Zap size={11} />
          <span>Client-First · No Upload</span>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {showReset && onReset && (
            <button
              onClick={onReset}
              className="btn-ghost"
              style={{ fontSize: "0.8rem", padding: "6px 14px" }}
            >
              ← New File
            </button>
          )}
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 btn-ghost"
            style={{ fontSize: "0.8rem", padding: "6px 14px", textDecoration: "none" }}
          >
            <GitBranch size={14} />
            <span>GitHub</span>
          </a>
          <div className="badge badge-forest flex items-center gap-1">
            <Sparkles size={10} />
            <span>AI</span>
          </div>
        </div>
      </div>
    </header>
  );
}
