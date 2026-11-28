# Currículo ATS Brasil — Criador Web Gratuito, Modelos Harvard & Motor CLI 📄🚀

[![GitHub stars](https://img.shields.io/github/stars/genildoburgos/modelos-curriculo-ats-brasil?style=social)](https://github.com/genildoburgos/modelos-curriculo-ats-brasil/stargazers)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
[![PRs Bem-vindos](https://img.shields.io/badge/PRs-bem--vindos-brightgreen.svg)](CONTRIBUTING.md)
[![Portal Oficial](https://img.shields.io/badge/Portal-Applin.com.br-orange.svg)](https://applin.com.br)
[![Feito com ❤️ no Brasil](https://img.shields.io/badge/Feito%20com%20%E2%9D%A4%EF%B8%8F%20no-Brasil-green)](https://github.com/genildoburgos/modelos-curriculo-ats-brasil)

**Pare de ser reprovado por robôs de triagem por causa de layout bonito que o ATS não consegue ler.**

O **Currículo ATS Brasil** é um ecossistema gratuito e de código aberto para **importar, editar com prévia ao vivo e baixar currículos 100% compatíveis com ATS** (Gupy, Workday, Kenoby/Abler, Lever, Solides e Taleo) — **sem cadastro, sem paywall, sem marca d'água e sem enviar seus dados para terceiros**.

<p align="center">
  <img src="docs/images/editor-duas-colunas.png" alt="Criador de Currículo ATS em duas colunas com formulário guiado à esquerda e prévia da folha ao vivo à direita" width="100%" />
</p>

---

## 🚀 Por que usar esta ferramenta?

- **Zero atrito e 100% gratuito:** abra, preencha (ou importe seu currículo atual) e baixe em **PDF**, **Word (`.docx`)** ou **Texto (`.md`)** sem criar conta nem cair em assinatura surpresa na hora do download.
- **Projetado para passar na triagem ATS:** estrutura em **1 coluna linear**, hierarquia limpa e texto totalmente selecionável — evitando os erros clássicos de templates do Canva ou modelos com barras de progresso e ícones.
- **Prévia da folha em tempo real:** acompanhe cada alteração instantaneamente ao lado do formulário, com estimativa de páginas e indicação visual de quebras aproximadas.
- **Para todos os perfis:**
  - **Candidatos e profissionais (sem código):** interface web guiada em português com importação inteligente de PDF/Word e personalização em 1 clique.
  - **Devs e perfis técnicos/acadêmicos:** motor reproduzível em **Python + LaTeX Padrão Harvard** (com `\input{glyphtounicode}` e `\pdfgentounicode=1`), auditoria determinística de palavras-chave e geração local a partir de JSON estruturado.

---

## 👀 Conheça a Ferramenta por Dentro

### 1. Importe seu currículo atual ou comece do zero
Envie um `.pdf`, `.docx`, `.txt` ou `.md` que você já tem — ou siga o preenchimento guiado passo a passo com dicas baseadas em feedback real de recrutadores.

<p align="center">
  <img src="docs/images/inicio-importar-ou-criar.png" alt="Passo 1: escolha entre importar um currículo existente em PDF/Word ou criar do zero" width="520" />
</p>

### 2. Confira tudo o que foi lido antes de aplicar
Nada de sobrescrever seus dados no escuro: um modal de conferência exibe nome, e-mail, experiências detectadas, formação e amostra de habilidades extraídas do arquivo.

<p align="center">
  <img src="docs/images/modal-conferencia-importacao.png" alt="Modal de conferência mostrando dados extraídos do arquivo antes de preencher o editor" width="480" />
</p>

### 3. Ajuste estilo, espaçamento, idioma e ordem em 1 clique
Alterne instantaneamente entre **Tradicional (Serifada)** e **Moderno (Limpa)**, ajuste tamanho da fonte (`P`, `M`, `G`), espaçamento, idioma (**PT** / **EN**) e prioridade das seções (**Clássico**, **Completo**, **Estudos 1º** ou **Projetos 1º**).

<p align="center">
  <img src="docs/images/personalizacao-estilo.png" alt="Painel de formato, estilo, espaçamento, tamanho de letra, idioma PT/EN e ordem das seções" width="760" />
</p>

---

## 🎉 Histórias de Sucesso

> **"Depois de 3 meses enviando currículos sem resposta, refiz usando esta ferramenta. Em 2 semanas consegui 4 entrevistas!"**  
> — Usuário anônimo, Desenvolvedor Full Stack

> **"O modal de conferência me salvou — descobri que meu PDF estava sendo lido todo errado pelo ATS da Gupy."**  
> — Usuário anônimo, Analista de Dados

**Conseguiu uma entrevista ou emprego usando esta ferramenta?** [Compartilhe sua história aqui](https://github.com/genildoburgos/modelos-curriculo-ats-brasil/issues/new?template=success_story.md) 🚀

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
├── docs/
│   └── images/                     # Capturas de tela da interface web no README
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

---

## ⭐ Apoie o Projeto

Se esta ferramenta te ajudou (ou você acha que pode ajudar alguém), **deixe uma estrela no GitHub** — isso ajuda mais pessoas a descobrirem o projeto!

[![GitHub stars](https://img.shields.io/github/stars/genildoburgos/modelos-curriculo-ats-brasil?style=social)](https://github.com/genildoburgos/modelos-curriculo-ats-brasil/stargazers)

**Conhece alguém procurando emprego?** Compartilhe este projeto com eles. Pode fazer toda a diferença! 💪

---

**Feito com ❤️ no Brasil** 🇧🇷
