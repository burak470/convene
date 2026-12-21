import { useState } from "react";

const MAX_PDF_BYTES = 20 * 1024 * 1024; // spring.servlet.multipart.max-file-size

export interface PdfFileInputProps {
  file: File | null;
  onChange: (file: File | null) => void;
  accent?: "default" | "emerald";
}

const formatSize = (bytes: number): string =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export const PdfFileInput = ({ file, onChange, accent = "default" }: PdfFileInputProps) => {
  const [error, setError] = useState<string | null>(null);

  const handleSelect = (selected: File | undefined) => {
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are accepted.");
      onChange(null);
    } else if (selected.size > MAX_PDF_BYTES) {
      setError("The PDF file cannot be larger than 20 MB.");
      onChange(null);
    } else {
      setError(null);
      onChange(selected);
    }
  };

  return (
    <div
      className={`p-4 rounded-xl border border-dashed bg-black/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
        accent === "emerald" ? "border-emerald-500/30" : "border-white/20"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-2xl">📄</span>
        <div className="min-w-0">
          <div className="text-[#f2e7d5] font-medium truncate">
            {file ? file.name : "No file selected"}
          </div>
          <div className={`text-[11px] ${error ? "text-rose-300" : "text-[#86868b]"}`}>
            {error ?? (file ? `${formatSize(file.size)} · PDF` : "PDF, up to 20 MB")}
          </div>
        </div>
      </div>
      <label className="px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 focus-within:border-[#fcd386] text-[#f2e7d5] text-xs cursor-pointer self-start sm:self-auto shrink-0">
        Choose File
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            handleSelect(e.target.files?.[0]);
            e.target.value = ""; // lets the same file be picked again
          }}
        />
      </label>
    </div>
  );
};
