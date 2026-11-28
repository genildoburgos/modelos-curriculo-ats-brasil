import { NextResponse } from "next/server";
import { extractTextFromUpload, parseResumeText } from "@/lib/parser";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ detail: "Nenhum arquivo foi enviado." }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ detail: "O arquivo enviado está vazio." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ detail: "O arquivo excede o limite de 5 MB." }, { status: 413 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const text = await extractTextFromUpload(file.name, bytes);
    const data = parseResumeText(text);
    return NextResponse.json({ data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Não foi possível ler o arquivo enviado.";
    return NextResponse.json({ detail: message }, { status: 400 });
  }
}
