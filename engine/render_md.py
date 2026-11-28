"""Renderizador de currículo estruturado (JSON) para Markdown ATS-friendly."""

from __future__ import annotations

from typing import Any

from ._format import format_period, get_section_title, get_template_section_order


def render_markdown(data: dict[str, Any]) -> str:
    """Converte o JSON canônico de currículo em Markdown linear de 1 coluna."""
    meta = data.get("meta") or {}
    language = meta.get("language") or "pt-BR"
    template = meta.get("template") or "harvard-1page"
    basics = data.get("basics", {})
    lines: list[str] = []

    name = basics.get("name", "").strip()
    if name:
        lines.append(f"# {name}")
    headline = basics.get("headline", "").strip()
    if headline:
        lines.append(f"**{headline}**")

    contact_parts = [
        basics.get("location"),
        basics.get("phone"),
        basics.get("email"),
        basics.get("linkedin"),
        basics.get("github"),
        basics.get("website"),
    ]
    contact_line = " | ".join(p.strip() for p in contact_parts if p and p.strip())
    if contact_line:
        lines.append(contact_line)

    def add_summary() -> None:
        summary = (data.get("summary") or "").strip()
        if summary:
            lines.extend(["", f"## {get_section_title('summary', language).upper()}", summary])

    def add_skills() -> None:
        skills = data.get("skills") or []
        if skills:
            lines.extend(["", f"## {get_section_title('skills', language).upper()}"])
            for group in skills:
                cat = (group.get("category") or "").strip()
                items = ", ".join(i.strip() for i in group.get("items", []) if i and i.strip())
                if cat and items:
                    lines.append(f"- **{cat}:** {items}")
                elif items:
                    lines.append(f"- {items}")

    def add_experience() -> None:
        experience = data.get("experience") or []
        if experience:
            lines.extend(["", f"## {get_section_title('experience', language).upper()}"])
            for exp in experience:
                company = (exp.get("company") or "").strip()
                location = (exp.get("location") or "").strip()
                role = (exp.get("role") or "").strip()
                tag = (exp.get("tag") or "").strip()
                period = format_period(exp.get("start_date"), exp.get("end_date"), language=language)

                role_label = f"{role} ({tag})" if tag else role
                header = f"**{role_label}**" + (f" | {period}" if period else "")
                sub = f"*{company}*" + (f" | {location}" if location else "")
                lines.extend(["", header, sub])

                for h in exp.get("highlights") or []:
                    if h and h.strip():
                        lines.append(f"- {h.strip()}")

    def add_projects() -> None:
        projects = data.get("projects") or []
        if projects:
            lines.extend(["", f"## {get_section_title('projects', language).upper()}"])
            for proj in projects:
                pname = (proj.get("name") or "").strip()
                stack = (proj.get("stack") or "").strip()
                year = (proj.get("year") or "").strip()
                url = (proj.get("url") or "").strip()

                title_parts = [f"**{pname}**"]
                if stack:
                    title_parts.append(f"({stack})")
                if year:
                    title_parts.append(f"| {year}")
                lines.extend(["", " ".join(title_parts)])
                if url:
                    lines.append(f"Link: {url}")
                for h in proj.get("highlights") or []:
                    if h and h.strip():
                        lines.append(f"- {h.strip()}")

    def add_education() -> None:
        education = data.get("education") or []
        if education:
            lines.extend(["", f"## {get_section_title('education', language).upper()}"])
            for edu in education:
                inst = (edu.get("institution") or "").strip()
                deg = (edu.get("degree") or "").strip()
                period = format_period(edu.get("start_date"), edu.get("end_date"), language=language)
                lines.extend(["", f"**{deg}**" + (f" | {period}" if period else "")])
                lines.append(f"*{inst}*")
                details = (edu.get("details") or "").strip()
                if details:
                    lines.append(f"- {details}")

    def add_certifications() -> None:
        certs = data.get("certifications") or []
        if certs:
            lines.extend(["", f"## {get_section_title('certifications', language).upper()}"])
            for cert in certs:
                cname = (cert.get("name") or "").strip()
                issuer = (cert.get("issuer") or "").strip()
                year = (cert.get("year") or "").strip()
                meta_txt = " - ".join(p for p in (issuer, year) if p)
                lines.append(f"- {cname}" + (f" ({meta_txt})" if meta_txt else ""))

    def add_languages() -> None:
        langs = data.get("languages") or []
        if langs:
            lines.extend(["", f"## {get_section_title('languages', language).upper()}"])
            for lang in langs:
                lname = (lang.get("name") or "").strip()
                level = (lang.get("level") or "").strip()
                lines.append(f"- **{lname}:** {level}" if level else f"- {lname}")

    handlers = {
        "summary": add_summary,
        "skills": add_skills,
        "experience": add_experience,
        "projects": add_projects,
        "education": add_education,
        "certifications": add_certifications,
        "languages": add_languages,
    }
    for key in get_template_section_order(template):
        if key in handlers:
            handlers[key]()

    lines.append("")
    return "\n".join(lines)
