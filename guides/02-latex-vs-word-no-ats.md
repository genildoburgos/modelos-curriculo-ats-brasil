# LaTeX vs. Word (.docx) no ATS: Mitos e Cuidados Técnicos

## Por que o LaTeX Padrão Harvard funciona tão bem
- Produz um **PDF vetorial milimetricamente calculado**, sem quebras acidentais de margem ou tabelas flutuantes.
- Mantém **ordem de leitura linear (1 coluna)** quando construído com macros simples como `\resumeSubheading`.
- Separa conteúdo (dados) de apresentação (layout), evitando horas perdidas ajustando espaçamento no Word.

## A Armadilha Silenciosa do LaTeX (e como nosso motor resolve)
Sem configuração explícita, alguns compiladores LaTeX quebram ligaturas (`fi`, `fl`) ou acentos na camada de texto do PDF — fazendo o robô do ATS ler palavras cortadas.

Por isso, o `latex/cv-commands.tex` deste projeto inclui obrigatoriamente:
```latex
\input{glyphtounicode}
\pdfgentounicode=1
```
E também **remove ícones gráficos** colados ao e-mail/telefone (que frequentemente sujam a extração de texto).

## Quando enviar `.docx`?
Apenas quando o portal da vaga exigir explicitamente `.docx` (ou como alternativa rápida para quem prefere editar no Word/Google Docs). O motor deste projeto gera **`.tex`/`.pdf`, `.docx` e `.md`** a partir do mesmo JSON.

---

**Leitura complementar:** [Por que evitar templates do Canva e melhores alternativas para ATS (Applin)](https://applin.com.br/blog/alternativa-ao-canva-para-curriculo-ats)
