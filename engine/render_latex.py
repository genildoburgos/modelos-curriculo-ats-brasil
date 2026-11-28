"""Renderizador de currículo estruturado (JSON) para LaTeX Harvard/ATS e compilação local para PDF."""

from __future__ import annotations

import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from ._format import format_period, get_section_title, get_template_section_order

_LATEX_ESCAPES = {
    "\\": r"\textbackslash{}",
    "&": r"\&",
    "%": r"\%",
    "$": r"\$",
    "#": r"\#",
    "_": r"\_",
    "{": r"\{",
    "}": r"\}",
    "~": r"\textasciitilde{}",
    "^": r"\textasciicircum{}",
}


def tex_escape(value: str | None) -> str:
    """Escapa caracteres especiais de LaTeX preservando texto legível para ATS."""
    if not value:
        return ""
    out: list[str] = []
    for ch in value:
        out.append(_LATEX_ESCAPES.get(ch, ch))
    return "".join(out)


def _format_period(start: str | None, end: str | None, language: str = "pt-BR") -> str:
    return tex_escape(format_period(start, end, language=language, sep=" -- "))


def _clean_url(url: str) -> str:
    u = url.strip()
    if u.startswith(("http://", "https://")):
        return u
    return f"https://{u}"


def _build_header(basics: dict[str, Any]) -> str:
    name = tex_escape(basics.get("name"))
    headline = tex_escape(basics.get("headline"))

    parts: list[str] = []
    for field in ("location", "phone"):
        val = (basics.get(field) or "").strip()
        if val:
            parts.append(tex_escape(val))

    email = (basics.get("email") or "").strip()
    if email:
        parts.append(rf"\href{{mailto:{email}}}{{{tex_escape(email)}}}")

    for field in ("linkedin", "github", "website"):
        val = (basics.get(field) or "").strip()
        if val:
            parts.append(rf"\href{{{_clean_url(val)}}}{{{tex_escape(val)}}}")

    lines = [
        r"\begin{center}",
        rf"    \textbf{{\Huge \scshape \color{{primary}} {name}}} \\ \vspace{{3pt}}",
    ]
    if headline:
        lines.append(rf"    \small \textbf{{{headline}}} \\ \vspace{{3pt}}")
    if parts:
        lines.append(r"    \small " + r" $|$ ".join(parts))
    lines.append(r"\end{center}")
    lines.append(r"\vspace{-8pt}")
    return "\n".join(lines)


def _build_summary(summary: str, language: str = "pt-BR") -> str:
    if not summary.strip():
        return ""
    return "\n".join([
        rf"\section{{{tex_escape(get_section_title('summary', language))}}}",
        rf"\small{{{tex_escape(summary.strip())}}}",
        r"\vspace{-4pt}",
    ])


def _build_skills(skills: list[dict[str, Any]], language: str = "pt-BR") -> str:
    if not skills:
        return ""
    lines = [
        rf"\section{{{tex_escape(get_section_title('skills', language))}}}",
        r"\begin{itemize}[leftmargin=0.15in, label={}]",
        r"    \small{\item{",
    ]
    entries: list[str] = []
    for group in skills:
        cat = tex_escape((group.get("category") or "").strip())
        items = ", ".join(tex_escape(i.strip()) for i in group.get("items", []) if i and i.strip())
        if cat and items:
            entries.append(rf"        \textbf{{{cat}:}} {items} \\")
        elif items:
            entries.append(rf"        {items} \\")
    if entries:
        entries[-1] = entries[-1].removesuffix(r" \\")
    lines.extend(entries)
    lines.extend([
        r"    }}",
        r"\end{itemize}",
        r"\vspace{-6pt}",
    ])
    return "\n".join(lines)


def _build_experience(experience: list[dict[str, Any]], language: str = "pt-BR") -> str:
    if not experience:
        return ""
    lines = [
        rf"\section{{{tex_escape(get_section_title('experience', language))}}}",
        r"\resumeSubHeadingListStart",
    ]
    for exp in experience:
        company = tex_escape((exp.get("company") or "").strip())
        location = tex_escape((exp.get("location") or "").strip())
        role = tex_escape((exp.get("role") or "").strip())
        tag = tex_escape((exp.get("tag") or "").strip())
        role_label = f"{role} ({tag})" if tag else role
        period = _format_period(exp.get("start_date"), exp.get("end_date"), language=language)

        lines.append(rf"  \resumeSubheading{{{role_label}}}{{{period}}}{{{company}}}{{{location}}}")
        highlights = [h.strip() for h in (exp.get("highlights") or []) if h and h.strip()]
        if highlights:
            lines.append(r"  \resumeItemListStart")
            for h in highlights:
                lines.append(rf"    \resumeItem{{{tex_escape(h)}}}")
            lines.append(r"  \resumeItemListEnd")
    lines.append(r"\resumeSubHeadingListEnd")
    lines.append(r"\vspace{-4pt}")
    return "\n".join(lines)


def _build_projects(projects: list[dict[str, Any]], language: str = "pt-BR") -> str:
    if not projects:
        return ""
    lines = [
        rf"\section{{{tex_escape(get_section_title('projects', language))}}}",
        r"\resumeSubHeadingListStart",
    ]
    for proj in projects:
        name = tex_escape((proj.get("name") or "").strip())
        stack = tex_escape((proj.get("stack") or "").strip())
        year = tex_escape((proj.get("year") or "").strip())
        url = (proj.get("url") or "").strip()

        title = rf"\textbf{{{name}}}" + (rf" $|$ \emph{{{stack}}}" if stack else "")
        right = rf"\href{{{_clean_url(url)}}}{{{tex_escape(url)}}}" if url else year
        lines.append(rf"  \resumeSubheading{{{title}}}{{{right}}}{{}}{{}}")
        highlights = [h.strip() for h in (proj.get("highlights") or []) if h and h.strip()]
        if highlights:
            lines.append(r"  \resumeItemListStart")
            for h in highlights:
                lines.append(rf"    \resumeItem{{{tex_escape(h)}}}")
            lines.append(r"  \resumeItemListEnd")
    lines.append(r"\resumeSubHeadingListEnd")
    return "\n".join(lines)


def _build_education(education: list[dict[str, Any]], language: str = "pt-BR") -> str:
    if not education:
        return ""
    lines = [
        rf"\section{{{tex_escape(get_section_title('education', language))}}}",
        r"\resumeSubHeadingListStart",
    ]
    for edu in education:
        inst = tex_escape((edu.get("institution") or "").strip())
        deg = tex_escape((edu.get("degree") or "").strip())
        loc = tex_escape((edu.get("location") or "").strip())
        period = _format_period(edu.get("start_date"), edu.get("end_date"), language=language)
        lines.append(rf"  \resumeSubheading{{{deg}}}{{{period}}}{{{inst}}}{{{loc}}}")
        details = (edu.get("details") or "").strip()
        if details:
            lines.append(r"  \resumeItemListStart")
            lines.append(rf"    \resumeItem{{{tex_escape(details)}}}")
            lines.append(r"  \resumeItemListEnd")
    lines.append(r"\resumeSubHeadingListEnd")
    return "\n".join(lines)


def _build_certifications(certs: list[dict[str, Any]], language: str = "pt-BR") -> str:
    if not certs:
        return ""
    lines = [
        rf"\section{{{tex_escape(get_section_title('certifications', language))}}}",
        r"\resumeItemListStart",
    ]
    for cert in certs:
        cname = tex_escape((cert.get("name") or "").strip())
        issuer = tex_escape((cert.get("issuer") or "").strip())
        year = tex_escape((cert.get("year") or "").strip())
        meta = " -- ".join(p for p in (issuer, year) if p)
        text = cname + (f" ({meta})" if meta else "")
        lines.append(rf"  \resumeItem{{{text}}}")
    lines.append(r"\resumeItemListEnd")
    return "\n".join(lines)


def _build_languages(langs: list[dict[str, Any]], language: str = "pt-BR") -> str:
    if not langs:
        return ""
    lines = [
        rf"\section{{{tex_escape(get_section_title('languages', language))}}}",
        r"\resumeItemListStart",
    ]
    for lang in langs:
        lname = tex_escape((lang.get("name") or "").strip())
        level = tex_escape((lang.get("level") or "").strip())
        text = rf"\textbf{{{lname}:}} {level}" if level else lname
        lines.append(rf"  \resumeItem{{{text}}}")
    lines.append(r"\resumeItemListEnd")
    return "\n".join(lines)


def render_latex(
    data: dict[str, Any],
    commands_path: Path,
    template: str | None = None,
) -> str:
    """Gera um arquivo .tex standalone pronto para pdflatex, tectonic ou Overleaf."""
    meta = data.get("meta") or {}
    language = meta.get("language") or "pt-BR"
    chosen_template = template or meta.get("template") or "harvard-1page"
    commands_tex = commands_path.read_text(encoding="utf-8")
    if language == "en-US":
        commands_tex = commands_tex.replace("[brazilian]{babel}", "[english]{babel}")

    basics = data.get("basics") or {}
    title_prefix = "Resume" if language == "en-US" else "Currículo"
    pdf_title = tex_escape(f"{title_prefix} - {basics.get('name', 'Candidate')}")

    builders = {
        "summary": lambda: _build_summary(data.get("summary") or "", language=language),
        "skills": lambda: _build_skills(data.get("skills") or [], language=language),
        "experience": lambda: _build_experience(data.get("experience") or [], language=language),
        "projects": lambda: _build_projects(data.get("projects") or [], language=language),
        "education": lambda: _build_education(data.get("education") or [], language=language),
        "certifications": lambda: _build_certifications(data.get("certifications") or [], language=language),
        "languages": lambda: _build_languages(data.get("languages") or [], language=language),
    }

    sections = [_build_header(basics)]
    order = get_template_section_order(chosen_template)
    for idx, key in enumerate(order):
        if key == "pagebreak":
            has_after = any(builders[k]() for k in order[idx + 1 :] if k in builders)
            if has_after:
                sections.append(r"\newpage")
            continue
        rendered = builders[key]()
        if rendered:
            sections.append(rendered)

    body = "\n\n".join(s for s in sections if s)

    return "\n".join([
        "%-------------------------",
        f"% Currículo ATS Brasil - Modelo {chosen_template}",
        "% Gerado automaticamente via engine/render_latex.py",
        "%-------------------------",
        "",
        r"\documentclass[letterpaper,10pt]{article}",
        "",
        commands_tex.strip(),
        "",
        r"\hypersetup{",
        r"    colorlinks=true,",
        r"    linkcolor=primary,",
        r"    filecolor=primary,",
        r"    urlcolor=primary,",
        rf"    pdftitle={{{pdf_title}}},",
        r"    pdfpagemode=FullScreen,",
        r"}",
        "",
        r"\begin{document}",
        "",
        body,
        "",
        r"\end{document}",
        "",
    ])


@dataclass
class PdfCompileResult:
    success: bool
    pdf_path: Path | None
    compiler: str | None
    message: str


def compile_pdf(tex_path: Path, output_dir: Path | None = None) -> PdfCompileResult:
    """Compila o arquivo .tex para .pdf localmente usando tectonic ou pdflatex."""
    out_dir = output_dir or tex_path.parent
    out_dir.mkdir(parents=True, exist_ok=True)
    expected_pdf = out_dir / f"{tex_path.stem}.pdf"

    if tectonic := shutil.which("tectonic"):
        proc = subprocess.run(
            [tectonic, "--outdir", str(out_dir), str(tex_path)],
            capture_output=True,
            text=True,
            check=False,
        )
        if proc.returncode == 0 and expected_pdf.exists():
            return PdfCompileResult(True, expected_pdf, "tectonic", "PDF compilado com tectonic.")
        return PdfCompileResult(False, None, "tectonic", proc.stderr or proc.stdout)

    if pdflatex := shutil.which("pdflatex"):
        proc = subprocess.run(
            [
                pdflatex,
                "-interaction=nonstopmode",
                "-halt-on-error",
                "-output-directory",
                str(out_dir),
                str(tex_path),
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        if proc.returncode == 0 and expected_pdf.exists():
            return PdfCompileResult(True, expected_pdf, "pdflatex", "PDF compilado com pdflatex.")
        return PdfCompileResult(False, None, "pdflatex", proc.stderr or proc.stdout)

    return PdfCompileResult(
        False,
        None,
        None,
        "Nenhum compilador LaTeX (tectonic ou pdflatex) encontrado no PATH. "
        "O arquivo .tex standalone foi gerado e pode ser compilado no Overleaf, via TeX Live ou Docker.",
    )
