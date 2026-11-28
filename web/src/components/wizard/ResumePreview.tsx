"use client";

import { useEffect, useRef, useState } from "react";
import {
  SECTION_LABELS,
  TEMPLATE_ORDER,
  formatPeriodLabel,
} from "@/lib/format";
import type {
  ResumeData,
  ResumeDensity,
  ResumeFontSize,
  ResumeLanguage,
  TemplateId,
} from "@/types/resume";

export default function ResumePreview({ data }: { data: ResumeData }) {
  const lang: ResumeLanguage = data.meta?.language || "pt-BR";
  const template: TemplateId = data.meta?.template || "harvard-1page";
  const visualStyle = data.meta?.visualStyle || "tradicional";
  const density: ResumeDensity = data.meta?.density || "padrao";
  const fontSize: ResumeFontSize = data.meta?.fontSize || "media";

  const fontClass = visualStyle === "moderno" ? "font-sans" : "font-serif";
  const padCls =
    density === "compacto" ? "p-5" : density === "confortavel" ? "p-9" : "p-7";
  const sectionMt =
    density === "compacto" ? "mt-2.5" : density === "confortavel" ? "mt-5" : "mt-4";
  const bodySize =
    fontSize === "pequena"
      ? "text-[10px] leading-snug"
      : fontSize === "grande"
      ? "text-[12px] leading-relaxed"
      : "text-[11px] leading-normal";
  const titleSize =
    fontSize === "pequena"
      ? "text-[10px]"
      : fontSize === "grande"
      ? "text-[12px]"
      : "text-[11px]";

  const labels = SECTION_LABELS[lang];
  const order = TEMPLATE_ORDER[template] || TEMPLATE_ORDER["harvard-1page"];

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [pageMetrics, setPageMetrics] = useState<{ count: number; pageStepPx: number }>({
    count: 1,
    pageStepPx: 900,
  });

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;

    const measure = () => {
      const width = el.clientWidth;
      if (!width) return;
      // Proporção da folha Carta (612x792) descontando margens verticais
      const pageStepPx = Math.round(width * (792 / 612) * 0.89);
      const totalH = el.scrollHeight;
      const count = Math.max(1, Math.ceil((totalH - 24) / pageStepPx));
      setPageMetrics({ count, pageStepPx });
    };

    const raf = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [data, density, fontSize, template, visualStyle]);

  const contacts = [
    data.basics.email,
    data.basics.phone,
    data.basics.location,
    data.basics.linkedin,
    data.basics.github,
    data.basics.website,
  ]
    .map((v) => v?.trim())
    .filter(Boolean);

  const hasAnyContent =
    data.basics.name.trim() ||
    data.summary.trim() ||
    data.experience.length > 0 ||
    data.skills.some((s) => s.items.some((i) => i.trim())) ||
    data.education.some((e) => e.degree.trim() || e.institution.trim());

  const renderSection = (key: string) => {
    if (key === "summary" && data.summary.trim()) {
      return (
        <section key="summary" className={sectionMt}>
          <h3 className={`${titleSize} font-bold uppercase tracking-wide text-[#0E4194] border-b border-[#0E4194] pb-0.5`}>
            {labels.summary}
          </h3>
          <p className={`mt-1.5 ${bodySize} text-slate-800`}>{data.summary}</p>
        </section>
      );
    }

    if (key === "skills" && data.skills.some((s) => s.items.some((i) => i.trim()))) {
      return (
        <section key="skills" className={sectionMt}>
          <h3 className={`${titleSize} font-bold uppercase tracking-wide text-[#0E4194] border-b border-[#0E4194] pb-0.5`}>
            {labels.skills}
          </h3>
          <div className={`mt-1.5 space-y-0.5 ${bodySize} text-slate-800`}>
            {data.skills.map((g, idx) => {
              const items = g.items.map((i) => i.trim()).filter(Boolean).join(", ");
              if (!items) return null;
              return (
                <p key={idx}>
                  {g.category.trim() ? <strong className="font-semibold">{g.category}: </strong> : null}
                  {items}
                </p>
              );
            })}
          </div>
        </section>
      );
    }

    if (key === "experience" && data.experience.length > 0) {
      return (
        <section key="experience" className={sectionMt}>
          <h3 className={`${titleSize} font-bold uppercase tracking-wide text-[#0E4194] border-b border-[#0E4194] pb-0.5`}>
            {labels.experience}
          </h3>
          <div className={density === "compacto" ? "mt-1.5 space-y-1.5" : "mt-2 space-y-2.5"}>
            {data.experience.map((exp, idx) => (
              <div key={idx} className={`${bodySize} text-slate-800`}>
                <div className="flex justify-between gap-2 font-semibold">
                  <span>{exp.role || "Cargo"}</span>
                  <span className="shrink-0 font-normal text-slate-600">
                    {formatPeriodLabel(exp.start_date, exp.end_date, lang)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 italic text-slate-600">
                  <span>{exp.company || "Empresa"}</span>
                  {exp.location ? <span className="shrink-0">{exp.location}</span> : null}
                </div>
                {exp.highlights.filter((h) => h.trim()).length > 0 ? (
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {exp.highlights
                      .filter((h) => h.trim())
                      .map((h, hIdx) => (
                        <li key={hIdx}>{h}</li>
                      ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === "projects" && (data.projects?.length ?? 0) > 0) {
      return (
        <section key="projects" className={sectionMt}>
          <h3 className={`${titleSize} font-bold uppercase tracking-wide text-[#0E4194] border-b border-[#0E4194] pb-0.5`}>
            {labels.projects}
          </h3>
          <div className={`mt-2 space-y-2 ${bodySize} text-slate-800`}>
            {data.projects?.map((proj, idx) => (
              <div key={idx}>
                <div className="flex justify-between gap-2 font-semibold">
                  <span>{proj.name}</span>
                  {proj.url ? <span className="italic font-normal text-slate-600">{proj.url}</span> : null}
                </div>
                <ul className="mt-0.5 list-disc pl-4 space-y-0.5">
                  {proj.highlights
                    .filter((h) => h.trim())
                    .map((h, hIdx) => (
                      <li key={hIdx}>{h}</li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (
      key === "education" &&
      data.education.some((e) => e.degree.trim() || e.institution.trim())
    ) {
      return (
        <section key="education" className={sectionMt}>
          <h3 className={`${titleSize} font-bold uppercase tracking-wide text-[#0E4194] border-b border-[#0E4194] pb-0.5`}>
            {labels.education}
          </h3>
          <div className={`mt-2 space-y-1.5 ${bodySize} text-slate-800`}>
            {data.education.map((edu, idx) => {
              if (!edu.degree.trim() && !edu.institution.trim()) return null;
              return (
                <div key={idx}>
                  <div className="flex justify-between gap-2 font-semibold">
                    <span>{edu.degree}</span>
                    <span className="shrink-0 font-normal text-slate-600">
                      {formatPeriodLabel(edu.start_date, edu.end_date, lang)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 italic text-slate-600">
                    <span>{edu.institution}</span>
                    {edu.location ? <span className="shrink-0">{edu.location}</span> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
        <span>Prévia da folha</span>
        <span className="font-medium text-slate-600">
          {pageMetrics.count === 1
            ? "~1 página"
            : `~${pageMetrics.count} páginas (quebra aproximada)`}
        </span>
      </div>

      <div
        ref={sheetRef}
        className={`relative bg-white border border-slate-200 rounded-lg shadow-sm ${padCls} ${fontClass} text-slate-900 min-h-[420px] overflow-hidden`}
        aria-label="Folha do currículo"
      >
        {pageMetrics.count > 1
          ? Array.from({ length: pageMetrics.count - 1 }, (_, idx) => {
              const topPx = (idx + 1) * pageMetrics.pageStepPx;
              return (
                <div
                  key={idx}
                  aria-hidden="true"
                  style={{ top: `${topPx}px` }}
                  className="pointer-events-none absolute inset-x-0 flex items-center gap-2 px-3"
                >
                  <div className="flex-1 border-t border-dashed border-blue-300" />
                  <span className="rounded bg-blue-50 px-2 py-0.5 font-sans text-[10px] font-medium text-[#0E4194] border border-blue-200">
                    Página {idx + 2} (aprox.)
                  </span>
                  <div className="flex-1 border-t border-dashed border-blue-300" />
                </div>
              );
            })
          : null}

        <header className="text-center border-b border-slate-100 pb-3">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            {data.basics.name.trim() || "Seu Nome Completo"}
          </h2>
          {data.basics.headline?.trim() ? (
            <p className="mt-0.5 text-xs font-semibold text-[#0E4194]">{data.basics.headline}</p>
          ) : null}
          {contacts.length > 0 ? (
            <p className="mt-1 text-[10px] text-slate-600 break-words">{contacts.join("  |  ")}</p>
          ) : null}
        </header>

        {hasAnyContent ? (
          <div>{order.map(renderSection)}</div>
        ) : (
          <div className="py-16 text-center text-xs font-sans text-slate-400">
            Conforme você preenche os passos acima, seu currículo aparecerá aqui.
          </div>
        )}
      </div>
    </div>
  );
}
