"use client";

import { useState, useCallback } from "react";
import { CheckSquare, Square, ChevronRight, ChevronDown, Layers, SplitSquareHorizontal, FileText } from "lucide-react";
import { HeadingNode, ExportMode } from "@/types";

interface OutlineTreeProps {
  headings: HeadingNode[];
  selectedSections: Set<string>;
  exportMode: ExportMode;
  onSelectionChange: (selected: Set<string>) => void;
  onExportModeChange: (mode: ExportMode) => void;
  wordCount: number;
}

export default function OutlineTree({
  headings,
  selectedSections,
  exportMode,
  onSelectionChange,
  onExportModeChange,
  wordCount,
}: OutlineTreeProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const toggleSection = useCallback(
    (id: string) => {
      const next = new Set(selectedSections);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      onSelectionChange(next);
    },
    [selectedSections, onSelectionChange]
  );

  const selectAll = () => {
    onSelectionChange(new Set(headings.map((h) => h.id)));
    onExportModeChange("single");
  };

  const selectNone = () => onSelectionChange(new Set());

  const autoSplitH1 = () => {
    const h1s = headings.filter((h) => h.level === 1);
    onSelectionChange(new Set(h1s.map((h) => h.id)));
    onExportModeChange("auto-split");
  };

  const autoSplitH2 = () => {
    const h2s = headings.filter((h) => h.level <= 2);
    onSelectionChange(new Set(h2s.map((h) => h.id)));
    onExportModeChange("auto-split");
  };

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedCount = selectedSections.size;
  const totalCount = headings.length;

  return (
    <div className="flex flex-col h-full" style={{ gap: 0 }}>
      {/* Header */}
      <div style={{ padding: "16px 16px 12px" }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
          <h3
            style={{
              fontFamily: "'Instrument Serif', serif",
              fontStyle: "italic",
              fontSize: "1.05rem",
              color: "var(--accent-forest)",
            }}
          >
            Document Outline
          </h3>
          <span
            className="badge badge-clay"
            style={{ fontSize: "0.7rem" }}
          >
            {selectedCount}/{totalCount} selected
          </span>
        </div>

        {/* Word count */}
        <p style={{ fontSize: "0.75rem", color: "var(--text-subtle)" }}>
          {wordCount.toLocaleString()} words
        </p>
      </div>

      <div className="divider" style={{ margin: "0 16px" }} />

      {/* Quick-select presets */}
      <div style={{ padding: "10px 16px", display: "flex", flexWrap: "wrap", gap: 6 }}>
        <button
          onClick={selectAll}
          className="btn-ghost"
          style={{ fontSize: "0.75rem", padding: "5px 10px", display: "flex", alignItems: "center", gap: 4 }}
          id="select-all-btn"
        >
          <CheckSquare size={12} /> All
        </button>
        <button
          onClick={selectNone}
          className="btn-ghost"
          style={{ fontSize: "0.75rem", padding: "5px 10px", display: "flex", alignItems: "center", gap: 4 }}
          id="select-none-btn"
        >
          <Square size={12} /> None
        </button>
        <button
          onClick={autoSplitH1}
          className="btn-ghost"
          style={{ fontSize: "0.75rem", padding: "5px 10px", display: "flex", alignItems: "center", gap: 4 }}
          id="split-h1-btn"
        >
          <SplitSquareHorizontal size={12} /> Split H1
        </button>
        <button
          onClick={autoSplitH2}
          className="btn-ghost"
          style={{ fontSize: "0.75rem", padding: "5px 10px", display: "flex", alignItems: "center", gap: 4 }}
          id="split-h2-btn"
        >
          <Layers size={12} /> Split H2
        </button>
      </div>

      {/* Export mode selector */}
      <div style={{ padding: "0 16px 10px" }}>
        <div
          style={{
            display: "flex",
            background: "rgba(26,24,22,0.05)",
            borderRadius: 10,
            padding: 3,
            gap: 2,
          }}
        >
          {(["single", "auto-split", "custom"] as ExportMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => onExportModeChange(mode)}
              style={{
                flex: 1,
                fontSize: "0.72rem",
                fontWeight: 600,
                padding: "5px 4px",
                border: "none",
                borderRadius: 8,
                cursor: "pointer",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                transition: "all 0.2s ease",
                background: exportMode === mode ? "white" : "transparent",
                color: exportMode === mode ? "var(--accent-forest)" : "var(--text-muted)",
                boxShadow: exportMode === mode ? "0 1px 6px rgba(26,24,22,0.1)" : "none",
              }}
              id={`export-mode-${mode}`}
            >
              {mode === "single" ? "Single" : mode === "auto-split" ? "Auto-Split" : "Custom"}
            </button>
          ))}
        </div>
      </div>

      <div className="divider" style={{ margin: "0 16px" }} />

      {/* Heading tree */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 10px 12px" }}>
        {headings.length === 0 ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              padding: "24px 16px",
              color: "var(--text-subtle)",
              textAlign: "center",
            }}
          >
            <FileText size={28} style={{ opacity: 0.4 }} />
            <p style={{ fontSize: "0.82rem" }}>No headings found.<br />The document will export as-is.</p>
          </div>
        ) : (
          headings.map((node, idx) => (
            <HeadingRow
              key={node.id}
              node={node}
              isSelected={selectedSections.has(node.id)}
              isCollapsed={collapsed.has(node.id)}
              onToggle={toggleSection}
              onCollapse={toggleCollapse}
              animDelay={idx * 30}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface HeadingRowProps {
  node: HeadingNode;
  isSelected: boolean;
  isCollapsed: boolean;
  onToggle: (id: string) => void;
  onCollapse: (id: string) => void;
  animDelay: number;
}

function HeadingRow({ node, isSelected, onToggle, animDelay }: HeadingRowProps) {
  const indentPx = (node.level - 1) * 16;

  const levelDot = {
    1: { size: 8, color: "var(--accent-forest)" },
    2: { size: 6, color: "var(--accent-clay)" },
    3: { size: 4, color: "var(--text-subtle)" },
  }[node.level];

  return (
    <div
      className={`heading-node ${isSelected ? "selected" : ""} animate-fade-in`}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 8,
        padding: "6px 8px",
        marginLeft: indentPx,
        animationDelay: `${animDelay}ms`,
      }}
      onClick={() => onToggle(node.id)}
      role="checkbox"
      aria-checked={isSelected}
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" || e.key === " " ? onToggle(node.id) : null}
      id={`heading-${node.id}`}
    >
      {/* Checkbox */}
      <div style={{ marginTop: 3, flexShrink: 0 }}>
        {isSelected ? (
          <CheckSquare size={15} style={{ color: "var(--accent-clay)" }} />
        ) : (
          <Square size={15} style={{ color: "var(--text-subtle)" }} />
        )}
      </div>

      {/* Level dot */}
      <div
        style={{
          width: levelDot.size,
          height: levelDot.size,
          borderRadius: "50%",
          background: levelDot.color,
          flexShrink: 0,
          marginTop: node.level === 1 ? 5 : node.level === 2 ? 6 : 7,
        }}
      />

      {/* Text */}
      <span
        style={{
          fontSize: node.level === 1 ? "0.88rem" : node.level === 2 ? "0.82rem" : "0.77rem",
          fontWeight: node.level === 1 ? 600 : node.level === 2 ? 500 : 400,
          color: isSelected
            ? node.level === 1 ? "var(--accent-forest)" : "var(--text-charcoal)"
            : "var(--text-muted)",
          lineHeight: 1.4,
          fontFamily: node.level === 1 ? "'Instrument Serif', serif" : "'Plus Jakarta Sans', sans-serif",
          fontStyle: node.level === 1 ? "italic" : "normal",
          transition: "color 0.15s ease",
        }}
      >
        {node.text}
      </span>
    </div>
  );
}
