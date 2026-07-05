// Core document types shared across DocCraft AI

export type FileFormat = "docx" | "pdf" | "md";
export type ExportMode = "single" | "auto-split" | "custom";

export interface HeadingNode {
  id: string;
  level: 1 | 2 | 3;
  text: string;
  startIndex: number;
  endIndex: number;
  children?: HeadingNode[];
}

export interface ParsedDocument {
  markdown: string;
  headings: HeadingNode[];
  title: string;
  wordCount: number;
  rawFile?: File;
  format: FileFormat;
}

export interface StyleConfig {
  heading1?: {
    color?: string;
    fontSize?: number;
    fontFamily?: string;
    bold?: boolean;
    italic?: boolean;
  };
  heading2?: {
    color?: string;
    fontSize?: number;
    fontFamily?: string;
    bold?: boolean;
    italic?: boolean;
  };
  heading3?: {
    color?: string;
    fontSize?: number;
    fontFamily?: string;
  };
  body?: {
    fontFamily?: string;
    fontSize?: number;
    color?: string;
    lineHeight?: number;
  };
  page?: {
    marginInch?: number;
    marginTopInch?: number;
    marginBottomInch?: number;
    marginLeftInch?: number;
    marginRightInch?: number;
  };
  code?: {
    fontFamily?: string;
    backgroundColor?: string;
    color?: string;
  };
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isLoading?: boolean;
}

export interface ExportOptions {
  format: FileFormat;
  mode: ExportMode;
  selectedSections: Set<string>;
  styleConfig?: StyleConfig;
}

export interface AppState {
  stage: "landing" | "workspace";
  document: ParsedDocument | null;
  selectedSections: Set<string>;
  exportFormat: FileFormat;
  exportMode: ExportMode;
  styleConfig: StyleConfig;
  chatMessages: ChatMessage[];
  isProcessing: boolean;
  processingStatus: string;
}
