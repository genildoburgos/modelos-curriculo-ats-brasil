export type TemplateId =
  | "harvard-1page"
  | "harvard-2pages"
  | "primeiro-emprego"
  | "transicao-carreira";

export type ResumeLanguage = "pt-BR" | "en-US";
export type VisualStyle = "tradicional" | "moderno";
export type ResumeDensity = "compacto" | "padrao" | "confortavel";
export type ResumeFontSize = "pequena" | "media" | "grande";

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface ExperienceItem {
  company: string;
  location?: string;
  role: string;
  start_date: string;
  end_date?: string;
  tag?: string;
  highlights: string[];
}

export interface ProjectItem {
  name: string;
  stack?: string;
  url?: string;
  year?: string;
  highlights: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  details?: string;
}

export interface CertificationItem {
  name: string;
  issuer?: string;
  year?: string;
}

export interface LanguageItem {
  name: string;
  level: string;
}

export interface ResumeData {
  meta?: {
    template?: TemplateId;
    language?: ResumeLanguage;
    visualStyle?: VisualStyle;
    density?: ResumeDensity;
    fontSize?: ResumeFontSize;
    target_role?: string;
    target_keywords?: string[];
  };
  basics: {
    name: string;
    headline?: string;
    location?: string;
    phone?: string;
    email: string;
    linkedin?: string;
    github?: string;
    website?: string;
  };
  summary: string;
  skills: SkillGroup[];
  experience: ExperienceItem[];
  projects?: ProjectItem[];
  education: EducationItem[];
  certifications?: CertificationItem[];
  languages?: LanguageItem[];
}

export interface AuditIssue {
  severity: "error" | "warning" | "info";
  code: string;
  message: string;
}

export interface ValidateResponse {
  valid: boolean;
  schema_errors: string[];
  issues: AuditIssue[];
}

export interface ExampleProfile {
  id: string;
  filename: string;
  template: TemplateId;
  target_role: string;
  data: ResumeData;
}

export const EMPTY_RESUME: ResumeData = {
  meta: {
    template: "harvard-1page",
    language: "pt-BR",
    visualStyle: "tradicional",
    density: "padrao",
    fontSize: "media",
    target_role: "",
    target_keywords: [],
  },
  basics: {
    name: "",
    headline: "",
    location: "",
    phone: "",
    email: "",
    linkedin: "",
    github: "",
  },
  summary: "",
  skills: [{ category: "Competências Técnicas", items: [""] }],
  experience: [],
  projects: [],
  education: [{ institution: "", degree: "", location: "", start_date: "", end_date: "" }],
};
