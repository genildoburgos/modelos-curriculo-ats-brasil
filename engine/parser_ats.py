"""Parser determinístico (sem IA) para importar currículos em TXT, MD, DOCX ou PDF para JSON."""

from __future__ import annotations

import re
import shutil
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any

from ._format import normalize_date_token

_DATE_TOKEN = (
    r"(?:[a-zA-ZçÇ]+\s*(?:de|/|\s)\s*(?:19|20)\d{2}"
    r"|\d{2}/(?:19|20)\d{2}"
    r"|(?:19|20)\d{2}(?:[-/]\d{2})?)"
)
_END_TOKEN = rf"(?:{_DATE_TOKEN}|atualidade|atual|presente|current)"

_EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")
_PHONE_RE = re.compile(r"(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?(?:9?\d{4}[\s\-]?\d{4})")
_LINKEDIN_RE = re.compile(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[a-zA-Z0-9\-_%]+", re.IGNORECASE)
_GITHUB_RE = re.compile(r"(?:https?://)?(?:www\.)?github\.com/[a-zA-Z0-9\-_]+", re.IGNORECASE)
_PERIOD_RE = re.compile(rf"({_DATE_TOKEN})\s*(?:[–\-—]|\ba\b)+\s*({_END_TOKEN})", re.IGNORECASE)

_SECTION_ALIASES: dict[str, tuple[str, ...]] = {
    "summary": ("resumo profissional", "resumo", "objetivo profissional", "objetivo", "perfil", "summary"),
    "skills": ("habilidades técnicas", "habilidades e competências", "habilidades", "competências", "skills", "stack"),
    "experience": ("experiência profissional", "experiências", "experiência", "experience", "histórico profissional"),
    "projects": ("projetos em destaque", "projetos acadêmicos", "projetos", "projects"),
    "education": ("formação acadêmica", "formação", "educação", "education", "escolaridade"),
    "certifications": ("certificações", "cursos e certificações", "certificados", "certifications"),
    "languages": ("idiomas", "línguas", "languages"),
}


def extract_text_from_file(path: Path) -> str:
    """Extrai texto linear de arquivos .txt, .md, .docx ou .pdf sem IA."""
    if not path.exists():
        raise FileNotFoundError(f"Arquivo não encontrado: {path}")

    suffix = path.suffix.lower()
    if suffix in {".txt", ".md"}:
        text = path.read_text(encoding="utf-8", errors="replace")
        if not text.strip():
            raise ValueError(f"O arquivo {path.name} está vazio.")
        return text

    if suffix == ".docx":
        try:
            with zipfile.ZipFile(path, "r") as zf:
                xml_bytes = zf.read("word/document.xml")
            root = ET.fromstring(xml_bytes)
        except (zipfile.BadZipFile, KeyError, ET.ParseError) as exc:
            raise ValueError(
                f"Arquivo DOCX inválido ou corrompido ({path.name}). Salve novamente no Word/Google Docs ou use Markdown."
            ) from exc

        ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        paragraphs: list[str] = []
        for p in root.findall(".//w:p", ns):
            texts = [t.text for t in p.findall(".//w:t", ns) if t.text]
            line = "".join(texts).strip()
            if line:
                paragraphs.append(line)
        if not paragraphs:
            raise ValueError(f"Nenhum texto legível encontrado em {path.name}.")
        return "\n".join(paragraphs)

    if suffix == ".pdf":
        extracted = ""
        if pdftotext := shutil.which("pdftotext"):
            proc = subprocess.run([pdftotext, str(path), "-"], capture_output=True, text=True, check=False)
            if proc.returncode == 0:
                extracted = proc.stdout
        if not extracted.strip():
            try:
                import pypdf  # type: ignore[import-not-found]

                reader = pypdf.PdfReader(str(path))
                extracted = "\n".join((page.extract_text() or "") for page in reader.pages)
            except ImportError as exc:
                raise RuntimeError(
                    "Para importar PDF localmente, instale 'pypdf' (pip install -r requirements.txt) ou 'pdftotext'."
                ) from exc
            except Exception as exc:
                raise ValueError(f"Não foi possível ler o PDF ({path.name}): {exc}") from exc

        if len(extracted.strip()) < 20:
            raise ValueError(
                f"O PDF ({path.name}) parece escaneado ou sem texto selecionável. "
                "Exporte como PDF com texto selecionável, .docx ou preencha o JSON do zero."
            )
        return extracted

    raise ValueError(f"Formato não suportado para importação: {suffix}. Use .pdf, .docx, .md ou .txt.")


def _detect_section(line: str) -> str | None:
    cleaned = re.sub(r"^[#*\-\s]+|[#*\s:]+$", "", line).lower()
    for section, aliases in _SECTION_ALIASES.items():
        if cleaned in aliases:
            return section
    return None


def _clean_md(line: str) -> str:
    return re.sub(r"[*_`]+", "", line).strip()


def _parse_skills(lines: list[str]) -> list[dict[str, Any]]:
    groups: list[dict[str, Any]] = []
    for raw in lines:
        line = _clean_md(raw.lstrip("-•* "))
        if not line:
            continue
        if ":" in line:
            cat, rest = line.split(":", 1)
            items = [i.strip() for i in re.split(r"[,;|]", rest) if i.strip()]
            if items:
                groups.append({"category": cat.strip(), "items": items})
        else:
            items = [i.strip() for i in re.split(r"[,;|]", line) if i.strip()]
            if items:
                groups.append({"category": "Geral", "items": items})
    return groups


def _parse_experience(lines: list[str]) -> list[dict[str, Any]]:
    experiences: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None

    for raw in lines:
        stripped = raw.strip()
        if not stripped:
            continue
        is_bullet = stripped.startswith(("-", "•", "*")) and not stripped.startswith("**")
        clean = _clean_md(stripped.lstrip("-•* "))

        if is_bullet and current is not None:
            current["highlights"].append(clean)
            continue

        period_match = _PERIOD_RE.search(clean)
        if period_match:
            start_d = normalize_date_token(period_match.group(1))
            end_d = normalize_date_token(period_match.group(2))
            role_part = _PERIOD_RE.sub("", clean).strip(" |-–—")
            if current is None:
                current = {
                    "company": "Empresa não identificada",
                    "location": "",
                    "role": role_part or "Cargo",
                    "start_date": start_d,
                    "end_date": end_d,
                    "highlights": [],
                }
                experiences.append(current)
            else:
                current["role"] = role_part or current["role"]
                current["start_date"] = start_d
                current["end_date"] = end_d
            continue

        # Linha de cabeçalho de empresa (ex: "Empresa X | Recife, PE")
        parts = [p.strip() for p in clean.split("|") if p.strip()]
        current = {
            "company": parts[0] if parts else clean,
            "location": parts[1] if len(parts) > 1 else "",
            "role": "",
            "start_date": "2024-01",
            "end_date": "Atual",
            "highlights": [],
        }
        experiences.append(current)

    return experiences


def _parse_education(lines: list[str]) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None
    for raw in lines:
        stripped = raw.strip()
        if not stripped:
            continue
        clean = _clean_md(stripped.lstrip("-•* "))
        if stripped.startswith(("-", "•")) and current is not None:
            current["details"] = clean
            continue
        period_match = _PERIOD_RE.search(clean)
        if period_match and current is not None:
            current["institution"] = _PERIOD_RE.sub("", clean).strip(" |-–—")
            current["start_date"] = normalize_date_token(period_match.group(1))
            current["end_date"] = normalize_date_token(period_match.group(2))
            continue
        if current is None or current.get("institution"):
            current = {"institution": "", "degree": clean}
            items.append(current)
        else:
            parts = [p.strip() for p in clean.split("|") if p.strip()]
            current["institution"] = parts[0] if parts else clean
    for edu in items:
        if not edu.get("institution"):
            edu["institution"] = edu["degree"]
    return items


def _parse_projects(lines: list[str]) -> list[dict[str, Any]]:
    projects: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None
    for raw in lines:
        stripped = raw.strip()
        if not stripped:
            continue
        is_bullet = stripped.startswith(("-", "•", "*")) and not stripped.startswith("**")
        clean = _clean_md(stripped.lstrip("-•* "))
        if is_bullet and current is not None:
            current["highlights"].append(clean)
            continue
        if clean.lower().startswith("link:") and current is not None:
            current["url"] = clean.split(":", 1)[1].strip()
            continue

        year_m = re.search(r"\b((?:19|20)\d{2})\b", clean)
        year = year_m.group(1) if year_m else ""
        title_no_year = re.sub(r"\|\s*(?:19|20)\d{2}", "", clean).strip()
        stack = ""
        if "(" in title_no_year and ")" in title_no_year:
            m = re.match(r"^(.*?)\(([^)]+)\)\s*$", title_no_year)
            if m:
                title_no_year, stack = m.group(1).strip(), m.group(2).strip()
        current = {"name": title_no_year, "highlights": []}
        if stack:
            current["stack"] = stack
        if year:
            current["year"] = year
        projects.append(current)
    return projects


def parse_resume_text(text: str) -> dict[str, Any]:
    """Converte texto linear de currículo no JSON canônico (Etapa 1 do wizard)."""
    raw_lines = [ln.rstrip() for ln in text.splitlines()]
    non_empty = [ln.strip() for ln in raw_lines if ln.strip()]

    header_lines: list[str] = []
    sections: dict[str, list[str]] = {}
    current_section: str | None = None

    for line in raw_lines:
        stripped = line.strip()
        if not stripped:
            continue
        detected = _detect_section(stripped)
        if detected:
            current_section = detected
            sections.setdefault(detected, [])
            continue
        if current_section is None:
            header_lines.append(stripped)
        else:
            sections[current_section].append(stripped)

    header_blob = "\n".join(header_lines) if header_lines else "\n".join(non_empty[:6])
    email_m = _EMAIL_RE.search(header_blob)
    phone_m = _PHONE_RE.search(header_blob)
    linkedin_m = _LINKEDIN_RE.search(header_blob)
    github_m = _GITHUB_RE.search(header_blob)

    name = _clean_md(header_lines[0].lstrip("# ")) if header_lines else "Nome Completo"
    headline = ""
    location = ""
    for hl in header_lines[1:]:
        clean_hl = _clean_md(hl)
        if any(tok in clean_hl for tok in ("@", "linkedin.com", "github.com")):
            parts = [p.strip() for p in clean_hl.split("|")]
            if parts and not _EMAIL_RE.search(parts[0]) and not _PHONE_RE.search(parts[0]):
                location = parts[0]
            continue
        if not headline:
            headline = clean_hl

    basics: dict[str, Any] = {
        "name": name,
        "email": email_m.group(0) if email_m else "seuemail@exemplo.com",
    }
    if headline:
        basics["headline"] = headline
    if location:
        basics["location"] = location
    if phone_m:
        basics["phone"] = phone_m.group(0).strip()
    if linkedin_m:
        basics["linkedin"] = linkedin_m.group(0)
    if github_m:
        basics["github"] = github_m.group(0)

    summary = " ".join(_clean_md(ln) for ln in sections.get("summary", []))
    skills = _parse_skills(sections.get("skills", [])) or [{"category": "Geral", "items": ["A preencher"]}]
    experience = _parse_experience(sections.get("experience", []))
    education = _parse_education(sections.get("education", [])) or [
        {"institution": "Instituição a preencher", "degree": "Formação a preencher"}
    ]

    result: dict[str, Any] = {
        "meta": {"template": "harvard-1page", "language": "pt-BR"},
        "basics": basics,
        "summary": summary,
        "skills": skills,
        "experience": experience,
        "education": education,
    }

    if sections.get("projects"):
        result["projects"] = _parse_projects(sections["projects"])
    if sections.get("certifications"):
        result["certifications"] = [
            {"name": _clean_md(ln.lstrip("-•* "))} for ln in sections["certifications"] if ln.strip()
        ]
    if sections.get("languages"):
        langs: list[dict[str, str]] = []
        for ln in sections["languages"]:
            clean = _clean_md(ln.lstrip("-•* "))
            if ":" in clean:
                lname, level = clean.split(":", 1)
                langs.append({"name": lname.strip(), "level": level.strip()})
            elif clean:
                langs.append({"name": clean, "level": "Informado"})
        if langs:
            result["languages"] = langs

    return result


def parse_resume_file(path: Path) -> dict[str, Any]:
    """Lê um arquivo de currículo (.pdf, .docx, .md, .txt) e retorna o JSON estruturado."""
    text = extract_text_from_file(path)
    return parse_resume_text(text)
