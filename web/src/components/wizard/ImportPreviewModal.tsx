"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, FileText } from "lucide-react";
import type { ResumeData } from "@/types/resume";

interface ImportPreviewModalProps {
  open: boolean;
  filename: string;
  parsedData: ResumeData | null;
  willOverwrite: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ImportPreviewModal({
  open,
  filename,
  parsedData,
  willOverwrite,
  onConfirm,
  onCancel,
}: ImportPreviewModalProps) {
  const confirmRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open || !parsedData) return null;

  const expCount = parsedData.experience.length;
  const allSkills = parsedData.skills.flatMap((g) => g.items.map((i) => i.trim()).filter(Boolean));
  const skillCount = allSkills.length;
  const validEdus = parsedData.education.filter((e) => e.degree.trim() || e.institution.trim());
  const eduCount = validEdus.length;

  const missingFields: string[] = [];
  if (!parsedData.basics.name.trim()) missingFields.push("Nome");
  if (!parsedData.basics.email.trim()) missingFields.push("E-mail");
  if (!parsedData.basics.phone?.trim()) missingFields.push("Telefone");
  if (!parsedData.basics.location?.trim()) missingFields.push("Cidade");
  if (!parsedData.summary.trim()) missingFields.push("Resumo");

  const firstEdu = validEdus[0];
  const firstEduLabel = firstEdu
    ? [firstEdu.degree, firstEdu.institution].filter((v) => v?.trim()).join(" — ")
    : "";

  const sampleSkills = allSkills.slice(0, 4);
  const extraSkillsCount = Math.max(0, skillCount - sampleSkills.length);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-blue-50 p-2 text-[#0E4194] shrink-0">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 id="import-modal-title" className="font-serif text-lg font-bold text-slate-900">
              Confira o que lemos do seu arquivo
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">Arquivo: {filename}</p>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs text-slate-700">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Nome identificado:</span>
              <span className="font-semibold text-slate-900 truncate">
                {parsedData.basics.name.trim() || "Não encontrado"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">E-mail identificado:</span>
              <span className="font-semibold text-slate-900 truncate">
                {parsedData.basics.email.trim() || "Não encontrado"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-center">
            <div className="rounded-md bg-white border border-slate-200 py-2">
              <div className="text-sm font-bold text-[#0E4194]">{expCount}</div>
              <div className="text-[11px] text-slate-500">Experiência(s)</div>
            </div>
            <div className="rounded-md bg-white border border-slate-200 py-2">
              <div className="text-sm font-bold text-[#0E4194]">{skillCount}</div>
              <div className="text-[11px] text-slate-500">Habilidade(s)</div>
            </div>
            <div className="rounded-md bg-white border border-slate-200 py-2">
              <div className="text-sm font-bold text-[#0E4194]">{eduCount}</div>
              <div className="text-[11px] text-slate-500">Formação(ões)</div>
            </div>
          </div>

          {expCount > 0 ? (
            <div className="pt-2 border-t border-slate-200">
              <div className="text-[11px] font-medium text-slate-500 mb-1">
                Experiências detectadas:
              </div>
              <ul className="space-y-1">
                {parsedData.experience.slice(0, 3).map((exp, idx) => (
                  <li key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-700">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {[exp.role, exp.company].filter(Boolean).join(" — ") || "Experiência"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {firstEduLabel ? (
            <div className="pt-2 border-t border-slate-200 flex items-baseline justify-between gap-2 text-[11px]">
              <span className="font-medium text-slate-500 shrink-0">Formação:</span>
              <span className="text-slate-800 truncate">{firstEduLabel}</span>
            </div>
          ) : null}

          {sampleSkills.length > 0 ? (
            <div className="pt-2 border-t border-slate-200 space-y-1.5">
              <div className="text-[11px] font-medium text-slate-500">Amostra de habilidades:</div>
              <div className="flex flex-wrap gap-1.5">
                {sampleSkills.map((sk, idx) => (
                  <span
                    key={idx}
                    className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                  >
                    {sk}
                  </span>
                ))}
                {extraSkillsCount > 0 ? (
                  <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    +{extraSkillsCount} itens
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {missingFields.length > 0 ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
            <span>
              <strong>Não encontrado:</strong> {missingFields.join(", ")}{" "}
              <span className="text-amber-800">(você poderá preencher nos passos seguintes)</span>.
            </span>
          </div>
        ) : null}

        {willOverwrite ? (
          <p className="text-[11px] text-slate-500">
            Atenção: ao continuar, os dados preenchidos atualmente serão substituídos pelos do arquivo importado.
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-[#0E4194] px-4 py-2 text-xs font-medium text-white hover:bg-blue-900"
          >
            Usar estes dados
          </button>
        </div>
      </div>
    </div>
  );
}
