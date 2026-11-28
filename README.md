# Currículo ATS Brasil — Modelos Harvard, Motor de Geração & Guias Práticos 📄🚀

[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
[![PRs Bem-vindos](https://img.shields.io/badge/PRs-bem--vindos-brightgreen.svg)](CONTRIBUTING.md)
[![Portal Oficial](https://img.shields.io/badge/Portal-Applin.com.br-orange.svg)](https://applin.com.br)

Ecossistema aberto e gratuito para **criar, importar, auditar e gerar currículos otimizados para sistemas ATS (Gupy, Kenoby/Abler, Workday, Taleo, Solides e Lever)** no Brasil.

Une **modelos prontos para quem não programa** com um **motor reproduzível em Python + LaTeX Padrão Harvard** (que gera `.tex`/`.pdf`, `.docx` e `.md` a partir de um único JSON estruturado, sem depender de IA ou CI externo).

---

## ✨ O que este projeto resolve

- **Para quem busca recolocação (sem código):** modelos em 1 coluna linear prontos para copiar ([templates/](templates/)), guias práticos baseados em feedback real de recrutadores ([guides/](guides/)) e arquivos `.docx`/`.md`/`.tex` gerados de forma limpa.
- **Para devs e profissionais de tecnologia:** motor tipográfico **LaTeX Padrão Harvard** (1 ou 2 páginas) com `\input{glyphtounicode}` e `\pdfgentounicode=1` (evita quebra de texto/ligaturas na leitura de PDF pelo ATS), auditoria determinística de palavras-chave e geração local em código.

---

## ⚙️ Fluxo do Motor (4 Etapas)

O núcleo em [`engine/`](engine/) segue exatamente o fluxo de criação de currículo a partir de um contrato único ([`schema/resume.schema.json`](schema/resume.schema.json)):

1. **Importar ou Criar (`import`):** converte um currículo existente (`.pdf`, `.docx`, `.md` ou `.txt`) em JSON estruturado **sem IA**, usando parser determinístico ([`engine/parser_ats.py`](engine/parser_ats.py)).
   ```bash
   python3 -m engine.cli import meu-curriculo.docx -o curriculo.json
   ```
2. **Escolher Modelo:** selecione `harvard-1page` (padrão ouro para estágio, júnior e pleno) ou `harvard-2pages` (master / perfis sênior ou acadêmicos).
3. **Auditar (`validate`):** verifica regras reais de triagem ATS e recrutadores ([`engine/validator_ats.py`](engine/validator_ats.py)):
   - Espelhamento de tecnologias da Experiência na seção de Habilidades Técnicas;
   - Ordem cronológica reversa e alerta de datas sobrepostas sem tag de contexto;
   - Detecção de clichês vazios (*"AI slop"*) e rótulos inflados no cabeçalho;
   - Orçamento de densidade para caber em 1 página.
   ```bash
   python3 -m engine.cli validate examples/curriculo.exemplo.json
   ```
4. **Gerar (`build`):** gera `.md`, `.docx`, `.tex` standalone (compatível com Overleaf) e compila `.pdf` localmente quando `tectonic` ou `pdflatex` estão disponíveis (com fallback automático em Python puro quando não há LaTeX instalado). Suporta `pt-BR` e `en-US` via `meta.language` e 4 templates (`harvard-1page`, `harvard-2pages`, `primeiro-emprego`, `transicao-carreira`).
   ```bash
   python3 -m engine.cli build examples/curriculo.exemplo.json -o dist -n curriculo-exemplo
   ```

> **Limitações do Parser Determinístico (`import`):** como o parser não utiliza IA, ele funciona melhor em currículos lineares de 1 coluna com seções padronizadas. PDFs escaneados (imagem sem texto selecionável) ou layouts em 2 colunas podem exigir preenchimento manual do JSON. Para importar `.pdf` localmente, instale `pip install -r requirements.txt` (`pypdf`).

---

## 📚 Guias Práticos (Baseados em Auditorias da Comunidade)

Consolidados a partir de debates reais com recrutadores, tech leads e candidatos:

- 📏 [1 ou 2 Páginas? O Que Recrutadores e Tech Leads Realmente Fazem](guides/01-uma-ou-duas-paginas.md)
- 🛠️ [LaTeX vs. Word (.docx) no ATS: Mitos e Cuidados Técnicos (`glyphtounicode`)](guides/02-latex-vs-word-no-ats.md)
- 🚫 [Erros Silenciosos que Travam no ATS (e no Olho Humano)](guides/03-erros-silenciosos-ats-e-ai-slop.md)
- 🎯 [Espelhamento de Palavras-Chave e Ordem das Seções](guides/04-cv-master-e-espelhamento-keywords.md)

### 🤖 Skills de Revisão
- [Skill: Revisão de Currículo ATS sem "AI Slop"](skills/revisao-ats-sem-ai-slop.md)
- [Skill: Adaptar CV Master para uma Vaga Específica (1 Página)](skills/adaptar-cv-master-para-vaga.md)

---

## 📋 Modelos Markdown Rápidos (Copiar e Colar)

Se preferir editar manualmente no Word ou Google Docs, use os modelos validados em [`templates/`](templates/):
- [Modelo para Profissional com Experiência (Método STAR)](templates/modelo-experiente-star.md)
- [Modelo para Primeiro Emprego / Estágio](templates/modelo-primeiro-emprego.md)
- [Modelo para Transição de Carreira](templates/modelo-transicao-carreira.md)

---

## ⚡ As 5 Regras de Ouro da Formatação ATS

1. **Coluna Única Linear:** todo o texto deve correr de cima para baixo em uma só coluna.
2. **Fontes Limpas:** use `lmodern` (no LaTeX) ou Arial, Calibri, Helvetica e Times New Roman (no Word/Docs).
3. **Seções Padronizadas:** `Resumo Profissional`, `Habilidades Técnicas`, `Experiência Profissional`, `Formação Acadêmica`.
4. **Palavras-chave Espelhadas:** cite as tecnologias nos bullets de entrega **e** liste-as no bloco de Habilidades no topo.
5. **PDF Selecionável (sem ícones colados ao texto):** evite imagens escaneadas, barras de progresso e ícones que sujam a extração.

---

## 📁 Estrutura do Repositório

```text
├── schema/
│   └── resume.schema.json          # Contrato JSON canônico do currículo
├── examples/
│   └── curriculo.exemplo.json      # Exemplo anonimizado pronto para testar
├── engine/
│   ├── cli.py                      # CLI: import, validate, build
│   ├── parser_ats.py               # Parser determinístico (PDF/DOCX/MD/TXT -> JSON)
│   ├── validator_ats.py            # Auditoria ATS e regras da comunidade
│   ├── render_latex.py             # Motor Harvard LaTeX + compilação local PDF
│   ├── render_docx.py              # Gerador DOCX em Python puro (stdlib)
│   └── render_md.py                # Gerador Markdown ATS-friendly
├── latex/
│   └── cv-commands.tex             # Pacotes, layout Harvard e glyphtounicode
├── web/                            # Interface web Next.js (100% standalone para Vercel)
│   └── src/
│       ├── app/                    # Páginas e Route Handlers (/api/import, /api/build)
│       ├── components/wizard/      # Fluxo guiado, prévia ao vivo, modais IHC e FAQ
│       └── lib/                    # Parser e geradores PDF/DOCX/MD em TypeScript
├── guides/                         # Guias baseados em discussões reais
├── skills/                         # Roteiros de revisão e adaptação de CV
├── templates/                      # Modelos Markdown para cópia rápida
└── tests/                          # Testes automatizados do motor
```

---

## 🌐 Interface Web (Next.js)

A pasta [`web/`](web/) entrega uma interface interativa em duas colunas no desktop (formulário sanfonado à esquerda e folha ao vivo à direita), com importação de PDF/Word, modal de revisão, estilos tradicionais/modernos e download direto sem cadastro:

```bash
cd web
npm install
npm run dev
```

Para publicar na **Vercel**, basta apontar o *Root Directory* do projeto para `web/` (zero configuração de Docker ou servidor separado).

---

## 🗺️ Roadmap

- [x] Motor Python local (`import`, `validate`, `build` em `.tex`/`.pdf`, `.docx` e `.md`)
- [x] Motor LaTeX Padrão Harvard anonimizado com `glyphtounicode`
- [x] Guias e skills baseados em auditorias reais da comunidade
- [x] Interface web interativa (Next.js standalone pronta para Vercel)
- [ ] Importação assistida de perfil no futuro (pós-MVP)

---

> 💡 **Material de Apoio Editorial:**  
> Projeto comunitário mantido com apoio do **[Applin](https://applin.com.br)**:
> - 📖 [O que é Currículo ATS e Como Passar na Triagem dos Algoritmos](https://applin.com.br/blog/curriculo-ats-o-que-e)
> - ⚠️ [Por que o Canva Reprova no ATS e Melhores Alternativas](https://applin.com.br/blog/alternativa-ao-canva-para-curriculo-ats)
> - 🎯 [Como Estruturar a Seção de Habilidades para Passar nos Filtros de RH](https://applin.com.br/blog/como-estruturar-a-secao-de-habilidades-no-curriculo-para-passar-no-ats)
> - 🔄 [Como Montar Currículo para Transição de Carreira](https://applin.com.br/blog/curriculo-para-transicao-carreira)

## 🤝 Como Contribuir & Licença

Leia [`CONTRIBUTING.md`](CONTRIBUTING.md) para enviar novos modelos ou melhorias no motor.  
Este projeto está sob a licença [MIT](LICENSE).
