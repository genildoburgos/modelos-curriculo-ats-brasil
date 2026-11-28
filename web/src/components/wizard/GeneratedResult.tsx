"use client";

import { useState } from "react";
import { ChevronDown, PenLine, SlidersHorizontal } from "lucide-react";
import type { ResumeData, ResumeFontSize, ResumeLanguage } from "@/types/resume";
import ResumePreview from "./ResumePreview";
import Step2Template from "./Step2Template";

export default function GeneratedResult({
  data,
  onChange,
  onEdit,
  onDownloadMd,
  downloadingMd,
}: {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
  onEdit: () => void;
  onDownloadMd: () => void;
  downloadingMd: boolean;
}) {
  const [styleOpen, setStyleOpen] = useState(false);

  const hasRequired = Boolean(data.basics.name.trim() && data.basics.email.trim());
  const currentFontSize: ResumeFontSize = data.meta?.fontSize || "media";
  const currentLang: ResumeLanguage = data.meta?.language || "pt-BR";

  const updateMeta = (patch: Partial<NonNullable<ResumeData["meta"]>>) => {
    onChange({
      ...data,
      meta: { ...data.meta, ...patch },
    });
  };

  return (
    <section
      id="resultado-curriculo"
      aria-label="Folha do currículo"
      className="rounded-2xl border border-slate-200 bg-slate-100/80 shadow-sm overflow-hidden"
    >
      {/* Barra compacta no topo da folha (recolhida por padrão) */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            aria-expanded={styleOpen}
            onClick={() => setStyleOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-[#0E4194]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0E4194]" aria-hidden="true" />
            Formato, estilo e espaçamento
            <ChevronDown
              className={`h-3.5 w-3.5 text-slate-400 transition-transform ${styleOpen ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEdit}
              className="lg:hidden inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700"
            >
              <PenLine className="h-3 w-3" aria-hidden="true" />
              Editar
            </button>

            <div className="hidden sm:inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
              {(["pequena", "media", "grande"] as const).map((sz, i) => {
                const lbl = ["P", "M", "G"][i];
                return (
                  <button
                    key={sz}
                    type="button"
                    aria-label={`Letra ${lbl}`}
                    onClick={() => updateMeta({ fontSize: sz })}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                      currentFontSize === sz
                        ? "bg-white text-[#0E4194] shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
              {(["pt-BR", "en-US"] as const).map((lang, i) => {
                const lbl = ["PT", "EN"][i];
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => updateMeta({ language: lang })}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                      currentLang === lang
                        ? "bg-white text-[#0E4194] shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!hasRequired || downloadingMd}
              onClick={onDownloadMd}
              title={hasRequired ? "Baixar texto simples (.md)" : "Preencha nome e e-mail para liberar"}
              className="text-[11px] text-slate-500 hover:text-[#0E4194] underline disabled:opacity-40"
            >
              {downloadingMd ? "Gerando..." : "Texto (.md)"}
            </button>
          </div>
        </div>

        {styleOpen ? (
          <div className="mt-3 pt-3 border-t border-slate-100">
            <Step2Template data={data} onChange={onChange} />
          </div>
        ) : null}
      </div>

      {/* Palco do currículo */}
      <div className="p-3 sm:p-5">
        <ResumePreview data={data} />
      </div>
    </section>
  );
}
