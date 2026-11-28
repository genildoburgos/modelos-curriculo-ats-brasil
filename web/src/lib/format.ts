import type { ResumeLanguage, TemplateId } from "@/types/resume";

export const TEMPLATE_LABELS: Record<TemplateId, string> = {
  "harvard-1page": "Tradicional (1 página)",
  "harvard-2pages": "Completo (2 páginas)",
  "primeiro-emprego": "Estudos primeiro",
  "transicao-carreira": "Projetos primeiro",
};

export const TEMPLATE_ORDER: Record<TemplateId, string[]> = {
  "harvard-1page": ["summary", "skills", "experience", "education"],
  "harvard-2pages": ["summary", "skills", "experience", "projects", "education"],
  "primeiro-emprego": ["summary", "education", "projects", "experience", "skills"],
  "transicao-carreira": ["summary", "projects", "experience", "education", "skills"],
};

export const SECTION_LABELS: Record<ResumeLanguage, Record<string, string>> = {
  "pt-BR": {
    summary: "Resumo Profissional",
    skills: "Habilidades",
    experience: "Experiência Profissional",
    projects: "Projetos",
    education: "Formação Acadêmica",
  },
  "en-US": {
    summary: "Professional Summary",
    skills: "Skills",
    experience: "Professional Experience",
    projects: "Projects",
    education: "Education",
  },
};

const MONTHS_PT: Record<string, string> = {
  "01": "Janeiro", "02": "Fevereiro", "03": "Março", "04": "Abril",
  "05": "Maio", "06": "Junho", "07": "Julho", "08": "Agosto",
  "09": "Setembro", "10": "Outubro", "11": "Novembro", "12": "Dezembro",
};

const MONTHS_EN: Record<string, string> = {
  "01": "January", "02": "February", "03": "March", "04": "April",
  "05": "May", "06": "June", "07": "July", "08": "August",
  "09": "September", "10": "October", "11": "November", "12": "December",
};

export function formatDateLabel(value?: string, language: ResumeLanguage = "pt-BR"): string {
  if (!value) return "";
  const raw = value.trim();
  if (["atual", "atualidade", "present", "presente", "current"].includes(raw.toLowerCase())) {
    return language === "en-US" ? "Present" : "Atualidade";
  }
  const m = raw.match(/^(\d{4})-(\d{2})(.*)$/);
  if (m) {
    const [, year, month, suffix] = m;
    const name = (language === "en-US" ? MONTHS_EN : MONTHS_PT)[month];
    if (name) {
      return language === "en-US" ? `${name} ${year}${suffix}` : `${name} de ${year}${suffix}`;
    }
  }
  return raw;
}

export function formatPeriodLabel(
  start?: string,
  end?: string,
  language: ResumeLanguage = "pt-BR"
): string {
  const s = formatDateLabel(start, language);
  const e = formatDateLabel(end, language);
  if (s && e) return `${s} – ${e}`;
  return s || e;
}
