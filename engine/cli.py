"""CLI unificada do motor Currículo ATS Brasil (Etapas 1 a 4)."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from .parser_ats import parse_resume_file
from .render_docx import render_docx
from .render_latex import compile_pdf, render_latex
from .render_md import render_markdown
from .render_pdf_fallback import render_pdf_fallback
from .validator_ats import audit_resume

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_COMMANDS_TEX = ROOT_DIR / "latex" / "cv-commands.tex"
DEFAULT_SCHEMA_PATH = ROOT_DIR / "schema" / "resume.schema.json"


def _load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def _validate_schema(data: dict[str, Any]) -> list[str]:
    try:
        import jsonschema
    except ImportError:
        return []
    schema = _load_json(DEFAULT_SCHEMA_PATH)
    validator = jsonschema.Draft7Validator(schema)
    return [err.message for err in validator.iter_errors(data)]


def cmd_import(args: argparse.Namespace) -> int:
    data = parse_resume_file(Path(args.input))
    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[OK] JSON estruturado gerado em: {out_path}")
    return 0


def cmd_validate(args: argparse.Namespace) -> int:
    data = _load_json(Path(args.input))
    schema_errors = _validate_schema(data)
    if schema_errors:
        print("[ERRO DE SCHEMA]")
        for err in schema_errors:
            print(f"  - {err}")
        return 1

    issues = audit_resume(data)
    if not issues:
        print("[OK] Nenhum alerta ATS encontrado.")
        return 0

    has_error = False
    for issue in issues:
        if issue.severity == "error":
            has_error = True
        print(f"[{issue.severity.upper()}] ({issue.code}) {issue.message}")
    return 1 if has_error else 0


def cmd_build(args: argparse.Namespace) -> int:
    data = _load_json(Path(args.input))
    schema_errors = _validate_schema(data)
    if schema_errors:
        print("[ERRO DE SCHEMA]")
        for err in schema_errors:
            print(f"  - {err}")
        return 1

    out_dir = Path(args.outdir)
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = args.name or Path(args.input).stem
    formats = {f.strip().lower() for f in args.formats.split(",") if f.strip()}
    template = args.template or (data.get("meta") or {}).get("template") or "harvard-1page"

    if "md" in formats:
        md_path = out_dir / f"{stem}.md"
        md_path.write_text(render_markdown(data), encoding="utf-8")
        print(f"[OK] Markdown gerado: {md_path}")

    if "docx" in formats:
        docx_path = out_dir / f"{stem}.docx"
        render_docx(data, docx_path)
        print(f"[OK] DOCX gerado: {docx_path}")

    if "tex" in formats or "pdf" in formats:
        tex_path = out_dir / f"{stem}.tex"
        tex_content = render_latex(data, DEFAULT_COMMANDS_TEX, template=template)
        tex_path.write_text(tex_content, encoding="utf-8")
        print(f"[OK] LaTeX standalone gerado: {tex_path}")

        if "pdf" in formats:
            res = compile_pdf(tex_path, out_dir)
            if res.success:
                print(f"[OK] PDF compilado ({res.compiler}): {res.pdf_path}")
            else:
                pdf_path = out_dir / f"{stem}.pdf"
                render_pdf_fallback(data, pdf_path)
                print(f"[OK] PDF gerado (motor Python nativo, sem LaTeX local): {pdf_path}")

    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="curriculo-ats",
        description="Motor open-source para importar, auditar e gerar currículos ATS (LaTeX/PDF, DOCX, MD).",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_import = sub.add_parser("import", help="Etapa 1: Importar PDF/DOCX/MD/TXT para JSON estruturado (sem IA).")
    p_import.add_argument("input", help="Caminho do currículo de entrada.")
    p_import.add_argument("-o", "--output", default="dist/curriculo.imported.json", help="Caminho do JSON de saída.")
    p_import.set_defaults(func=cmd_import)

    p_val = sub.add_parser("validate", help="Etapa 3: Auditar JSON contra regras ATS e padrões do Reddit.")
    p_val.add_argument("input", help="Caminho do arquivo JSON.")
    p_val.set_defaults(func=cmd_validate)

    p_build = sub.add_parser("build", help="Etapa 4: Gerar .tex, .pdf, .docx e .md a partir do JSON.")
    p_build.add_argument("input", help="Caminho do arquivo JSON.")
    p_build.add_argument("-o", "--outdir", default="dist", help="Diretório de saída.")
    p_build.add_argument("-n", "--name", default="", help="Nome base dos arquivos gerados.")
    p_build.add_argument(
        "-t",
        "--template",
        choices=["harvard-1page", "harvard-2pages", "primeiro-emprego", "transicao-carreira"],
        default=None,
    )
    p_build.add_argument("-f", "--formats", default="md,docx,tex,pdf", help="Formatos separados por vírgula.")
    p_build.set_defaults(func=cmd_build)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        return args.func(args)
    except (FileNotFoundError, ValueError, RuntimeError, json.JSONDecodeError) as exc:
        print(f"[ERRO] {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
