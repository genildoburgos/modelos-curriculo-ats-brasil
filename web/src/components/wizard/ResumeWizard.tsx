"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileCheck2,
  FileText,
  HelpCircle,
  Trash2,
} from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { buildResumeArtifact } from "@/lib/api";
import { EMPTY_RESUME, type ResumeData } from "@/types/resume";
import FaqSection from "./FaqSection";
import GeneratedResult from "./GeneratedResult";
import Step1Data from "./Step1Data";

const STORAGE_KEY = "curriculo_ats_br_draft_v2";

export default function ResumeWizard() {
  const [dataOpen, setDataOpen] = useState(true);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadedFmt, setDownloadedFmt] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [importToast, setImportToast] = useState<string | null>(null);
  const [data, setData] = useState<ResumeData>(EMPTY_RESUME);
  const [debouncedData, setDebouncedData] = useState<ResumeData>(EMPTY_RESUME);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ResumeData;
          if (parsed?.basics) {
            setData(parsed);
            setDebouncedData(parsed);
          }
        }
      } catch {
        // ignora rascunho inválido
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignora erro de quota
    }
    const timer = setTimeout(() => setDebouncedData(data), 250);
    return () => clearTimeout(timer);
  }, [data]);

  const hasAnyData = Boolean(
    data.basics.name.trim() ||
      data.basics.email.trim() ||
      data.summary.trim() ||
      data.experience.length > 0
  );
  const hasRequired = Boolean(data.basics.name.trim() && data.basics.email.trim());

  const safeSlug =
    (data.basics.name || "curriculo")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "curriculo";

  const handleDownload = async (format: "pdf" | "docx" | "md") => {
    setDownloading(format);
    setDownloadError(null);
    setDownloadedFmt(null);
    try {
      const { blob, filename } = await buildResumeArtifact(data, format, safeSlug);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloadedFmt(format);
      setTimeout(() => setDownloadedFmt((cur) => (cur === format ? null : cur)), 3000);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Erro ao gerar arquivo.");
    } finally {
      setDownloading(null);
    }
  };

  const handleGenerate = () => {
    setHasGenerated(true);
    setTimeout(() => {
      document.getElementById("resultado-curriculo")?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  };

  const handleEditFromResult = () => {
    setDataOpen(true);
    document.getElementById("cartao-criador")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleConfirmClear = () => {
    setData(EMPTY_RESUME);
    setDebouncedData(EMPTY_RESUME);
    setHasGenerated(false);
    setDataOpen(true);
    setConfirmClearOpen(false);
  };

  const disabledHint = hasRequired ? undefined : "Preencha nome e e-mail para liberar";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Barra superior sticky com ações globais de exportação */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 shadow-xs">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-base sm:text-lg font-bold tracking-tight">
              Criador de Currículo Gratuito
            </h1>
            <p className="text-[11px] text-slate-300 hidden sm:block">
              Preencha ao lado, personalize o estilo e baixe em PDF ou Word
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!hasRequired || downloading !== null}
              title={disabledHint || "Baixar em Word (.docx)"}
              onClick={() => handleDownload("docx")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed transition"
            >
              {downloadedFmt === "docx" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Word baixado
                </>
              ) : (
                <>
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  {downloading === "docx" ? "Gerando..." : "Baixar Word"}
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!hasRequired || downloading !== null}
              title={disabledHint || "Baixar em PDF (Recomendado)"}
              onClick={() => handleDownload("pdf")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-45 disabled:cursor-not-allowed transition"
            >
              {downloadedFmt === "pdf" ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  PDF baixado
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {downloading === "pdf" ? "Gerando..." : "Baixar PDF"}
                </>
              )}
            </button>

            <a
              href="#duvidas-frequentes"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Ajuda e guias</span>
            </a>
          </div>
        </div>
      </header>

      {downloadError ? (
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-4">
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {downloadError}
          </p>
        </div>
      ) : null}

      {/* Grid 5fr / 7fr (~42% / 58%) no desktop */}
      <main className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-6 space-y-10">
        <div className="grid gap-6 lg:grid-cols-[5fr_7fr] items-start">
          {/* Coluna esquerda: Input/Controle */}
          <section
            id="cartao-criador"
            aria-label="Formulário do currículo"
            className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-4"
          >
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <button
                type="button"
                aria-expanded={dataOpen}
                onClick={() => setDataOpen((v) => !v)}
                className="w-full px-4 py-3 bg-slate-50/70 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 transition"
              >
                <div className="flex items-center gap-2.5">
                  {!dataOpen && data.basics.name.trim() ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  ) : null}
                  <span className="font-serif text-sm sm:text-base font-bold text-slate-900">
                    Seus dados
                  </span>
                </div>
                {dataOpen ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                )}
              </button>

              {dataOpen ? (
                <div className="p-3.5 sm:p-4 border-t border-slate-100">
                  <Step1Data
                    data={data}
                    onChange={setData}
                    onCompleteStep={handleGenerate}
                    onImportedSuccess={() => {
                      setImportToast("Dados importados! Revise os passos à esquerda ou baixe seu currículo.");
                      setTimeout(() => setImportToast(null), 5000);
                    }}
                  />
                </div>
              ) : null}
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={!hasAnyData}
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Limpar dados
              </button>

              <button
                type="button"
                onClick={handleGenerate}
                className="lg:hidden inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E4194] transition-colors shadow-xs"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                {hasGenerated ? "Atualizar currículo" : "Gerar currículo"}
              </button>
            </div>
          </section>

          {/* Coluna direita: Palco/Canvas sticky */}
          <div className={`lg:sticky lg:top-20 ${hasGenerated ? "block" : "hidden lg:block"}`}>
            <GeneratedResult
              data={debouncedData}
              onChange={(next) => {
                setData(next);
                setDebouncedData(next);
              }}
              onEdit={handleEditFromResult}
              onDownloadMd={() => handleDownload("md")}
              downloadingMd={downloading === "md"}
            />
          </div>
        </div>

        <FaqSection />
      </main>

      <ConfirmModal
        open={confirmClearOpen}
        title="Limpar todos os dados?"
        description="Essa ação apaga todas as informações que você preencheu até agora. Você não poderá desfazer."
        confirmLabel="Sim, limpar tudo"
        onConfirm={handleConfirmClear}
        onCancel={() => setConfirmClearOpen(false)}
      />

      {importToast ? (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 max-w-sm rounded-xl border border-emerald-200 bg-white px-4 py-3 shadow-lg flex items-center gap-2.5 text-xs text-slate-800"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
          <span>{importToast}</span>
          <button
            type="button"
            aria-label="Fechar aviso"
            onClick={() => setImportToast(null)}
            className="ml-1 text-slate-400 hover:text-slate-700 font-bold"
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  );
}
