"use client";

import type {
  ResumeData,
  ResumeDensity,
  ResumeFontSize,
  ResumeLanguage,
  TemplateId,
  VisualStyle,
} from "@/types/resume";

function MiniLayoutIcon({ accentTop }: { accentTop?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex flex-col justify-between h-5 w-4 shrink-0 rounded-[2px] border border-slate-300 bg-white p-0.5"
    >
      <span className={`h-0.5 w-full rounded-xs ${accentTop ? "bg-[#0E4194]" : "bg-slate-600"}`} />
      <span className="h-0.5 w-3/4 rounded-xs bg-slate-300" />
      <span className="h-0.5 w-full rounded-xs bg-slate-300" />
    </span>
  );
}

const TEMPLATES: Array<{
  id: TemplateId;
  title: string;
  hint: string;
  accentTop?: boolean;
}> = [
  { id: "harvard-1page", title: "Clássico (1p)", hint: "Ideal para a maioria das vagas", accentTop: true },
  { id: "harvard-2pages", title: "Completo (2p)", hint: "Carreira longa e projetos" },
  { id: "primeiro-emprego", title: "Estudos 1º", hint: "Estágio ou primeiro emprego", accentTop: true },
  { id: "transicao-carreira", title: "Projetos 1º", hint: "Para mudança de área" },
];

export default function Step2Template({
  data,
  onChange,
}: {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
}) {
  const currentStyle: VisualStyle = data.meta?.visualStyle || "tradicional";
  const currentTemplate = data.meta?.template || "harvard-1page";
  const currentDensity: ResumeDensity = data.meta?.density || "padrao";
  const currentFontSize: ResumeFontSize = data.meta?.fontSize || "media";
  const currentLang = data.meta?.language || "pt-BR";

  const updateMeta = (patch: Partial<NonNullable<ResumeData["meta"]>>) => {
    onChange({
      ...data,
      meta: { ...data.meta, ...patch },
    });
  };

  return (
    <div className="space-y-3">
      {/* Linha 1: Estilo, Espaço, Letra e Idioma */}
      <div className="flex flex-wrap items-end justify-between gap-2.5">
        <div>
          <p className="text-[11px] font-semibold text-slate-700 mb-1">Estilo da folha</p>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="radiogroup" aria-label="Estilo visual">
            {(
              [
                { id: "tradicional", label: "Tradicional (Serifada)", cls: "font-serif" },
                { id: "moderno", label: "Moderno (Limpa)", cls: "font-sans" },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                role="radio"
                aria-checked={currentStyle === st.id}
                onClick={() => updateMeta({ visualStyle: st.id })}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${st.cls} ${
                  currentStyle === st.id
                    ? "bg-[#0E4194] text-white font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <p className="text-[11px] font-semibold text-slate-700 mb-1">Espaço</p>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              {(
                [
                  { id: "compacto", label: "Menor" },
                  { id: "padrao", label: "Padrão" },
                  { id: "confortavel", label: "Maior" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateMeta({ density: opt.id })}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    currentDensity === opt.id
                      ? "bg-[#0E4194] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold text-slate-700 mb-1">Letra</p>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              {(
                [
                  { id: "pequena", label: "P" },
                  { id: "media", label: "M" },
                  { id: "grande", label: "G" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateMeta({ fontSize: opt.id })}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    currentFontSize === opt.id
                      ? "bg-[#0E4194] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold text-slate-700 mb-1">Idioma</p>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              {(
                [
                  { id: "pt-BR", label: "PT" },
                  { id: "en-US", label: "EN" },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => updateMeta({ language: lang.id as ResumeLanguage })}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                    currentLang === lang.id
                      ? "bg-[#0E4194] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Linha 2: Chips horizontais compactos para os modelos */}
      <div>
        <p className="text-[11px] font-semibold text-slate-700 mb-1.5">Ordem das seções</p>
        <div
          className="flex flex-wrap gap-2"
          role="radiogroup"
          aria-label="Organização das seções"
        >
          {TEMPLATES.map((tpl) => {
            const active = currentTemplate === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                role="radio"
                aria-checked={active}
                title={tpl.hint}
                onClick={() => updateMeta({ template: tpl.id })}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition bg-white ${
                  active
                    ? "border-[#0E4194] bg-blue-50/40 text-[#0E4194] ring-1 ring-[#0E4194]"
                    : "border-slate-200 text-slate-700 hover:border-slate-300"
                }`}
              >
                <MiniLayoutIcon accentTop={tpl.accentTop} />
                <span>{tpl.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
