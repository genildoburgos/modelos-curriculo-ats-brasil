# Skill: Revisão de Currículo ATS sem "AI Slop"

Use este roteiro (manualmente ou com seu agente de código) para revisar um arquivo `curriculo.json` antes de gerar o PDF/DOCX final.

## Regras Estritas
1. **Proibido inventar métricas ou cargos.** Se não houver número real, peça ao candidato ou descreva o impacto qualitativo objetivo (ex.: "eliminou etapa manual de conferência").
2. **Proibido usar adjetivos vazios:** remova "apaixonado", "dinâmico", "alta performance", "sinergia", "proativo".
3. **Estrutura de cada bullet (Método STAR curto):**
   - `[Verbo de ação no passado] + [O que construiu/resolveu] + [Tecnologia] + [Resultado/Métrica]`.
   - Máximo de 2 linhas por bullet.
4. **Espelhamento obrigatório:** toda ferramenta citada em `experience[].highlights` precisa existir em `skills[].items` com grafia idêntica.
5. **Executar validação determinística:**
   ```bash
   python3 -m engine.cli validate seu-curriculo.json
   ```

> **Referência editorial:** [Como mostrar resultados no currículo mesmo sem números (Applin)](https://applin.com.br/blog/resultados-no-curriculo-sem-numeros)
