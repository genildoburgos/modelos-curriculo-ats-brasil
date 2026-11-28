"""Auditor determinístico de compatibilidade ATS baseado nos padrões e discussões do Reddit."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any

_AI_SLOP_PHRASES = (
    "apaixonado por desafios",
    "apaixonada por desafios",
    "alta performance",
    "sinergia",
    "fora da caixa",
    "proativo e dinâmico",
    "proativa e dinâmica",
    "profissional versátil",
    "buscando constantemente",
    "sólida experiência em diversas áreas",
)

_INFLATED_HEADLINE_TERMS = ("especialista", "ninja", "guru", "rockstar", "sênior", "senior")

# Tecnologias comuns para checar espelhamento entre Experiência e Habilidades
_COMMON_TECH_TOKENS = (
    "Python", "FastAPI", "Django", "Flask", "JavaScript", "TypeScript", "Node.js",
    "NestJS", "Next.js", "React", "Java", "Spring", "PostgreSQL", "MySQL", "Redis",
    "MongoDB", "Docker", "Kubernetes", "AWS", "GCP", "Azure", "Linux", "Git",
    "GitHub Actions", "Pytest", "Jest", "SQL", "GraphQL", "REST", "CI/CD",
)


@dataclass
class AuditIssue:
    severity: str  # "error" | "warning" | "info"
    code: str
    message: str


def _parse_ym(date_str: str | None) -> int | None:
    if not date_str:
        return None
    if date_str.strip().lower() in {"atual", "presente", "current"}:
        return 999912
    m = re.match(r"^(\d{4})(?:-(\d{2}))?$", date_str.strip())
    if not m:
        return None
    year = int(m.group(1))
    month = int(m.group(2) or "01")
    return year * 100 + month


def audit_resume(data: dict[str, Any]) -> list[AuditIssue]:
    """Executa auditoria determinística no JSON canônico de currículo."""
    issues: list[AuditIssue] = []

    basics = data.get("basics") or {}
    meta = data.get("meta") or {}
    template = meta.get("template") or "harvard-1page"
    experience = data.get("experience") or []
    skills = data.get("skills") or []
    summary = (data.get("summary") or "").strip()

    # 1. Rótulos inflados no cabeçalho (erro real relatado no Reddit)
    headline = (basics.get("headline") or "").lower()
    if len(experience) <= 2:
        for term in _INFLATED_HEADLINE_TERMS:
            if re.search(rf"\b{re.escape(term)}\b", headline):
                issues.append(
                    AuditIssue(
                        "warning",
                        "INFLATED_HEADLINE",
                        f"Cabeçalho contém '{term}' com apenas {len(experience)} experiências. "
                        "No mercado BR isso pode gerar atrito com RH ou parecer desalinhado.",
                    )
                )

    # 2. Detecção de "AI slop" (clichês vazios sem métrica)
    text_blobs = [summary] + [
        h for exp in experience for h in (exp.get("highlights") or [])
    ]
    full_lower = "\n".join(text_blobs).lower()
    for phrase in _AI_SLOP_PHRASES:
        if phrase in full_lower:
            issues.append(
                AuditIssue(
                    "warning",
                    "AI_SLOP_DETECTED",
                    f"Expressão genérica detectada: '{phrase}'. Substitua por entrega concreta e métrica (método STAR).",
                )
            )

    # 3. Ordem cronológica reversa e datas sobrepostas sem tag
    parsed_periods: list[tuple[int, int, dict[str, Any]]] = []
    for exp in experience:
        s = _parse_ym(exp.get("start_date"))
        e = _parse_ym(exp.get("end_date") or "Atual")
        if s is not None and e is not None:
            parsed_periods.append((s, e, exp))

    for i in range(len(parsed_periods) - 1):
        s_curr, e_curr, exp_curr = parsed_periods[i]
        s_next, e_next, exp_next = parsed_periods[i + 1]
        if e_curr < e_next:
            issues.append(
                AuditIssue(
                    "error",
                    "CHRONOLOGICAL_ORDER",
                    f"Experiências fora de ordem cronológica reversa: '{exp_curr.get('company')}' "
                    f"deveria vir depois de '{exp_next.get('company')}'.",
                )
            )
        # Sobreposição significativa (> 1 mês) sem tag explicativa
        if s_curr < e_next and not exp_curr.get("tag") and not exp_next.get("tag"):
            issues.append(
                AuditIssue(
                    "warning",
                    "OVERLAPPING_DATES",
                    f"Datas sobrepostas entre '{exp_curr.get('company')}' e '{exp_next.get('company')}' sem campo 'tag' "
                    "(ex: 'Pesquisa & Extensão' ou 'Freelance').",
                )
            )

    # 4. Espelhamento de keywords (Experiência -> Habilidades Técnicas)
    skill_tokens_raw = [item.strip() for g in skills for item in g.get("items", [])]
    skills_text = " | ".join(skill_tokens_raw)
    exp_text = " ".join(h for exp in experience for h in (exp.get("highlights") or []))

    for tech in _COMMON_TECH_TOKENS:
        if re.search(rf"(?<!\w){re.escape(tech)}(?!\w)", exp_text, re.IGNORECASE):
            if not re.search(rf"(?<!\w){re.escape(tech)}(?!\w)", skills_text, re.IGNORECASE):
                issues.append(
                    AuditIssue(
                        "warning",
                        "UNMIRRORED_SKILL",
                        f"'{tech}' aparece na Experiência, mas não está listado em Habilidades Técnicas. "
                        "Espelhe no topo para não perder pontos em parsers de ATS.",
                    )
                )

    # 5. Orçamento de 1 página para harvard-1page
    if template == "harvard-1page":
        total_bullets = sum(len(exp.get("highlights") or []) for exp in experience)
        total_words = len(summary.split()) + len(exp_text.split())
        if total_bullets > 10 or total_words > 380:
            issues.append(
                AuditIssue(
                    "warning",
                    "ONE_PAGE_BUDGET",
                    f"Densidade alta para 1 página ({total_bullets} bullets, ~{total_words} palavras). "
                    "Considere enxugar para manter respiro visual ou usar 'harvard-2pages' apenas se tiver 6+ anos de carreira.",
                )
            )

    return issues
