import { NextResponse } from "next/server";
import { buildDocxBytes, buildMarkdown, buildPdfBytes } from "@/lib/generators";
import type { ResumeData } from "@/types/resume";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      data?: ResumeData;
      format?: "pdf" | "docx" | "md";
      filename?: string;
    };

    const data = body.data;
    if (!data?.basics?.name?.trim() || !data?.basics?.email?.trim()) {
      return NextResponse.json(
        { detail: "Preencha pelo menos o seu nome e e-mail na etapa 1 antes de baixar." },
        { status: 400 }
      );
    }

    const safeName =
      (body.filename || "curriculo").replace(/[^a-zA-Z0-9_-]/g, "") || "curriculo";
    const format = body.format || "pdf";

    if (format === "md") {
      const md = buildMarkdown(data);
      return new Response(md, {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeName}.md"`,
        },
      });
    }

    if (format === "docx") {
      const docxBytes = await buildDocxBytes(data);
      return new Response(Buffer.from(docxBytes), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${safeName}.docx"`,
        },
      });
    }

    const pdfBytes = await buildPdfBytes(data);
    return new Response(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeName}.pdf"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao gerar currículo.";
    return NextResponse.json({ detail: message }, { status: 500 });
  }
}
