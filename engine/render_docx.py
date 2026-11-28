"""Renderizador de currículo estruturado (JSON) para DOCX ATS-friendly sem dependências externas."""

from __future__ import annotations

import zipfile
from pathlib import Path
from typing import Any
from xml.sax.saxutils import escape

from ._format import format_period, get_section_title, get_template_section_order

_CONTENT_TYPES_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>"""

_RELS_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>"""

_DOC_RELS_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>"""

_STYLES_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:rPr>
      <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
      <w:sz w:val="21"/>
      <w:color w:val="212529"/>
    </w:rPr>
  </w:style>
</w:styles>"""


def _p(runs: list[tuple[str, bool, bool, int, str]], space_after: int = 60, space_before: int = 0, border_bottom: bool = False) -> str:
    """Monta um parágrafo OOXML simples (1 coluna linear, ATS-safe)."""
    pbdr = ""
    if border_bottom:
        pbdr = '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="0E4194"/></w:pBdr>'
    ppr = f'<w:pPr>{pbdr}<w:spacing w:before="{space_before}" w:after="{space_after}"/></w:pPr>'

    run_xml: list[str] = []
    for text, bold, italic, size_half_pt, color in runs:
        if not text:
            continue
        b_tag = "<w:b/>" if bold else ""
        i_tag = "<w:i/>" if italic else ""
        rpr = (
            f'<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>'
            f'{b_tag}{i_tag}<w:sz w:val="{size_half_pt}"/><w:color w:val="{color}"/></w:rPr>'
        )
        run_xml.append(f'<w:r>{rpr}<w:t xml:space="preserve">{escape(text)}</w:t></w:r>')

    return f"<w:p>{ppr}{''.join(run_xml)}</w:p>"


def _section_title(title: str) -> str:
    return _p(
        [(title.upper(), True, False, 22, "0E4194")],
        space_before=140,
        space_after=60,
        border_bottom=True,
    )


def build_docx_xml(data: dict[str, Any]) -> str:
    """Gera o XML principal word/document.xml a partir do JSON canônico."""
    meta = data.get("meta") or {}
    language = meta.get("language") or "pt-BR"
    template = meta.get("template") or "harvard-1page"
    basics = data.get("basics", {})
    body: list[str] = []

    name = (basics.get("name") or "").strip()
    if name:
        body.append(_p([(name, True, False, 32, "0E4194")], space_after=20))

    headline = (basics.get("headline") or "").strip()
    if headline:
        body.append(_p([(headline, True, False, 21, "212529")], space_after=30))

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
        body.append(_p([(contact_line, False, False, 19, "495057")], space_after=80))

    def add_summary() -> None:
        summary = (data.get("summary") or "").strip()
        if summary:
            body.append(_section_title(get_section_title("summary", language)))
            body.append(_p([(summary, False, False, 20, "212529")], space_after=60))

    def add_skills() -> None:
        skills = data.get("skills") or []
        if skills:
            body.append(_section_title(get_section_title("skills", language)))
            for group in skills:
                cat = (group.get("category") or "").strip()
                items = ", ".join(i.strip() for i in group.get("items", []) if i and i.strip())
                if cat and items:
                    body.append(_p([(f"{cat}: ", True, False, 20, "212529"), (items, False, False, 20, "212529")], space_after=30))
                elif items:
                    body.append(_p([(items, False, False, 20, "212529")], space_after=30))

    def add_experience() -> None:
        experience = data.get("experience") or []
        if experience:
            body.append(_section_title(get_section_title("experience", language)))
            for exp in experience:
                company = (exp.get("company") or "").strip()
                location = (exp.get("location") or "").strip()
                role = (exp.get("role") or "").strip()
                tag = (exp.get("tag") or "").strip()
                period = format_period(exp.get("start_date"), exp.get("end_date"), language=language)

                role_label = f"{role} ({tag})" if tag else role
                header = role_label + (f" | {period}" if period else "")
                sub = company + (f" | {location}" if location else "")

                body.append(_p([(header, True, False, 21, "212529")], space_before=60, space_after=15))
                body.append(_p([(sub, False, True, 20, "495057")], space_after=30))
                for h in exp.get("highlights") or []:
                    if h and h.strip():
                        body.append(_p([(f"• {h.strip()}", False, False, 20, "212529")], space_after=25))

    def add_projects() -> None:
        projects = data.get("projects") or []
        if projects:
            body.append(_section_title(get_section_title("projects", language)))
            for proj in projects:
                pname = (proj.get("name") or "").strip()
                stack = (proj.get("stack") or "").strip()
                year = (proj.get("year") or "").strip()
                url = (proj.get("url") or "").strip()

                title = pname + (f" ({stack})" if stack else "") + (f" | {year}" if year else "")
                body.append(_p([(title, True, False, 20, "212529")], space_before=40, space_after=15))
                if url:
                    body.append(_p([(f"Link: {url}", False, True, 19, "495057")], space_after=20))
                for h in proj.get("highlights") or []:
                    if h and h.strip():
                        body.append(_p([(f"• {h.strip()}", False, False, 20, "212529")], space_after=25))

    def add_education() -> None:
        education = data.get("education") or []
        if education:
            body.append(_section_title(get_section_title("education", language)))
            for edu in education:
                inst = (edu.get("institution") or "").strip()
                deg = (edu.get("degree") or "").strip()
                period = format_period(edu.get("start_date"), edu.get("end_date"), language=language)
                body.append(_p([(deg + (f" | {period}" if period else ""), True, False, 20, "212529")], space_before=40, space_after=15))
                body.append(_p([(inst, False, True, 20, "495057")], space_after=30))
                details = (edu.get("details") or "").strip()
                if details:
                    body.append(_p([(f"• {details}", False, False, 20, "212529")], space_after=25))

    def add_certifications() -> None:
        certs = data.get("certifications") or []
        if certs:
            body.append(_section_title(get_section_title("certifications", language)))
            for cert in certs:
                cname = (cert.get("name") or "").strip()
                issuer = (cert.get("issuer") or "").strip()
                year = (cert.get("year") or "").strip()
                meta_txt = " - ".join(p for p in (issuer, year) if p)
                text = f"• {cname}" + (f" ({meta_txt})" if meta_txt else "")
                body.append(_p([(text, False, False, 20, "212529")], space_after=25))

    def add_languages() -> None:
        langs = data.get("languages") or []
        if langs:
            body.append(_section_title(get_section_title("languages", language)))
            for lang in langs:
                lname = (lang.get("name") or "").strip()
                level = (lang.get("level") or "").strip()
                text = f"• {lname}: {level}" if level else f"• {lname}"
                body.append(_p([(text, False, False, 20, "212529")], space_after=25))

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

    sect_pr = (
        '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/>'
        '<w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/></w:sectPr>'
    )
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        f"<w:body>{''.join(body)}{sect_pr}</w:body></w:document>"
    )


def render_docx(data: dict[str, Any], output_path: Path) -> Path:
    """Escreve o arquivo .docx válido no caminho informado."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc_xml = build_docx_xml(data)

    with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", _CONTENT_TYPES_XML)
        zf.writestr("_rels/.rels", _RELS_XML)
        zf.writestr("word/_rels/document.xml.rels", _DOC_RELS_XML)
        zf.writestr("word/styles.xml", _STYLES_XML)
        zf.writestr("word/document.xml", doc_xml)

    return output_path
