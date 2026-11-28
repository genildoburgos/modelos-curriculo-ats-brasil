# Skill: Adaptar CV Master para uma Vaga Específica (1 Página)

## Fluxo em 4 Etapas
1. **Importar ou partir do CV Master:**
   - Caso tenha um currículo antigo em `.pdf`, `.docx` ou `.md`:
     ```bash
     python3 -m engine.cli import meu-curriculo.docx -o curriculo.json
     ```
2. **Definir o alvo em `meta`:**
   - Preencha `meta.target_role` e `meta.target_keywords` com os termos exatos da descrição da vaga.
   - Mantenha `meta.template = "harvard-1page"` para vagas de estágio, júnior ou pleno.
3. **Podar e espelhar:**
   - Mantenha apenas experiências e projetos que comprovem as `target_keywords`.
   - Rode `python3 -m engine.cli validate curriculo.json` para checar ordem cronológica, densidade de 1 página e espelhamento de skills.
4. **Gerar os artefatos finais (`.tex`, `.pdf`, `.docx`, `.md`):**
   ```bash
   python3 -m engine.cli build curriculo.json -o dist -n curriculo-vaga
   ```

> **Referência complementar:** [Como preencher o perfil na Gupy para passar na triagem](https://applin.com.br/blog/como-preencher-perfil-na-gupy-para-passar-nos-testes) · [Ferramentas gratuitas de carreira (Applin)](https://applin.com.br/ferramentas)
