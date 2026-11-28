# Espelhamento de Palavras-Chave e Ordem das Seções

## Por que ter uma seção de Habilidades Técnicas logo abaixo do Resumo?
- **Para o ATS:** sistemas de triagem tradicionais indexam por blocos e extraem tags diretamente da seção de Habilidades. Se a tecnologia aparece apenas no meio de uma frase longa da experiência, o parser pode dar peso menor ou perder a correspondência.
- **Para o recrutador humano:** antes de ler cada bullet da sua experiência, o RH faz uma varredura de 5 segundos no bloco de Habilidades para confirmar o combo básico da vaga (ex.: `Python + FastAPI + PostgreSQL + Docker`).

## Regra de Ouro do Espelhamento
Toda tecnologia relevante citada nos bullets de `Experiência Profissional` deve estar espelhada em `Habilidades Técnicas` com a **mesma grafia**. Nosso auditor (`engine/validator_ats.py`) verifica isso automaticamente antes de você gerar o PDF final.

---

**Leituras complementares:**
- [Como estruturar a seção de habilidades para passar no ATS (Applin)](https://applin.com.br/blog/como-estruturar-a-secao-de-habilidades-no-curriculo-para-passar-no-ats)
- [Como escolher as palavras-chave certas da descrição da vaga (Applin)](https://applin.com.br/blog/como-escolher-palavras-chave-da-vaga)
