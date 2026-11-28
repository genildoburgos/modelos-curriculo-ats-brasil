"""Testes automatizados do motor Currículo ATS Brasil."""

from __future__ import annotations

import json
import tempfile
import unittest
import zipfile
from pathlib import Path

from engine.cli import main as cli_main
from engine.parser_ats import parse_resume_file, parse_resume_text
from engine.render_docx import render_docx
from engine.render_latex import render_latex
from engine.render_md import render_markdown
from engine.validator_ats import audit_resume

ROOT = Path(__file__).resolve().parent.parent
EXAMPLE_JSON = ROOT / "examples" / "curriculo.exemplo.json"
COMMANDS_TEX = ROOT / "latex" / "cv-commands.tex"


class EngineTests(unittest.TestCase):
    def setUp(self) -> None:
        self.example_data = json.loads(EXAMPLE_JSON.read_text(encoding="utf-8"))

    def test_example_passes_audit_cleanly(self) -> None:
        issues = audit_resume(self.example_data)
        self.assertEqual(issues, [], f"Exemplo deveria passar sem alertas, mas teve: {issues}")

    def test_validator_catches_ai_slop_unmirrored_skill_and_overlap(self) -> None:
        broken = json.loads(json.dumps(self.example_data))
        broken["summary"] = "Profissional apaixonado por desafios e alta performance."
        broken["basics"]["headline"] = "Especialista em Python"
        broken["experience"][0]["highlights"].append("Implementou filas com Redis e Kubernetes.")
        broken["experience"][0]["start_date"] = "2024-11"  # força sobreposição com 2024-02..2025-02
        broken["experience"][1]["tag"] = ""  # remove tag de sobreposição
        # remove Redis das skills para testar espelhamento
        broken["skills"][1]["items"] = ["PostgreSQL", "Docker", "Linux", "GitHub Actions"]

        codes = {issue.code for issue in audit_resume(broken)}
        self.assertIn("AI_SLOP_DETECTED", codes)
        self.assertIn("INFLATED_HEADLINE", codes)
        self.assertIn("UNMIRRORED_SKILL", codes)
        self.assertIn("OVERLAPPING_DATES", codes)

    def test_render_latex_contains_glyphtounicode_and_escapes(self) -> None:
        tex_1p = render_latex(self.example_data, COMMANDS_TEX, template="harvard-1page")
        self.assertIn(r"\input{glyphtounicode}", tex_1p)
        self.assertIn(r"\pdfgentounicode=1", tex_1p)
        self.assertIn("Mariana Silva Costa", tex_1p)
        self.assertNotIn(r"\newpage", tex_1p)

        tex_2p = render_latex(self.example_data, COMMANDS_TEX, template="harvard-2pages")
        self.assertIn(r"\newpage", tex_2p)
        self.assertIn("Validador Aberto de Currículo ATS", tex_2p)

    def test_render_docx_and_roundtrip_import(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            docx_path = tmp_dir / "cv.docx"
            md_path = tmp_dir / "cv.md"

            render_docx(self.example_data, docx_path)
            self.assertTrue(docx_path.exists())
            with zipfile.ZipFile(docx_path, "r") as zf:
                self.assertIn("word/document.xml", zf.namelist())

            md_path.write_text(render_markdown(self.example_data), encoding="utf-8")

            parsed_docx = parse_resume_file(docx_path)
            self.assertEqual(parsed_docx["basics"]["name"], "Mariana Silva Costa")
            self.assertEqual(parsed_docx["basics"]["email"], "mariana.costa@exemplo.com.br")
            self.assertGreaterEqual(len(parsed_docx["experience"]), 2)

            parsed_md = parse_resume_file(md_path)
            self.assertEqual(parsed_md["basics"]["name"], "Mariana Silva Costa")
            self.assertGreaterEqual(len(parsed_md["skills"]), 2)

    def test_cli_end_to_end(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "dist"
            rc_val = cli_main(["validate", str(EXAMPLE_JSON)])
            self.assertEqual(rc_val, 0)

            rc_build = cli_main(
                ["build", str(EXAMPLE_JSON), "-o", str(out_dir), "-n", "mariana", "-f", "md,docx,tex,pdf"]
            )
            self.assertEqual(rc_build, 0)
            self.assertTrue((out_dir / "mariana.md").exists())
            self.assertTrue((out_dir / "mariana.docx").exists())
            self.assertTrue((out_dir / "mariana.tex").exists())
            self.assertTrue((out_dir / "mariana.pdf").exists())
            self.assertTrue((out_dir / "mariana.pdf").read_bytes().startswith(b"%PDF-1.4"))

            imported_json = Path(tmp) / "imported.json"
            rc_imp = cli_main(["import", str(out_dir / "mariana.docx"), "-o", str(imported_json)])
            self.assertEqual(rc_imp, 0)
            self.assertTrue(imported_json.exists())

    def test_parser_handles_portuguese_dates_and_projects(self) -> None:
        raw_text = """
João Pedro Almeida
Desenvolvedor Backend | Python & Dados
Recife, PE | (81) 98888-1111 | joao@exemplo.com

RESUMO PROFISSIONAL
Desenvolvedor backend focado em APIs REST e dados.

EXPERIÊNCIA PROFISSIONAL
Empresa Alpha | Recife, PE
Desenvolvedor Júnior | Março de 2025 – Atualidade
- Construiu API em FastAPI reduzindo latência em 30%.

Empresa Beta | Remoto
Estagiário | Jan/2024 – Dez/2024
- Automatizou rotinas em Python.

PROJETOS EM DESTAQUE
Pipeline Aberto (Python, SQL) | 2025
Link: github.com/joao/pipeline
- Ingestão automatizada de dados públicos.

FORMAÇÃO ACADÊMICA
Bacharelado em Sistemas de Informação
UFRPE | 2021 – 2025
"""
        parsed = parse_resume_text(raw_text)
        self.assertEqual(parsed["experience"][0]["start_date"], "2025-03")
        self.assertEqual(parsed["experience"][0]["end_date"], "Atual")
        self.assertEqual(parsed["experience"][1]["start_date"], "2024-01")
        self.assertEqual(parsed["experience"][1]["end_date"], "2024-12")
        self.assertEqual(len(parsed["projects"]), 1)
        self.assertEqual(parsed["projects"][0]["name"], "Pipeline Aberto")

    def test_templates_render_distinct_section_orders(self) -> None:
        tex_first_job = render_latex(self.example_data, COMMANDS_TEX, template="primeiro-emprego")
        self.assertLess(
            tex_first_job.index(r"\section{Formação Acadêmica}"),
            tex_first_job.index(r"\section{Experiência Profissional}"),
        )

        tex_transition = render_latex(self.example_data, COMMANDS_TEX, template="transicao-carreira")
        self.assertLess(
            tex_transition.index(r"\section{Projetos em Destaque}"),
            tex_transition.index(r"\section{Experiência Profissional}"),
        )

    def test_english_localization_and_all_examples_valid(self) -> None:
        en_data = json.loads(json.dumps(self.example_data))
        en_data["meta"]["language"] = "en-US"
        md_en = render_markdown(en_data)
        self.assertIn("## PROFESSIONAL SUMMARY", md_en)
        self.assertIn("March 2025 – Present", md_en)

        tex_en = render_latex(en_data, COMMANDS_TEX)
        self.assertIn("[english]{babel}", tex_en)
        self.assertIn(r"\section{Professional Experience}", tex_en)

        for json_file in sorted((ROOT / "examples").glob("*.json")):
            self.assertEqual(cli_main(["validate", str(json_file)]), 0, f"Falha ao validar {json_file.name}")

    def test_corrupted_docx_returns_clean_error(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bad_docx = Path(tmp) / "quebrado.docx"
            bad_docx.write_bytes(b"nao-e-um-zip-valido")
            rc = cli_main(["import", str(bad_docx), "-o", str(Path(tmp) / "out.json")])
            self.assertEqual(rc, 1)


if __name__ == "__main__":
    unittest.main()
