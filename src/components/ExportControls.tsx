"use client";

import { useState } from "react";
import { Download, FileText, FileType, Loader2, Zap, Archive } from "lucide-react";
import { FileFormat, ExportMode, HeadingNode, StyleConfig } from "@/types";
import { generateMarkdown } from "@/lib/generators/mdGenerator";
import { generateDocx } from "@/lib/generators/docxGenerator";
import { generatePdf } from "@/lib/generators/pdfGenerator";
import { compileSelectedSections } from "@/lib/headingExtractor";
import JSZip from "jszip";

interface ExportControlsProps {
  markdown: string;
  headings: HeadingNode[];
  selectedSections: Set<string>;
  exportMode: ExportMode;
  styleConfig: StyleConfig;
  documentTitle: string;
  onFormatChange: (f: FileFormat) => void;
  exportFormat: FileFormat;
}

export default function ExportControls({
  markdown,
  headings,
  selectedSections,
  exportMode,
  styleConfig,
  documentTitle,
  onFormatChange,
  exportFormat,
}: ExportControlsProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState("");

  const safeFileName = documentTitle.replace(/[^a-z0-9_-]/gi, "_").slice(0, 40);
  const multiFile = exportMode === "auto-split" && selectedSections.size > 1;

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const generateFile = async (content: string): Promise<Blob> => {
    switch (exportFormat) {
      case "md":
        return generateMarkdown(content);
      case "docx":
        return generateDocx(content, styleConfig);
      case "pdf":
        return generatePdf(content, styleConfig);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportStatus("Preparing content...");

    try {
      if (multiFile) {
        // Multi-file ZIP export
        setExportStatus("Building sections...");
        const zip = new JSZip();

        const selectedHeadings = headings.filter((h) => selectedSections.has(h.id));

        for (let i = 0; i < selectedHeadings.length; i++) {
          const node = selectedHeadings[i];
          const content = markdown.slice(node.startIndex, node.endIndex).trim();
          const fileName = `${String(i + 1).padStart(2, "0")}_${node.text
            .replace(/[^a-z0-9]/gi, "_")
            .slice(0, 30)}.${exportFormat}`;

          setExportStatus(`Generating ${i + 1}/${selectedHeadings.length}...`);
          const blob = await generateFile(content);
          zip.file(fileName, blob);
        }

        setExportStatus("Compressing ZIP...");
        const zipBlob = await zip.generateAsync({ type: "blob" });
        downloadBlob(zipBlob, `${safeFileName}_sections.zip`);
      } else {
        // Single file export
        const content =
          selectedSections.size > 0
            ? compileSelectedSections(markdown, headings, selectedSections)
            : markdown;

        setExportStatus(`Generating ${exportFormat.toUpperCase()}...`);
        const blob = await generateFile(content);
        downloadBlob(blob, `${safeFileName}.${exportFormat}`);
      }

      setExportStatus("Done! ✓");
      setTimeout(() => setExportStatus(""), 2000);
    } catch (err) {
      console.error(err);
      setExportStatus("Export failed. Try a different format.");
      setTimeout(() => setExportStatus(""), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  const formats: { id: FileFormat; label: string; icon: React.ReactNode; desc: string }[] = [
    { id: "md", label: "Markdown", icon: <FileText size={14} />, desc: ".md file" },
    { id: "docx", label: "Word", icon: <FileType size={14} />, desc: ".docx file" },
    { id: "pdf", label: "PDF", icon: <FileType size={14} />, desc: ".pdf file" },
  ];

  return (
    <div
      style={{
        padding: "14px 16px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      {/* Section info */}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {multiFile ? (
          <Archive size={14} style={{ color: "var(--accent-clay)" }} />
        ) : (
          <Download size={14} style={{ color: "var(--accent-forest)" }} />
        )}
        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 500 }}>
          {multiFile
            ? `ZIP: ${selectedSections.size} separate files`
            : selectedSections.size > 0
            ? `${selectedSections.size} section${selectedSections.size > 1 ? "s" : ""} → single file`
            : "Full document"}
        </span>
        {styleConfig && Object.keys(styleConfig).length > 0 && (
          <span className="badge badge-clay" style={{ fontSize: "0.65rem", marginLeft: "auto" }}>
            <Zap size={9} /> styled
          </span>
        )}
      </div>

      {/* Format selector */}
      <div style={{ display: "flex", gap: 6 }}>
        {formats.map((f) => (
          <button
            key={f.id}
            onClick={() => onFormatChange(f.id)}
            style={{
              flex: 1,
              padding: "8px 6px",
              borderRadius: 10,
              border: exportFormat === f.id
                ? "1.5px solid var(--accent-clay)"
                : "1.5px solid rgba(26,24,22,0.12)",
              background: exportFormat === f.id
                ? "rgba(168,90,56,0.08)"
                : "rgba(255,255,255,0.4)",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 3,
              transition: "all 0.2s ease",
            }}
            id={`format-${f.id}-btn`}
          >
            <span style={{ color: exportFormat === f.id ? "var(--accent-clay)" : "var(--text-muted)" }}>
              {f.icon}
            </span>
            <span style={{
              fontSize: "0.72rem",
              fontWeight: 600,
              color: exportFormat === f.id ? "var(--accent-clay-dark)" : "var(--text-muted)",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}>
              {f.label}
            </span>
            <span style={{ fontSize: "0.65rem", color: "var(--text-subtle)" }}>{f.desc}</span>
          </button>
        ))}
      </div>

      {/* Export button */}
      <button
        onClick={handleExport}
        disabled={isExporting}
        className="btn-clay"
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          padding: "12px",
          fontSize: "0.9rem",
          opacity: isExporting ? 0.8 : 1,
        }}
        id="export-btn"
        aria-label="Export document"
      >
        {isExporting ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            {exportStatus || "Exporting..."}
          </>
        ) : multiFile ? (
          <>
            <Archive size={16} />
            Export as ZIP ({selectedSections.size} files)
          </>
        ) : (
          <>
            <Download size={16} />
            Export {exportFormat.toUpperCase()}
          </>
        )}
      </button>
    </div>
  );
}
