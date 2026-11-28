"""Utilitários compartilhados de formatação, i18n e ordenação de templates."""

from __future__ import annotations

import re

_MONTHS_PT = {
    "01": "Janeiro", "02": "Fevereiro", "03": "Março", "04": "Abril",
    "05": "Maio", "06": "Junho", "07": "Julho", "08": "Agosto",
    "09": "Setembro", "10": "Outubro", "11": "Novembro", "12": "Dezembro",
}

_MONTHS_EN = {
    "01": "January", "02": "February", "03": "March", "04": "April",
    "05": "May", "06": "June", "07": "July", "08": "August",
    "09": "September", "10": "October", "11": "November", "12": "December",
}

_MONTH_NAME_TO_NUM = {
    "janeiro": "01", "jan": "01", "january": "01",
    "fevereiro": "02", "fev": "02", "february": "02", "feb": "02",
    "março": "03", "marco": "03", "mar": "03", "march": "03",
    "abril": "04", "abr": "04", "april": "04", "apr": "04",
    "maio": "05", "mai": "05", "may": "05",
    "junho": "06", "jun": "06", "june": "06",
    "julho": "07", "jul": "07", "july": "07",
    "agosto": "08", "ago": "08", "august": "08", "aug": "08",
    "setembro": "09", "set": "09", "september": "09", "sep": "09",
    "outubro": "10", "out": "10", "october": "10", "oct": "10",
    "novembro": "11", "nov": "11", "november": "11",
    "dezembro": "12", "dez": "12", "december": "12", "dec": "12",
}

SECTION_TITLES: dict[str, dict[str, str]] = {
    "pt-BR": {
        "summary": "Resumo Profissional",
        "skills": "Habilidades Técnicas",
        "experience": "Experiência Profissional",
        "projects": "Projetos em Destaque",
        "education": "Formação Acadêmica",
        "certifications": "Certificações",
        "languages": "Idiomas",
    },
    "en-US": {
        "summary": "Professional Summary",
        "skills": "Technical Skills",
        "experience": "Professional Experience",
        "projects": "Projects",
        "education": "Education",
        "certifications": "Certifications",
        "languages": "Languages",
    },
}


def get_section_title(section_key: str, language: str = "pt-BR") -> str:
    lang_map = SECTION_TITLES.get(language, SECTION_TITLES["pt-BR"])
    return lang_map.get(section_key, section_key.title())


def normalize_date_token(token: str) -> str:
    """Converte datas ('Março de 2024', 'Jan/2024', '03/2024') para 'YYYY-MM' ou 'Atual'."""
    raw = token.strip()
    if raw.lower() in {"atual", "atualidade", "presente", "present", "current"}:
        return "Atual"
    if m := re.match(r"^(\d{4})[-/](\d{2})$", raw):
        return f"{m.group(1)}-{m.group(2)}"
    if m := re.match(r"^(\d{2})/(\d{4})$", raw):
        return f"{m.group(2)}-{m.group(1)}"
    if m := re.match(r"^([a-zA-ZçÇ]+)\s*(?:de|/|\s)\s*(\d{4})$", raw):
        num = _MONTH_NAME_TO_NUM.get(m.group(1).lower())
        if num:
            return f"{m.group(2)}-{num}"
    if re.match(r"^\d{4}$", raw):
        return raw
    return raw


def format_date(value: str | None, language: str = "pt-BR") -> str:
    """Formata YYYY-MM para exibição humanizada em pt-BR ou en-US."""
    if not value:
        return ""
    raw = value.strip()
    if raw.lower() in {"atual", "atualidade", "presente", "present", "current"}:
        return "Present" if language == "en-US" else "Atualidade"
    m = re.match(r"^(\d{4})-(\d{2})(.*)$", raw)
    if m:
        year, month, suffix = m.group(1), m.group(2), m.group(3)
        months = _MONTHS_EN if language == "en-US" else _MONTHS_PT
        month_name = months.get(month)
        if month_name:
            return f"{month_name} {year}{suffix}" if language == "en-US" else f"{month_name} de {year}{suffix}"
    return raw


def format_period(start: str | None, end: str | None, language: str = "pt-BR", sep: str = " – ") -> str:
    s = format_date(start, language=language)
    e = format_date(end, language=language)
    if s and e:
        return f"{s}{sep}{e}"
    return s or e


def format_date_pt(value: str | None) -> str:
    return format_date(value, language="pt-BR")


def format_period_pt(start: str | None, end: str | None, sep: str = " – ") -> str:
    return format_period(start, end, language="pt-BR", sep=sep)


TEMPLATE_SECTION_ORDER: dict[str, tuple[str, ...]] = {
    "harvard-1page": ("summary", "skills", "experience", "education"),
    "harvard-2pages": ("summary", "skills", "experience", "pagebreak", "projects", "education", "certifications", "languages"),
    "primeiro-emprego": ("summary", "education", "projects", "experience", "skills", "certifications", "languages"),
    "transicao-carreira": ("summary", "projects", "experience", "education", "skills", "certifications", "languages"),
}


def get_template_section_order(template: str | None) -> tuple[str, ...]:
    """Retorna a ordem canônica de seções para o template escolhido."""
    return TEMPLATE_SECTION_ORDER.get(template or "harvard-1page", TEMPLATE_SECTION_ORDER["harvard-1page"])
