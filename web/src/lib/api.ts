import type { ResumeData } from "@/types/resume";

export async function importResumeFile(file: File): Promise<ResumeData> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch("/api/import", { method: "POST", body: formData });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.detail || "Não foi possível ler este arquivo.");
  }
  return json.data as ResumeData;
}

export async function buildResumeArtifact(
  data: ResumeData,
  format: "pdf" | "docx" | "md",
  filename = "curriculo"
): Promise<{ blob: Blob; filename: string }> {
  const res = await fetch("/api/build", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data, format, filename }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Verifique seu nome e e-mail antes de baixar.");
  }
  const blob = await res.blob();
  return { blob, filename: `${filename}.${format}` };
}
