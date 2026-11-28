import JSZip from "jszip";
import type { ResumeData } from "@/types/resume";

const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?(?:9?\d{4}[\s\-]?\d{4})/;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9\-_%]+/i;
const GITHUB_RE = /(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9\-_]+/i;

const DATE_TOKEN =
  "(?:[a-zA-ZçÇ]+\\s*(?:de|/|\\s)\\s*(?:19|20)\\d{2}|\\d{2}/(?:19|20)\\d{2}|(?:19|20)\\d{2}(?:[-/]\\d{2})?)";
const END_TOKEN = `(?:${DATE_TOKEN}|atualidade|atual|presente|present|current)`;
const PERIOD_RE = new RegExp(`(${DATE_TOKEN})\\s*(?:[–\\-—]|\\ba\\b)+\\s*(${END_TOKEN})`, "i");

const MONTH_NAME_TO_NUM: Record<string, string> = {
  janeiro: "01", jan: "01", january: "01",
  fevereiro: "02", fev: "02", february: "02", feb: "02",
  março: "03", marco: "03", mar: "03", march: "03",
  abril: "04", abr: "04", april: "04", apr: "04",
  maio: "05", mai: "05", may: "05",
  junho: "06", jun: "06", june: "06",
  julho: "07", jul: "07", july: "07",
  agosto: "08", ago: "08", august: "08", aug: "08",
  setembro: "09", set: "09", september: "09", sep: "09",
  outubro: "10", out: "10", october: "10", oct: "10",
  novembro: "11", nov: "11", november: "11",
  dezembro: "12", dez: "12", december: "12", dec: "12",
};

const SECTION_ALIASES: Record<string, string[]> = {
  summary: ["resumo profissional", "resumo", "objetivo profissional", "objetivo", "perfil", "summary", "professional summary"],
  skills: ["habilidades técnicas", "habilidades e competências", "habilidades", "competências", "skills", "technical skills"],
  experience: ["experiência profissional", "experiências", "experiência", "experience", "professional experience", "histórico profissional"],
  projects: ["projetos em destaque", "projetos acadêmicos", "projetos", "projects"],
  education: ["formação acadêmica", "formação", "educação", "education", "escolaridade"],
};

function normalizeDateToken(token: string): string {
  const raw = token.trim();
  if (["atual", "atualidade", "presente", "present", "current"].includes(raw.toLowerCase())) {
    return "Atual";
  }
  const ym = raw.match(/^(\d{4})[-/](\d{2})$/);
  if (ym) return `${ym[1]}-${ym[2]}`;
  const my = raw.match(/^(\d{2})\/(\d{4})$/);
  if (my) return `${my[2]}-${my[1]}`;
  const named = raw.match(/^([a-zA-ZçÇ]+)\s*(?:de|\/|\s)\s*(\d{4})$/);
  if (named) {
    const num = MONTH_NAME_TO_NUM[named[1].toLowerCase()];
    if (num) return `${named[2]}-${num}`;
  }
  return raw;
}

function cleanMd(line: string): string {
  return line.replace(/[*_`]+/g, "").trim();
}

function detectSection(line: string): string | null {
  const cleaned = line.replace(/^[#*\-\s]+|[#*\s:]+$/g, "").toLowerCase();
  for (const [section, aliases] of Object.entries(SECTION_ALIASES)) {
    if (aliases.includes(cleaned)) return section;
  }
  return null;
}

export async function extractTextFromUpload(filename: string, bytes: Uint8Array): Promise<string> {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    const text = new TextDecoder("utf-8").decode(bytes);
    if (!text.trim()) throw new Error("O arquivo enviado está vazio.");
    return text;
  }

  if (lower.endsWith(".docx")) {
    if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
      throw new Error("Arquivo Word (.docx) inválido ou corrompido.");
    }
    const zip = await JSZip.loadAsync(bytes);
    const docFile = zip.file("word/document.xml");
    if (!docFile) throw new Error("Estrutura do arquivo Word (.docx) não reconhecida.");
    const xml = await docFile.async("string");
    const paragraphs = [...xml.matchAll(/<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g)]
      .map((m) =>
        [...m[1].matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)]
          .map((t) => t[1].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"))
          .join("")
          .trim()
      )
      .filter(Boolean);
    if (paragraphs.length === 0) {
      throw new Error("Nenhum texto legível foi encontrado no arquivo Word.");
    }
    return paragraphs.join("\n");
  }

  if (lower.endsWith(".pdf")) {
    const head = new TextDecoder("ascii").decode(bytes.slice(0, 16)).trimStart();
    if (!head.startsWith("%PDF-")) {
      throw new Error("Arquivo PDF inválido.");
    }
    const { extractText } = await import("unpdf");
    const result = await extractText(bytes, { mergePages: true });
    const text = (result.text || "").trim();
    if (text.length < 20) {
      throw new Error(
        "Esse PDF parece ser uma imagem escaneada (sem texto selecionável). Envie um PDF com texto ou preencha os campos."
      );
    }
    return text;
  }

  throw new Error("Formato não suportado. Envie um arquivo .pdf, .docx, .md ou .txt.");
}

export function parseResumeText(text: string): ResumeData {
  const rawLines = text.split(/\r?\n/);
  const headerLines: string[] = [];
  const sections: Record<string, string[]> = {};
  let currentSection: string | null = null;

  for (const line of rawLines) {
    const stripped = line.trim();
    if (!stripped) continue;
    const detected = detectSection(stripped);
    if (detected) {
      currentSection = detected;
      sections[detected] = sections[detected] ?? [];
      continue;
    }
    if (!currentSection) {
      headerLines.push(stripped);
    } else {
      sections[currentSection].push(stripped);
    }
  }

  const headerBlob = headerLines.join("\n");
  const emailM = headerBlob.match(EMAIL_RE);
  const phoneM = headerBlob.match(PHONE_RE);
  const linkedinM = headerBlob.match(LINKEDIN_RE);
  const githubM = headerBlob.match(GITHUB_RE);

  const name = headerLines[0] ? cleanMd(headerLines[0].replace(/^#+\s*/, "")) : "";
  let headline = "";
  let location = "";
  let website = "";
  const domainRe = /^(?:https?:\/\/)?[a-z0-9\-]+\.[a-z]{2,}(?:\/[^\s]*)?$/i;
  for (const hl of headerLines.slice(1)) {
    const cleanHl = cleanMd(hl);
    if (
      cleanHl.includes("@") ||
      PHONE_RE.test(cleanHl) ||
      /linkedin\.com|github\.com/i.test(cleanHl) ||
      cleanHl.includes("|")
    ) {
      const parts = cleanHl.split("|").map((p) => p.trim()).filter(Boolean);
      const isContactLine = parts.some(
        (p) => EMAIL_RE.test(p) || PHONE_RE.test(p) || LINKEDIN_RE.test(p) || GITHUB_RE.test(p)
      );
      if (isContactLine || parts.some((p) => domainRe.test(p))) {
        for (const p of parts) {
          if (EMAIL_RE.test(p) || PHONE_RE.test(p) || LINKEDIN_RE.test(p) || GITHUB_RE.test(p)) continue;
          if (domainRe.test(p)) {
            if (!website) website = p;
          } else if (!location) {
            location = p;
          }
        }
        continue;
      }
    }
    if (!headline) headline = cleanHl;
  }

  const skills: ResumeData["skills"] = [];
  for (const raw of sections.skills ?? []) {
    const clean = cleanMd(raw.replace(/^[-•*]\s*/, ""));
    if (!clean) continue;
    if (clean.includes(":")) {
      const [cat, rest] = clean.split(":", 2);
      const items = rest.split(/[,;|]/).map((i) => i.trim()).filter(Boolean);
      if (items.length) skills.push({ category: cat.trim(), items });
    } else {
      const items = clean.split(/[,;|]/).map((i) => i.trim()).filter(Boolean);
      if (items.length) {
        if (skills.length > 0) {
          skills[skills.length - 1].items.push(...items);
        } else {
          skills.push({ category: "Habilidades", items });
        }
      }
    }
  }

  const experience: ResumeData["experience"] = [];
  let curExp: ResumeData["experience"][number] | null = null;
  for (const raw of sections.experience ?? []) {
    const stripped = raw.trim();
    const isBullet = /^[-•*]/.test(stripped) && !stripped.startsWith("**");
    const clean = cleanMd(stripped.replace(/^[-•*]\s*/, ""));
    if (isBullet && curExp) {
      curExp.highlights.push(clean);
      continue;
    }
    const periodM = clean.match(PERIOD_RE);
    if (periodM) {
      const startDate = normalizeDateToken(periodM[1]);
      const endDate = normalizeDateToken(periodM[2]);
      const rolePart = clean.replace(PERIOD_RE, "").replace(/^[|\-–—\s]+|[|\-–—\s]+$/g, "");
      if (!curExp || curExp.start_date) {
        curExp = { company: "", location: "", role: rolePart, start_date: startDate, end_date: endDate, highlights: [] };
        experience.push(curExp);
      } else {
        curExp.role = rolePart || curExp.role;
        curExp.start_date = startDate;
        curExp.end_date = endDate;
      }
      continue;
    }
    // Continuação de bullet quebrado em múltiplas linhas
    if (
      curExp &&
      curExp.highlights.length > 0 &&
      !clean.includes("|") &&
      /^[a-zçáéíóúâêôãõ0-9(]/.test(clean)
    ) {
      curExp.highlights[curExp.highlights.length - 1] += ` ${clean}`;
      continue;
    }
    const parts = clean.split("|").map((p) => p.trim()).filter(Boolean);
    if (curExp && !curExp.company) {
      curExp.company = parts[0] || clean;
      curExp.location = parts[1] || "";
    } else {
      curExp = {
        company: parts[0] || clean,
        location: parts[1] || "",
        role: "",
        start_date: "",
        end_date: "",
        highlights: [],
      };
      experience.push(curExp);
    }
  }

  const education: ResumeData["education"] = [];
  let curEdu: ResumeData["education"][number] | null = null;
  for (const raw of sections.education ?? []) {
    const stripped = raw.trim();
    if (/^[-•*]/.test(stripped)) continue;
    const clean = cleanMd(stripped);
    const periodM = clean.match(PERIOD_RE);
    if (periodM) {
      const before = clean.replace(PERIOD_RE, "").replace(/^[|\-–—\s]+|[|\-–—\s]+$/g, "");
      const startDate = normalizeDateToken(periodM[1]);
      const endDate = normalizeDateToken(periodM[2]);
      if (!curEdu || curEdu.start_date) {
        curEdu = { institution: "", degree: before, location: "", start_date: startDate, end_date: endDate };
        education.push(curEdu);
      } else {
        curEdu.institution = before;
        curEdu.start_date = startDate;
        curEdu.end_date = endDate;
      }
      continue;
    }
    const parts = clean.split("|").map((p) => p.trim()).filter(Boolean);
    if (!curEdu || curEdu.institution) {
      curEdu = { institution: "", degree: parts[0] || clean, location: parts[1] || "", start_date: "", end_date: "" };
      education.push(curEdu);
    } else {
      curEdu.institution = parts[0] || clean;
      if (parts[1]) curEdu.location = parts[1];
    }
  }

  return {
    meta: { template: "harvard-1page", language: "pt-BR", visualStyle: "tradicional" },
    basics: {
      name,
      headline,
      location,
      phone: phoneM ? phoneM[0].trim() : "",
      email: emailM ? emailM[0] : "",
      linkedin: linkedinM ? linkedinM[0] : "",
      github: githubM ? githubM[0] : "",
      website,
    },
    summary: (sections.summary ?? []).map(cleanMd).join(" "),
    skills: skills.length ? skills : [{ category: "Competências", items: [""] }],
    experience,
    projects: [],
    education: education.length ? education : [{ institution: "", degree: "", location: "", start_date: "", end_date: "" }],
  };
}
