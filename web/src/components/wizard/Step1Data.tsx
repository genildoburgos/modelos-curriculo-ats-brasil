"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileUp,
  HelpCircle,
  Plus,
  Trash2,
} from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { importResumeFile } from "@/lib/api";
import type { ResumeData } from "@/types/resume";
import ImportPreviewModal from "./ImportPreviewModal";

interface Step1Props {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
  onCompleteStep: () => void;
  onImportedSuccess?: (filename: string) => void;
}

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0E4194] focus:outline-none focus:ring-2 focus:ring-[#0E4194]/15 transition";
const selectCls =
  "rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#0E4194] focus:outline-none focus:ring-2 focus:ring-[#0E4194]/15";
const labelCls = "block text-xs font-medium text-slate-700 mb-1.5";

const MONTHS = [
  { v: "01", l: "Jan" }, { v: "02", l: "Fev" }, { v: "03", l: "Mar" },
  { v: "04", l: "Abr" }, { v: "05", l: "Mai" }, { v: "06", l: "Jun" },
  { v: "07", l: "Jul" }, { v: "08", l: "Ago" }, { v: "09", l: "Set" },
  { v: "10", l: "Out" }, { v: "11", l: "Nov" }, { v: "12", l: "Dez" },
];

const YEARS = Array.from({ length: 45 }, (_, i) => String(new Date().getFullYear() + 5 - i));

function HelpHint({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center ml-1 align-middle">
      <HelpCircle className="h-3.5 w-3.5 text-slate-400 hover:text-[#0E4194] cursor-help" aria-hidden="true" />
      <span
        role="tooltip"
        className="pointer-events-none invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 w-56 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-normal text-white shadow-lg z-30"
      >
        {text}
      </span>
    </span>
  );
}

function MonthYearSelect({
  id,
  value,
  disabled,
  onChange,
}: {
  id: string;
  value: string;
  disabled?: boolean;
  onChange: (next: string) => void;
}) {
  const m = value.match(/^(\d{4})(?:-(\d{2}))?/);
  const year = m ? m[1] : "";
  const month = m?.[2] || "";

  const update = (nextMonth: string, nextYear: string) => {
    if (!nextYear) {
      onChange("");
      return;
    }
    onChange(nextMonth ? `${nextYear}-${nextMonth}` : nextYear);
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <select
        id={`${id}-m`}
        aria-label="Mês"
        disabled={disabled}
        value={month}
        onChange={(e) => update(e.target.value, year || String(new Date().getFullYear()))}
        className={`${selectCls} disabled:bg-slate-100 disabled:text-slate-400`}
      >
        <option value="">Mês</option>
        {MONTHS.map((item) => (
          <option key={item.v} value={item.v}>
            {item.l}
          </option>
        ))}
      </select>
      <select
        id={`${id}-y`}
        aria-label="Ano"
        disabled={disabled}
        value={year}
        onChange={(e) => update(month, e.target.value)}
        className={`${selectCls} disabled:bg-slate-100 disabled:text-slate-400`}
      >
        <option value="">Ano</option>
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}

const SUBSTEPS = [
  { id: 1, title: "Como deseja começar?", subtitle: "Importe seu currículo atual ou preencha do zero" },
  { id: 2, title: "Dados de contato", subtitle: "Nome, e-mail, telefone e cidade" },
  { id: 3, title: "Sobre você", subtitle: "Resumo curto em 2 a 4 linhas" },
  { id: 4, title: "Habilidades", subtitle: "Conhecimentos e ferramentas que você domina" },
  { id: 5, title: "Experiência profissional", subtitle: "Da mais recente para a mais antiga" },
  { id: 6, title: "Formação", subtitle: "Escola, curso técnico ou faculdade" },
] as const;

export default function Step1Data({ data, onChange, onCompleteStep, onImportedSuccess }: Step1Props) {
  const hasExistingData = Boolean(
    data.basics.name.trim() || data.summary.trim() || data.experience.length > 0
  );
  const [activeSub, setActiveSub] = useState<number | null>(hasExistingData ? 2 : 1);
  const [unlockedSub, setUnlockedSub] = useState<number>(hasExistingData ? 6 : 1);

  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [contactWarning, setContactWarning] = useState<string | null>(null);

  // Estado do modal de revisão da importação
  const [pendingImport, setPendingImport] = useState<{
    filename: string;
    parsed: ResumeData;
  } | null>(null);

  // Estado do modal de confirmação de remoção de item
  const [pendingRemoveExp, setPendingRemoveExp] = useState<number | null>(null);

  const advanceToSub = (target: number) => {
    const clamped = Math.min(6, Math.max(1, target));
    setActiveSub(clamped);
    setUnlockedSub((prev) => Math.max(prev, clamped));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportError(null);
    setImportSuccess(null);
    try {
      const parsed = await importResumeFile(file);
      setPendingImport({ filename: file.name, parsed });
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Não foi possível ler o arquivo.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    const fname = pendingImport.filename;
    onChange({
      ...pendingImport.parsed,
      meta: { ...data.meta, ...pendingImport.parsed.meta },
    });
    setImportSuccess(
      `Dados de "${fname}" aplicados. Confira cada bloco abaixo antes de gerar.`
    );
    setPendingImport(null);
    setUnlockedSub(6);
    setActiveSub(2);
    onImportedSuccess?.(fname);
  };

  const updateBasics = (field: keyof ResumeData["basics"], value: string) => {
    setContactWarning(null);
    onChange({
      ...data,
      basics: { ...data.basics, [field]: value },
    });
  };

  const handleContinueFromContact = () => {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.basics.email.trim());
    if (!data.basics.name.trim() || !emailOk) {
      setContactWarning("Informe seu nome completo e um e-mail válido para continuar.");
      return;
    }
    setContactWarning(null);
    advanceToSub(3);
  };

  const requestRemoveExperience = (idx: number) => {
    const exp = data.experience[idx];
    const hasContent = Boolean(exp.role.trim() || exp.company.trim() || exp.highlights.some((h) => h.trim()));
    if (hasContent) {
      setPendingRemoveExp(idx);
    } else {
      onChange({ ...data, experience: data.experience.filter((_, i) => i !== idx) });
    }
  };

  const getSummaryBadge = (id: number): string => {
    if (id === 1) return importSuccess ? "Arquivo importado" : "Preenchimento manual";
    if (id === 2) {
      const parts = [data.basics.name, data.basics.email, data.basics.location].filter((x) => x?.trim());
      return parts.length ? parts.join(" · ") : "A preencher";
    }
    if (id === 3) {
      const words = data.summary.trim() ? data.summary.trim().split(/\s+/).length : 0;
      return words > 0 ? `${words} palavras` : "Opcional";
    }
    if (id === 4) {
      const count = data.skills.reduce((acc, g) => acc + g.items.filter((i) => i.trim()).length, 0);
      return count > 0 ? `${count} item(ns)` : "A preencher";
    }
    if (id === 5) {
      return data.experience.length > 0
        ? `${data.experience.length} experiência(s)`
        : "Sem experiência anterior";
    }
    if (id === 6) {
      return data.education[0]?.degree?.trim() || "A preencher";
    }
    return "";
  };

  const isSubDone = (id: number): boolean => {
    if (id === 1) return unlockedSub > 1;
    if (id === 2) return Boolean(data.basics.name.trim() && data.basics.email.trim());
    if (id === 3) return Boolean(data.summary.trim());
    if (id === 4) return data.skills.some((g) => g.items.some((i) => i.trim()));
    if (id === 5) return unlockedSub > 5 || data.experience.length > 0;
    if (id === 6) return Boolean(data.education[0]?.degree?.trim() && data.education[0]?.institution?.trim());
    return false;
  };

  return (
    <>
      <div className="space-y-2.5">
        {SUBSTEPS.map((sub) => {
          const isOpen = activeSub === sub.id;
          const isUnlocked = sub.id <= unlockedSub;
          const done = isSubDone(sub.id) && !isOpen;

          if (!isUnlocked) {
            return (
              <div
                key={sub.id}
                className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 flex items-center justify-between text-slate-400"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-300 text-[11px] font-semibold">
                    {sub.id}
                  </span>
                  <span className="text-xs font-medium">{sub.title}</span>
                </div>
                <span className="text-[11px]">Próximo passo</span>
              </div>
            );
          }

          return (
            <div
              key={sub.id}
              className={`rounded-lg border transition-all ${
                isOpen
                  ? "border-[#0E4194]/40 bg-white shadow-xs"
                  : "border-slate-200 bg-slate-50/60 hover:bg-white"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setActiveSub(isOpen ? null : sub.id)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      done
                        ? "bg-emerald-600 text-white"
                        : isOpen
                        ? "bg-[#0E4194] text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" aria-hidden="true" /> : sub.id}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                      {sub.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {isOpen ? sub.subtitle : getSummaryBadge(sub.id)}
                    </div>
                  </div>
                </div>

                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? "rotate-180 text-[#0E4194]" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isOpen ? (
                <div className="border-t border-slate-100 px-4 pb-4 pt-3.5 space-y-4">
                  {/* 1. Como deseja começar? */}
                  {sub.id === 1 ? (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="cursor-pointer rounded-xl border-2 border-dashed border-[#0E4194]/40 bg-blue-50/40 p-4 hover:border-[#0E4194] hover:bg-blue-50/70 transition flex flex-col gap-1.5">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#0E4194]">
                            <FileUp className="h-4 w-4" aria-hidden="true" />
                            {importing ? "Lendo seu arquivo..." : "Já tenho um currículo"}
                          </div>
                          <span className="text-[11px] text-slate-600">
                            Envie PDF ou Word para revisar o que lemos antes de preencher
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.docx,.md,.txt"
                            onChange={handleFileUpload}
                            disabled={importing}
                            className="sr-only"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => advanceToSub(2)}
                          className="rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-[#0E4194] hover:bg-slate-50 transition flex flex-col gap-1.5"
                        >
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                            <ArrowRight className="h-4 w-4 text-[#0E4194]" aria-hidden="true" />
                            Criar do zero
                          </div>
                          <span className="text-[11px] text-slate-500">
                            Preencher meus dados passo a passo
                          </span>
                        </button>
                      </div>

                      {importError ? (
                        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                          {importError}
                        </p>
                      ) : null}
                      {importSuccess ? (
                        <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                          {importSuccess}
                        </p>
                      ) : null}
                    </>
                  ) : null}

                  {/* 2. Dados de contato */}
                  {sub.id === 2 ? (
                    <>
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="cv-name" className={labelCls}>Nome completo *</label>
                          <input
                            id="cv-name"
                            className={inputCls}
                            value={data.basics.name}
                            onChange={(e) => updateBasics("name", e.target.value)}
                            placeholder="Seu nome completo"
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="cv-email" className={labelCls}>E-mail *</label>
                          <input
                            id="cv-email"
                            type="email"
                            className={inputCls}
                            value={data.basics.email}
                            onChange={(e) => updateBasics("email", e.target.value)}
                            placeholder="seuemail@provedor.com"
                            required
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label htmlFor="cv-headline" className={labelCls}>
                            Área de atuação ou cargo desejado (opcional)
                            <HelpHint text="Coloque o nome da função que você busca (ex.: Assistente Administrativo, Vendedor, Analista Financeiro)." />
                          </label>
                          <input
                            id="cv-headline"
                            className={inputCls}
                            value={data.basics.headline || ""}
                            onChange={(e) => updateBasics("headline", e.target.value)}
                            placeholder="Ex.: Assistente Administrativo | Logística | Atendimento"
                          />
                        </div>
                        <div>
                          <label htmlFor="cv-phone" className={labelCls}>Telefone / WhatsApp</label>
                          <input
                            id="cv-phone"
                            className={inputCls}
                            value={data.basics.phone || ""}
                            onChange={(e) => updateBasics("phone", e.target.value)}
                            placeholder="(00) 90000-0000"
                          />
                        </div>
                        <div>
                          <label htmlFor="cv-location" className={labelCls}>
                            Cidade e Estado
                            <HelpHint text="Não é necessário colocar rua, número ou CEP por questão de segurança." />
                          </label>
                          <input
                            id="cv-location"
                            className={inputCls}
                            value={data.basics.location || ""}
                            onChange={(e) => updateBasics("location", e.target.value)}
                            placeholder="Ex.: Recife, PE"
                          />
                        </div>
                        <div>
                          <label htmlFor="cv-linkedin" className={labelCls}>LinkedIn (opcional)</label>
                          <input
                            id="cv-linkedin"
                            className={inputCls}
                            value={data.basics.linkedin || ""}
                            onChange={(e) => updateBasics("linkedin", e.target.value)}
                            placeholder="linkedin.com/in/seuperfil"
                          />
                        </div>
                        <div>
                          <label htmlFor="cv-github" className={labelCls}>Site ou Portfólio (opcional)</label>
                          <input
                            id="cv-github"
                            className={inputCls}
                            value={data.basics.github || ""}
                            onChange={(e) => updateBasics("github", e.target.value)}
                            placeholder="seusite.com.br"
                          />
                        </div>
                      </div>

                      {contactWarning ? (
                        <p role="alert" className="text-xs text-red-600">{contactWarning}</p>
                      ) : null}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleContinueFromContact}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4194] px-4 py-2 text-xs font-medium text-white hover:bg-blue-900"
                        >
                          Continuar
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  ) : null}

                  {/* 3. Resumo */}
                  {sub.id === 3 ? (
                    <>
                      <div>
                        <label htmlFor="cv-summary" className={labelCls}>
                          Conte em poucas linhas sua área e principais entregas
                          <HelpHint text="Evite frases genéricas como 'sou dinâmico e proativo'. Prefira dizer quantos anos atua e o que sabe fazer na prática." />
                        </label>
                        <textarea
                          id="cv-summary"
                          rows={3}
                          className={inputCls}
                          value={data.summary}
                          onChange={(e) => onChange({ ...data, summary: e.target.value })}
                          placeholder="Profissional com experiência em atendimento ao cliente, controle de estoque e organização de rotinas..."
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => advanceToSub(4)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4194] px-4 py-2 text-xs font-medium text-white hover:bg-blue-900"
                        >
                          Continuar
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  ) : null}

                  {/* 4. Habilidades */}
                  {sub.id === 4 ? (
                    <>
                      <div className="space-y-3">
                        {data.skills.map((group, idx) => (
                          <div key={idx} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto] items-end">
                            <div>
                              <label htmlFor={`skill-cat-${idx}`} className={labelCls}>Grupo</label>
                              <input
                                id={`skill-cat-${idx}`}
                                className={inputCls}
                                value={group.category}
                                onChange={(e) => {
                                  const next = [...data.skills];
                                  next[idx] = { ...group, category: e.target.value };
                                  onChange({ ...data, skills: next });
                                }}
                                placeholder="Ex.: Ferramentas"
                              />
                            </div>
                            <div>
                              <label htmlFor={`skill-items-${idx}`} className={labelCls}>
                                Lista separada por vírgula
                              </label>
                              <input
                                id={`skill-items-${idx}`}
                                className={inputCls}
                                value={group.items.join(", ")}
                                onChange={(e) => {
                                  const next = [...data.skills];
                                  next[idx] = {
                                    ...group,
                                    items: e.target.value.split(",").map((s) => s.trimStart()),
                                  };
                                  onChange({ ...data, skills: next });
                                }}
                                placeholder="Excel, Atendimento ao cliente, Gestão de estoque"
                              />
                            </div>
                            <button
                              type="button"
                              aria-label={`Remover grupo ${idx + 1}`}
                              disabled={data.skills.length <= 1}
                              onClick={() =>
                                onChange({
                                  ...data,
                                  skills: data.skills.filter((_, i) => i !== idx),
                                })
                              }
                              className="rounded-lg border border-slate-200 p-2.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...data,
                              skills: [...data.skills, { category: "", items: [""] }],
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Adicionar grupo
                        </button>

                        <button
                          type="button"
                          onClick={() => advanceToSub(5)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4194] px-4 py-2 text-xs font-medium text-white hover:bg-blue-900"
                        >
                          Continuar
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  ) : null}

                  {/* 5. Experiência profissional */}
                  {sub.id === 5 ? (
                    <>
                      <div className="space-y-3">
                        {data.experience.map((exp, idx) => {
                          const isCurrent = (exp.end_date || "").toLowerCase() === "atual";
                          return (
                            <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-700">Experiência #{idx + 1}</span>
                                <button
                                  type="button"
                                  onClick={() => requestRemoveExperience(idx)}
                                  className="text-xs text-red-600 hover:underline"
                                >
                                  Remover
                                </button>
                              </div>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                  <label htmlFor={`exp-role-${idx}`} className={labelCls}>Cargo</label>
                                  <input
                                    id={`exp-role-${idx}`}
                                    className={inputCls}
                                    value={exp.role}
                                    onChange={(e) => {
                                      const next = [...data.experience];
                                      next[idx] = { ...exp, role: e.target.value };
                                      onChange({ ...data, experience: next });
                                    }}
                                  />
                                </div>
                                <div>
                                  <label htmlFor={`exp-company-${idx}`} className={labelCls}>Empresa</label>
                                  <input
                                    id={`exp-company-${idx}`}
                                    className={inputCls}
                                    value={exp.company}
                                    onChange={(e) => {
                                      const next = [...data.experience];
                                      next[idx] = { ...exp, company: e.target.value };
                                      onChange({ ...data, experience: next });
                                    }}
                                  />
                                </div>
                                <div>
                                  <span className={labelCls}>Início</span>
                                  <MonthYearSelect
                                    id={`exp-start-${idx}`}
                                    value={exp.start_date}
                                    onChange={(val) => {
                                      const next = [...data.experience];
                                      next[idx] = { ...exp, start_date: val };
                                      onChange({ ...data, experience: next });
                                    }}
                                  />
                                </div>
                                <div>
                                  <span className={labelCls}>Saída</span>
                                  <MonthYearSelect
                                    id={`exp-end-${idx}`}
                                    value={isCurrent ? "" : exp.end_date || ""}
                                    disabled={isCurrent}
                                    onChange={(val) => {
                                      const next = [...data.experience];
                                      next[idx] = { ...exp, end_date: val };
                                      onChange({ ...data, experience: next });
                                    }}
                                  />
                                  <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={isCurrent}
                                      onChange={(e) => {
                                        const next = [...data.experience];
                                        next[idx] = { ...exp, end_date: e.target.checked ? "Atual" : "" };
                                        onChange({ ...data, experience: next });
                                      }}
                                      className="rounded border-slate-300 text-[#0E4194]"
                                    />
                                    Trabalho aqui atualmente
                                  </label>
                                </div>
                                <div className="sm:col-span-2">
                                  <label htmlFor={`exp-loc-${idx}`} className={labelCls}>Cidade / Modalidade (opcional)</label>
                                  <input
                                    id={`exp-loc-${idx}`}
                                    className={inputCls}
                                    value={exp.location || ""}
                                    onChange={(e) => {
                                      const next = [...data.experience];
                                      next[idx] = { ...exp, location: e.target.value };
                                      onChange({ ...data, experience: next });
                                    }}
                                    placeholder="Ex.: São Paulo, SP"
                                  />
                                </div>
                              </div>
                              <div>
                                <label htmlFor={`exp-hl-${idx}`} className={labelCls}>
                                  Principais atividades e resultados (um item por linha)
                                  <HelpHint text="Comece com verbo de ação: 'Organizou...', 'Atendeu...', 'Reduziu o tempo de...'." />
                                </label>
                                <textarea
                                  id={`exp-hl-${idx}`}
                                  rows={3}
                                  className={inputCls}
                                  value={exp.highlights.join("\n")}
                                  onChange={(e) => {
                                    const next = [...data.experience];
                                    next[idx] = { ...exp, highlights: e.target.value.split("\n") };
                                    onChange({ ...data, experience: next });
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...data,
                              experience: [
                                ...data.experience,
                                { company: "", location: "", role: "", start_date: "", end_date: "Atual", highlights: [""] },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Adicionar experiência
                        </button>

                        <button
                          type="button"
                          onClick={() => advanceToSub(6)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4194] px-4 py-2 text-xs font-medium text-white hover:bg-blue-900"
                        >
                          {data.experience.length === 0 ? "Não tenho experiência ainda" : "Continuar"}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  ) : null}

                  {/* 6. Formação */}
                  {sub.id === 6 ? (
                    <>
                      <div className="space-y-3">
                        {data.education.map((edu, idx) => {
                          const isOngoing = (edu.end_date || "").toLowerCase() === "atual";
                          return (
                            <div key={idx} className="grid gap-3 sm:grid-cols-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                              <div>
                                <label htmlFor={`edu-deg-${idx}`} className={labelCls}>Curso ou escolaridade</label>
                                <input
                                  id={`edu-deg-${idx}`}
                                  className={inputCls}
                                  value={edu.degree}
                                  onChange={(e) => {
                                    const next = [...data.education];
                                    next[idx] = { ...edu, degree: e.target.value };
                                    onChange({ ...data, education: next });
                                  }}
                                  placeholder="Ex.: Ensino Médio Completo ou Graduação"
                                />
                              </div>
                              <div>
                                <label htmlFor={`edu-inst-${idx}`} className={labelCls}>Instituição</label>
                                <input
                                  id={`edu-inst-${idx}`}
                                  className={inputCls}
                                  value={edu.institution}
                                  onChange={(e) => {
                                    const next = [...data.education];
                                    next[idx] = { ...edu, institution: e.target.value };
                                    onChange({ ...data, education: next });
                                  }}
                                  placeholder="Nome da escola ou faculdade"
                                />
                              </div>
                              <div>
                                <span className={labelCls}>Início</span>
                                <MonthYearSelect
                                  id={`edu-start-${idx}`}
                                  value={edu.start_date || ""}
                                  onChange={(val) => {
                                    const next = [...data.education];
                                    next[idx] = { ...edu, start_date: val };
                                    onChange({ ...data, education: next });
                                  }}
                                />
                              </div>
                              <div>
                                <span className={labelCls}>Conclusão</span>
                                <MonthYearSelect
                                  id={`edu-end-${idx}`}
                                  value={isOngoing ? "" : edu.end_date || ""}
                                  disabled={isOngoing}
                                  onChange={(val) => {
                                    const next = [...data.education];
                                    next[idx] = { ...edu, end_date: val };
                                    onChange({ ...data, education: next });
                                  }}
                                />
                                <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={isOngoing}
                                    onChange={(e) => {
                                      const next = [...data.education];
                                      next[idx] = { ...edu, end_date: e.target.checked ? "Atual" : "" };
                                      onChange({ ...data, education: next });
                                    }}
                                    className="rounded border-slate-300 text-[#0E4194]"
                                  />
                                  Cursando atualmente
                                </label>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...data,
                              education: [
                                ...data.education,
                                { institution: "", degree: "", location: "", start_date: "", end_date: "" },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Outra formação
                        </button>

                        <button
                          type="button"
                          onClick={onCompleteStep}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4194] px-4 py-2 text-xs font-medium text-white hover:bg-blue-900"
                        >
                          Gerar currículo
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Modal de revisão antes de aplicar dados importados */}
      <ImportPreviewModal
        open={pendingImport !== null}
        filename={pendingImport?.filename || ""}
        parsedData={pendingImport?.parsed || null}
        willOverwrite={hasExistingData}
        onConfirm={confirmImport}
        onCancel={() => setPendingImport(null)}
      />

      {/* Modal de confirmação antes de remover experiência preenchida */}
      <ConfirmModal
        open={pendingRemoveExp !== null}
        title="Remover esta experiência?"
        description="As atividades e datas preenchidas neste bloco serão removidas do seu currículo."
        confirmLabel="Sim, remover"
        onConfirm={() => {
          if (pendingRemoveExp !== null) {
            onChange({
              ...data,
              experience: data.experience.filter((_, i) => i !== pendingRemoveExp),
            });
          }
          setPendingRemoveExp(null);
        }}
        onCancel={() => setPendingRemoveExp(null)}
      />
    </>
  );
}
