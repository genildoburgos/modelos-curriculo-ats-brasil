"""Gerador de PDF ATS-friendly em Python puro (stdlib) como fallback sem LaTeX/Docker."""

from __future__ import annotations

import textwrap
from pathlib import Path
from typing import Any

from ._format import format_period, get_section_title, get_template_section_order

# Carta (Letter): 612 x 792 pt (~margem de 1.3cm)
_PAGE_W = 612
_PAGE_H = 792
_MARGIN_X = 38
_MARGIN_TOP = 40
_MARGIN_BOTTOM = 40
_CONTENT_W = _PAGE_W - 2 * _MARGIN_X


def _pdf_escape(text: str) -> str:
    """Escapa string para sintaxe PDF literal em WinAnsiEncoding (cp1252)."""
    encoded = text.encode("cp1252", errors="replace").decode("latin-1")
    return (
        encoded.replace("\\", "\\\\")
        .replace("(", "\\(")
        .replace(")", "\\)")
    )


def _approx_width(text: str, font_size: float, bold: bool = False) -> float:
    """Estimativa precisa de largura para fontes Times (maiúsculas vs minúsculas)."""
    total = 0.0
    scale = 1.05 if bold else 1.0
    for ch in text:
        if ch in "ilIjtf.,;:|!()[] ":
            total += 0.28
        elif ch in "MW@#%&":
            total += 0.85
        elif ch.isupper():
            total += 0.66
        else:
            total += 0.45
    return total * font_size * scale


def _wrap_text(text: str, font_size: float, max_width: float, bold: bool = False) -> list[str]:
    avg_char = font_size * (0.49 if bold else 0.46)
    max_chars = max(24, int(max_width / avg_char))
    lines: list[str] = []
    for paragraph in text.splitlines() or [""]:
        wrapped = textwrap.wrap(paragraph, width=max_chars, break_long_words=False, break_on_hyphens=False)
        lines.extend(wrapped or [""])
    return lines


class _PdfCanvas:
    def __init__(self) -> None:
        self.pages: list[list[str]] = [[]]
        self.y: float = _PAGE_H - _MARGIN_TOP

    def _cur(self) -> list[str]:
        return self.pages[-1]

    def ensure_space(self, needed: float) -> None:
        if self.y - needed < _MARGIN_BOTTOM:
            self.pages.append([])
            self.y = _PAGE_H - _MARGIN_TOP

    def draw_text(self, x: float, y: float, text: str, font: str = "F1", size: float = 10.0, rgb: tuple[float, float, float] = (0.13, 0.15, 0.16)) -> None:
        r, g, b = rgb
        self._cur().append(
            f"BT /{font} {size:.1f} Tf {r:.3f} {g:.3f} {b:.3f} rg 1 0 0 1 {x:.2f} {y:.2f} Tm ({_pdf_escape(text)}) Tj ET"
        )

    def draw_line(self, x1: float, y1: float, x2: float, y2: float, rgb: tuple[float, float, float] = (0.055, 0.255, 0.580), width: float = 0.7) -> None:
        r, g, b = rgb
        self._cur().append(
            f"{r:.3f} {g:.3f} {b:.3f} RG {width:.2f} w {x1:.2f} {y1:.2f} m {x2:.2f} {y2:.2f} l S"
        )

    def add_centered(self, text: str, font: str = "F1", size: float = 10.0, leading: float = 13.5, rgb: tuple[float, float, float] = (0.13, 0.15, 0.16)) -> None:
        for line in _wrap_text(text, size, _CONTENT_W, bold=(font == "F2")):
            self.ensure_space(leading)
            w = _approx_width(line, size, bold=(font == "F2"))
            x = max(_MARGIN_X, (_PAGE_W - w) / 2)
            self.draw_text(x, self.y, line, font=font, size=size, rgb=rgb)
            self.y -= leading

    def add_section(self, title: str) -> None:
        self.y -= 8
        self.ensure_space(24)
        primary = (0.055, 0.255, 0.580)
        self.draw_text(_MARGIN_X, self.y, title, font="F2", size=12.0, rgb=primary)
        self.y -= 4.5
        self.draw_line(_MARGIN_X, self.y, _PAGE_W - _MARGIN_X, self.y, rgb=primary, width=0.7)
        self.y -= 13

    def add_paragraph(self, text: str, font: str = "F1", size: float = 10.0, leading: float = 13.0, indent: float = 0.0) -> None:
        for line in _wrap_text(text, size, _CONTENT_W - indent, bold=(font == "F2")):
            self.ensure_space(leading)
            self.draw_text(_MARGIN_X + indent, self.y, line, font=font, size=size)
            self.y -= leading

    def add_labeled_line(self, label: str, value: str, size: float = 9.8, leading: float = 13.0, indent: float = 6.0) -> None:
        """Renderiza 'Categoria:' em negrito seguido dos itens em fonte regular, com quebra limpa."""
        prefix = f"{label}: " if label else ""
        full = f"{prefix}{value}"
        lines = _wrap_text(full, size, _CONTENT_W - indent)
        for idx, line in enumerate(lines):
            self.ensure_space(leading)
            x = _MARGIN_X + indent
            if idx == 0 and prefix and line.startswith(prefix):
                self.draw_text(x, self.y, prefix, font="F2", size=size)
                rest = line[len(prefix):]
                offset = _approx_width(prefix, size, bold=True)
                self.draw_text(x + offset, self.y, rest, font="F1", size=size)
            else:
                self.draw_text(x, self.y, line, font="F1", size=size)
            self.y -= leading

    def add_split_row(self, left: str, right: str, font_left: str = "F2", font_right: str = "F1", size: float = 10.0, leading: float = 12.8, indent: float = 6.0) -> None:
        self.ensure_space(leading)
        self.draw_text(_MARGIN_X + indent, self.y, left, font=font_left, size=size)
        if right:
            rw = _approx_width(right, size, bold=(font_right == "F2"))
            rx = max(_MARGIN_X + indent + _approx_width(left, size, bold=(font_left == "F2")) + 12, _PAGE_W - _MARGIN_X - rw)
            self.draw_text(rx, self.y, right, font=font_right, size=size)
        self.y -= leading

    def add_bullet(self, text: str, size: float = 9.8, leading: float = 12.6, indent: float = 12.0) -> None:
        lines = _wrap_text(text, size, _CONTENT_W - indent - 12)
        for idx, line in enumerate(lines):
            self.ensure_space(leading)
            if idx == 0:
                self.draw_text(_MARGIN_X + indent, self.y, "•", font="F1", size=size)
            self.draw_text(_MARGIN_X + indent + 10, self.y, line, font="F1", size=size)
            self.y -= leading

    def to_bytes(self) -> bytes:
        objects: list[bytes] = []

        def add_obj(body: bytes) -> int:
            objects.append(body)
            return len(objects)

        # Fontes serifadas nativas (estilo Harvard): Times-Roman, Times-Bold, Times-Italic
        f1 = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>")
        f2 = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>")
        f3 = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>")

        page_ids: list[int] = []
        pages_placeholder_idx = add_obj(b"")

        for page_cmds in self.pages:
            stream_data = "\n".join(page_cmds).encode("latin-1", errors="replace")
            content_id = add_obj(
                f"<< /Length {len(stream_data)} >>\nstream\n".encode("ascii")
                + stream_data
                + b"\nendstream"
            )
            page_id = add_obj(
                (
                    f"<< /Type /Page /Parent {pages_placeholder_idx} 0 R "
                    f"/MediaBox [0 0 {_PAGE_W} {_PAGE_H}] "
                    f"/Resources << /Font << /F1 {f1} 0 R /F2 {f2} 0 R /F3 {f3} 0 R >> >> "
                    f"/Contents {content_id} 0 R >>"
                ).encode("ascii")
            )
            page_ids.append(page_id)

        kids = " ".join(f"{pid} 0 R" for pid in page_ids)
        objects[pages_placeholder_idx - 1] = (
            f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("ascii")
        )
        catalog_id = add_obj(f"<< /Type /Catalog /Pages {pages_placeholder_idx} 0 R >>".encode("ascii"))

        out = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        offsets: list[int] = [0]
        for idx, obj in enumerate(objects, start=1):
            offsets.append(len(out))
            out.extend(f"{idx} 0 obj\n".encode("ascii"))
            out.extend(obj)
            out.extend(b"\nendobj\n")

        xref_pos = len(out)
        out.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
        out.extend(b"0000000000 65535 f \n")
        for off in offsets[1:]:
            out.extend(f"{off:010d} 00000 n \n".encode("ascii"))

        out.extend(
            (
                f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\n"
                f"startxref\n{xref_pos}\n%%EOF\n"
            ).encode("ascii")
        )
        return bytes(out)


def render_pdf_fallback(data: dict[str, Any], output_path: Path) -> Path:
    """Gera um PDF 1-coluna estilo Harvard e selecionável sem exigir LaTeX ou Docker."""
    canvas = _PdfCanvas()
    basics = data.get("basics") or {}
    primary = (0.055, 0.255, 0.580)

    name = (basics.get("name") or "").strip()
    if name:
        canvas.add_centered(name, font="F2", size=20.0, leading=22.0, rgb=(0.13, 0.15, 0.16))

    headline = (basics.get("headline") or "").strip()
    if headline:
        canvas.add_centered(headline, font="F2", size=10.5, leading=14.0, rgb=primary)

    contact_parts = [
        basics.get("email"),
        basics.get("phone"),
        basics.get("location"),
    ]
    links_parts = [
        basics.get("website"),
        basics.get("linkedin"),
        basics.get("github"),
    ]
    line1 = "  |  ".join(p.strip() for p in contact_parts if p and p.strip())
    line2 = "  |  ".join(p.strip() for p in links_parts if p and p.strip())
    if line1:
        canvas.add_centered(line1, font="F1", size=9.2, leading=12.5)
    if line2:
        canvas.add_centered(line2, font="F1", size=9.2, leading=12.5, rgb=primary)

    meta = data.get("meta") or {}
    language = meta.get("language") or "pt-BR"

    def _render_summary() -> None:
        summary = (data.get("summary") or "").strip()
        if summary:
            canvas.add_section(get_section_title("summary", language))
            canvas.add_paragraph(summary, size=10.0, leading=13.2)

    def _render_skills() -> None:
        skills = data.get("skills") or []
        if skills:
            canvas.add_section(get_section_title("skills", language))
            for group in skills:
                cat = (group.get("category") or "").strip()
                items = ", ".join(i.strip() for i in group.get("items", []) if i and i.strip())
                canvas.add_labeled_line(cat, items, size=9.8, leading=13.0)

    def _render_experience() -> None:
        experience = data.get("experience") or []
        if experience:
            canvas.add_section(get_section_title("experience", language))
            for exp in experience:
                company = (exp.get("company") or "").strip()
                location = (exp.get("location") or "").strip()
                role = (exp.get("role") or "").strip()
                tag = (exp.get("tag") or "").strip()
                role_label = f"{role} ({tag})" if tag else role
                period = format_period(exp.get("start_date"), exp.get("end_date"), language=language)

                canvas.add_split_row(role_label, period, font_left="F2", font_right="F1", size=10.0, leading=12.5)
                canvas.add_split_row(company, location, font_left="F3", font_right="F3", size=9.5, leading=12.5)
                for h in exp.get("highlights") or []:
                    if h and h.strip():
                        canvas.add_bullet(h.strip(), size=9.8, leading=12.8)
                canvas.y -= 4

    def _render_projects() -> None:
        projects = data.get("projects") or []
        if projects:
            canvas.add_section(get_section_title("projects", language))
            for proj in projects:
                pname = (proj.get("name") or "").strip()
                stack = (proj.get("stack") or "").strip()
                url = (proj.get("url") or "").strip()
                title = f"{pname} ({stack})" if stack else pname
                canvas.add_split_row(title, url, font_left="F2", font_right="F3", size=9.8, leading=12.5)
                for h in proj.get("highlights") or []:
                    if h and h.strip():
                        canvas.add_bullet(h.strip(), size=9.8, leading=12.8)

    def _render_education() -> None:
        education = data.get("education") or []
        if education:
            canvas.add_section(get_section_title("education", language))
            for edu in education:
                inst = (edu.get("institution") or "").strip()
                loc = (edu.get("location") or "").strip()
                deg = (edu.get("degree") or "").strip()
                period = format_period(edu.get("start_date"), edu.get("end_date"), language=language)
                canvas.add_split_row(deg, period, font_left="F2", font_right="F1", size=10.0, leading=12.5)
                canvas.add_split_row(inst, loc, font_left="F3", font_right="F3", size=9.5, leading=12.5)

    def _render_certifications() -> None:
        certs = data.get("certifications") or []
        if certs:
            canvas.add_section(get_section_title("certifications", language))
            for cert in certs:
                cname = (cert.get("name") or "").strip()
                issuer = (cert.get("issuer") or "").strip()
                year = (cert.get("year") or "").strip()
                meta_txt = " - ".join(p for p in (issuer, year) if p)
                canvas.add_bullet(f"{cname}" + (f" ({meta_txt})" if meta_txt else ""), size=9.8, leading=12.8)

    def _render_languages() -> None:
        langs = data.get("languages") or []
        if langs:
            canvas.add_section(get_section_title("languages", language))
            for lang in langs:
                lname = (lang.get("name") or "").strip()
                level = (lang.get("level") or "").strip()
                canvas.add_labeled_line(lname, level, size=9.8, leading=12.8)

    handlers = {
        "summary": _render_summary,
        "skills": _render_skills,
        "experience": _render_experience,
        "projects": _render_projects,
        "education": _render_education,
        "certifications": _render_certifications,
        "languages": _render_languages,
    }

    template = (data.get("meta") or {}).get("template") or "harvard-1page"
    for key in get_template_section_order(template):
        if key == "pagebreak":
            continue
        if key in handlers:
            handlers[key]()

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_bytes(canvas.to_bytes())
    return output_path
