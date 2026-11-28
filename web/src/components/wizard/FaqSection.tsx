"use client";

import { useState } from "react";
import { ChevronDown, ExternalLink, HelpCircle } from "lucide-react";

const FAQS = [
  {
    q: "Qual a diferença entre PDF e Word (.docx)?",
    a: "O PDF trava a formatação exatamente como você vê na folha — ninguém abre e vê tudo torto, seja no celular ou no computador. Já o Word (.docx) é útil apenas se você quiser editar o texto manualmente depois ou se o site da vaga pedir Word.",
    linkLabel: "Como fazer e enviar currículo em PDF",
    href: "https://applin.com.br/blog/como-fazer-curriculo-em-pdf-pelo-celular",
  },
  {
    q: "Preciso colocar foto, endereço completo ou CPF no currículo?",
    a: "Não. No Brasil, foto só é recomendada quando a vaga pede explicitamente. Coloque apenas sua cidade e estado, telefone/WhatsApp e um e-mail profissional. Documentos como CPF e RG nunca devem ir no currículo.",
    linkLabel: "Foto no currículo é obrigatório? Entenda",
    href: "https://applin.com.br/blog/foto-no-curriculo-e-obrigatorio",
  },
  {
    q: "Devo fazer meu currículo em 1 ou 2 páginas?",
    a: "Se você está buscando estágio, primeiro emprego ou tem até 5 ou 6 anos de experiência, 1 página é o ideal: recrutadores leem rápido e vão direto ao ponto. Use 2 páginas apenas se tiver uma carreira longa e todas as informações forem relevantes para a vaga.",
    linkLabel: "Como resumir muita experiência no currículo",
    href: "https://applin.com.br/blog/como-resumir-muita-experiencia-no-curriculo",
  },
  {
    q: "Como descrever minhas experiências mesmo sem números exatos?",
    a: "Comece cada item com um verbo de ação no passado (ex.: 'Organizou', 'Atendeu', 'Reduziu') e explique o que você fazia e qual problema resolvia no dia a dia da empresa.",
    linkLabel: "Como mostrar resultados mesmo sem números",
    href: "https://applin.com.br/blog/resultados-no-curriculo-sem-numeros",
  },
  {
    q: "Vou enviar pela Gupy ou pelo WhatsApp: alguma dica?",
    a: "Nosso formato em coluna única evita que portais como a Gupy misturem suas informações. Pelo WhatsApp, envie sempre o arquivo em PDF (nunca foto da tela) junto com uma mensagem curta e educada.",
    linkLabel: "Como enviar currículo pelo WhatsApp do jeito certo",
    href: "https://applin.com.br/blog/como-enviar-curriculo-pelo-whatsapp",
  },
] as const;

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="duvidas-frequentes"
      aria-labelledby="faq-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs"
    >
      <div className="flex items-center gap-2.5 mb-4">
        <HelpCircle className="h-5 w-5 text-[#0E4194] shrink-0" aria-hidden="true" />
        <h2 id="faq-heading" className="font-serif text-lg sm:text-xl font-bold text-slate-900">
          Dúvidas Frequentes sobre Currículo
        </h2>
      </div>

      <div className="divide-y divide-slate-200">
        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="py-3.5 first:pt-1 last:pb-1">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between gap-4 text-left"
              >
                <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? "rotate-180 text-[#0E4194]" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isOpen ? (
                <div className="mt-2.5 space-y-2 text-xs sm:text-sm leading-relaxed text-slate-600">
                  <p>{item.a}</p>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0E4194] hover:underline"
                  >
                    {item.linkLabel}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Quer mais dicas para entrevistas e vagas?</span>
        <a
          href="https://applin.com.br/ferramentas"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[#0E4194] hover:underline"
        >
          Ver mais ferramentas gratuitas no Applin
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
