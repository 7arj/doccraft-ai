"use client";

import { useCallback, useState } from "react";
import { Upload, FileText, File, FileCode, AlertCircle, Loader2 } from "lucide-react";
import { ParsedDocument } from "@/types";
import { parseMd } from "@/lib/parsers/mdParser";
import { parseDocx } from "@/lib/parsers/docxParser";
import { parsePdf } from "@/lib/parsers/pdfParser";

interface UploadZoneProps {
  onDocumentParsed: (doc: ParsedDocument) => void;
}

const ACCEPTED_TYPES = {
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/pdf": "pdf",
  "text/markdown": "md",
  "text/plain": "md", // .md files may come as text/plain
} as const;

const ACCEPTED_EXTENSIONS = [".docx", ".pdf", ".md"];

export default function UploadZone({ onDocumentParsed }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState("");
  const [error, setError] = useState<string | null>(null);

  const processFile = useCallback(
    async (file: File) => {
      setError(null);
      const ext = file.name.split(".").pop()?.toLowerCase();

      if (!ext || !ACCEPTED_EXTENSIONS.includes(`.${ext}`)) {
        setError(`Unsupported file type ".${ext}". Please upload a .docx, .pdf, or .md file.`);
        return;
      }

      setIsProcessing(true);
      setProcessingStatus(`Reading ${file.name}...`);

      try {
        let doc: ParsedDocument;

        if (ext === "md") {
          setProcessingStatus("Parsing Markdown...");
          doc = await parseMd(file);
        } else if (ext === "docx") {
          setProcessingStatus("Extracting DOCX content...");
          doc = await parseDocx(file);
        } else if (ext === "pdf") {
          setProcessingStatus("Extracting PDF text...");
          doc = await parsePdf(file);
        } else {
          throw new Error("Unsupported format");
        }

        setProcessingStatus("Building outline...");
        await new Promise((r) => setTimeout(r, 400)); // brief pause for UX

        onDocumentParsed(doc);
      } catch (err) {
        console.error(err);
        setError(
          err instanceof Error
            ? err.message
            : "Failed to parse file. Please try again."
        );
      } finally {
        setIsProcessing(false);
        setProcessingStatus("");
      }
    },
    [onDocumentParsed]
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = ""; // reset input
  };

  return (
    <div
      className={`upload-card ${isDragging ? "dragging" : ""} relative overflow-hidden`}
      style={{ padding: "48px 40px", width: "100%", maxWidth: 580 }}
      onDragEnter={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
      onDrop={onDrop}
      id="upload-zone"
      role="region"
      aria-label="File upload zone"
    >
      {/* Decorative inner glow when dragging */}
      {isDragging && (
        <div
          className="absolute inset-0 rounded-3xl pointer-events-none"
          style={{
            background: "radial-gradient(ellipse at center, rgba(168,90,56,0.08) 0%, transparent 70%)",
          }}
        />
      )}

      <div className="flex flex-col items-center text-center gap-5">
        {/* Icon cluster */}
        <div className="relative">
          <div
            className="flex items-center justify-center w-20 h-20 rounded-2xl animate-float"
            style={{
              background: "rgba(255,255,255,0.6)",
              border: "1.5px solid rgba(255,255,255,0.7)",
              boxShadow: "0 8px 24px rgba(26,24,22,0.08)",
            }}
          >
            {isProcessing ? (
              <Loader2 size={36} style={{ color: "var(--accent-clay)" }} className="animate-spin" />
            ) : (
              <Upload size={36} style={{ color: "var(--accent-clay)" }} strokeWidth={1.5} />
            )}
          </div>

          {/* Format badges */}
          {!isProcessing && (
            <>
              <div
                className="absolute -top-2 -right-3 badge badge-forest animate-fade-in"
                style={{ fontSize: "0.65rem", gap: "3px" }}
              >
                <FileText size={9} /> .docx
              </div>
              <div
                className="absolute -bottom-2 -left-3 badge badge-clay animate-fade-in delay-100"
                style={{ fontSize: "0.65rem", gap: "3px" }}
              >
                <File size={9} /> .pdf
              </div>
              <div
                className="absolute top-1/2 -right-8 -translate-y-1/2 badge"
                style={{
                  fontSize: "0.65rem",
                  gap: "3px",
                  background: "rgba(26,24,22,0.07)",
                  color: "var(--text-muted)",
                  border: "1px solid rgba(26,24,22,0.1)",
                }}
              >
                <FileCode size={9} /> .md
              </div>
            </>
          )}
        </div>

        {/* Title & description */}
        <div>
          <h2
            style={{
              fontFamily: "'Instrument Serif', serif",
              fontSize: "1.75rem",
              fontStyle: "italic",
              color: "var(--accent-forest)",
              marginBottom: "0.5rem",
              lineHeight: 1.2,
            }}
          >
            {isProcessing ? processingStatus : isDragging ? "Drop it here" : "Drop your document"}
          </h2>
          {!isProcessing && (
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: 1.6 }}>
              Upload a <strong>.docx</strong>, <strong>.pdf</strong>, or <strong>.md</strong> file
              to convert, split, and style it with AI.
              <br />
              <span style={{ fontSize: "0.8rem", color: "var(--text-subtle)" }}>
                All parsing happens in your browser — your file never leaves your device.
              </span>
            </p>
          )}

          {isProcessing && (
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
              Parsing locally in your browser...
            </p>
          )}
        </div>

        {/* Error display */}
        {error && (
          <div
            className="flex items-start gap-2 animate-scale-in"
            style={{
              background: "rgba(168,90,56,0.1)",
              border: "1px solid rgba(168,90,56,0.25)",
              borderRadius: 12,
              padding: "10px 14px",
              color: "var(--accent-clay-dark)",
              fontSize: "0.85rem",
              width: "100%",
              textAlign: "left",
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Upload button */}
        {!isProcessing && (
          <div className="flex flex-col items-center gap-3 w-full">
            <label
              htmlFor="file-input"
              className="btn-clay w-full"
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", cursor: "pointer" }}
            >
              <Upload size={16} />
              Browse Files
            </label>
            <input
              id="file-input"
              type="file"
              accept=".docx,.pdf,.md,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={onFileInput}
              style={{ display: "none" }}
              aria-label="Upload document file"
            />
            <p style={{ color: "var(--text-subtle)", fontSize: "0.78rem" }}>
              or drag & drop anywhere above · max 50MB
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
