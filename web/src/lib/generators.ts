import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import {
  SECTION_LABELS,
  TEMPLATE_ORDER,
  formatPeriodLabel,
} from "@/lib/format";
import type { ResumeData, ResumeLanguage, TemplateId } from "@/types/resume";

const PRIMARY_HEX = "0E4194";
const PRIMARY_RGB = rgb(14 / 255, 65 / 255, 148 / 255);
const DARK_RGB = rgb(33 / 255, 37 / 255, 41 / 255);
const MUTED_RGB = rgb(90 / 255, 98 / 255, 106 / 255);

function sanitizePdfText(text: string): string {
  // StandardFonts usa WinAnsiEncoding (cp1252): garante ausência de caracteres fora do charset
  return text.replace(/[^\x20-\xFF•–—]/g, " ");
}

function wrapTextByWidth(
  text: string,
  maxWidth: number,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  size: number
): string[] {
  const clean = sanitizePdfText(text);
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function buildPdfBytes(data: ResumeData): Promise<Uint8Array> {
  const lang: ResumeLanguage = data.meta?.language || "pt-BR";
  const template: TemplateId = data.meta?.template || "harvard-1page";
  const visualStyle = data.meta?.visualStyle || "tradicional";
  const density = data.meta?.density || "padrao";
  const fontSizeChoice = data.meta?.fontSize || "media";

  const fontScale = fontSizeChoice === "pequena" ? 0.92 : fontSizeChoice === "grande" ? 1.08 : 1.0;
  const spaceScale = density === "compacto" ? 0.82 : density === "confortavel" ? 1.22 : 1.0;
  const fs = (base: number) => Number((base * fontScale).toFixed(2));
  const sp = (base: number) => Number((base * spaceScale).toFixed(2));

  const labels = SECTION_LABELS[lang];
  const order = TEMPLATE_ORDER[template] || TEMPLATE_ORDER["harvard-1page"];

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(
    visualStyle === "moderno" ? StandardFonts.Helvetica : StandardFonts.TimesRoman
  );
  const fontBold = await pdfDoc.embedFont(
    visualStyle === "moderno" ? StandardFonts.HelveticaBold : StandardFonts.TimesRomanBold
  );
  const fontItalic = await pdfDoc.embedFont(
    visualStyle === "moderno" ? StandardFonts.HelveticaOblique : StandardFonts.TimesRomanItalic
  );

  const pageW = 612;
  const pageH = 792;
  const marginX = density === "compacto" ? 34 : density === "confortavel" ? 48 : 40;
  const marginBottom = density === "compacto" ? 34 : 42;
  const contentW = pageW - marginX * 2;

  let page = pdfDoc.addPage([pageW, pageH]);
  let y = pageH - (density === "compacto" ? 34 : 42);

  const ensureSpace = (needed: number) => {
    if (y - needed < marginBottom) {
      page = pdfDoc.addPage([pageW, pageH]);
      y = pageH - 42;
    }
  };

  const drawCentered = (
    text: string,
    font: typeof fontRegular,
    size: number,
    leading: number,
    color = DARK_RGB
  ) => {
    for (const line of wrapTextByWidth(text, contentW, font, size)) {
      ensureSpace(leading);
      const w = font.widthOfTextAtSize(line, size);
      page.drawText(line, { x: Math.max(marginX, (pageW - w) / 2), y, size, font, color });
      y -= leading;
    }
  };

  const drawSection = (title: string) => {
    y -= sp(8);
    ensureSpace(sp(26));
    page.drawText(sanitizePdfText(title), { x: marginX, y, size: fs(12), font: fontBold, color: PRIMARY_RGB });
    y -= sp(4.5);
    page.drawLine({
      start: { x: marginX, y },
      end: { x: pageW - marginX, y },
      thickness: 0.75,
      color: PRIMARY_RGB,
    });
    y -= sp(13);
  };

  const drawSplitRow = (
    left: string,
    right: string,
    leftFont: typeof fontRegular,
    rightFont: typeof fontRegular,
    size: number,
    leading: number,
    leftColor = DARK_RGB,
    rightColor = DARK_RGB
  ) => {
    ensureSpace(leading);
    const sLeft = sanitizePdfText(left);
    const sRight = sanitizePdfText(right);
    if (sLeft) {
      page.drawText(sLeft, { x: marginX + 4, y, size, font: leftFont, color: leftColor });
    }
    if (sRight) {
      const rw = rightFont.widthOfTextAtSize(sRight, size);
      page.drawText(sRight, {
        x: Math.max(marginX + 4, pageW - marginX - rw),
        y,
        size,
        font: rightFont,
        color: rightColor,
      });
    }
    y -= leading;
  };

  // Cabeçalho
  if (data.basics.name.trim()) {
    drawCentered(data.basics.name.trim(), fontBold, fs(20), sp(23), DARK_RGB);
  }
  if (data.basics.headline?.trim()) {
    drawCentered(data.basics.headline.trim(), fontBold, fs(10.5), sp(14), PRIMARY_RGB);
  }

  const line1 = [data.basics.email, data.basics.phone, data.basics.location]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join("  |  ");
  const line2 = [data.basics.website, data.basics.linkedin, data.basics.github]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join("  |  ");

  if (line1) drawCentered(line1, fontRegular, fs(9.2), sp(12.5), DARK_RGB);
  if (line2) drawCentered(line2, fontRegular, fs(9.2), sp(12.5), PRIMARY_RGB);

  // Seções por template
  for (const key of order) {
    if (key === "summary" && data.summary.trim()) {
      drawSection(labels.summary);
      for (const line of wrapTextByWidth(data.summary.trim(), contentW, fontRegular, fs(10))) {
        ensureSpace(sp(13));
        page.drawText(line, { x: marginX, y, size: fs(10), font: fontRegular, color: DARK_RGB });
        y -= sp(13);
      }
    }

    if (key === "skills" && data.skills.some((g) => g.items.some((i) => i.trim()))) {
      drawSection(labels.skills);
      for (const g of data.skills) {
        const items = g.items.map((i) => i.trim()).filter(Boolean).join(", ");
        if (!items) continue;
        const catPrefix = g.category.trim() ? `${sanitizePdfText(g.category.trim())}: ` : "";
        const lines = wrapTextByWidth(`${catPrefix}${items}`, contentW - 8, fontRegular, fs(9.8));
        lines.forEach((line, idx) => {
          ensureSpace(sp(13));
          const x = marginX + 4;
          if (idx === 0 && catPrefix && line.startsWith(catPrefix)) {
            page.drawText(catPrefix, { x, y, size: fs(9.8), font: fontBold, color: DARK_RGB });
            const offset = fontBold.widthOfTextAtSize(catPrefix, fs(9.8));
            page.drawText(line.slice(catPrefix.length), {
              x: x + offset,
              y,
              size: fs(9.8),
              font: fontRegular,
              color: DARK_RGB,
            });
          } else {
            page.drawText(line, { x, y, size: fs(9.8), font: fontRegular, color: DARK_RGB });
          }
          y -= sp(13);
        });
      }
    }

    if (key === "experience" && data.experience.length > 0) {
      drawSection(labels.experience);
      for (const exp of data.experience) {
        const roleLabel = exp.tag?.trim() ? `${exp.role} (${exp.tag.trim()})` : exp.role;
        const period = formatPeriodLabel(exp.start_date, exp.end_date, lang);
        drawSplitRow(roleLabel || "", period, fontBold, fontRegular, fs(10), sp(12.5));
        drawSplitRow(exp.company || "", exp.location || "", fontItalic, fontItalic, fs(9.5), sp(12.5), MUTED_RGB, MUTED_RGB);

        for (const h of exp.highlights.map((x) => x.trim()).filter(Boolean)) {
          const lines = wrapTextByWidth(h, contentW - 22, fontRegular, fs(9.8));
          lines.forEach((line, idx) => {
            ensureSpace(sp(12.8));
            if (idx === 0) {
              page.drawText("•", { x: marginX + 10, y, size: fs(9.8), font: fontRegular, color: DARK_RGB });
            }
            page.drawText(line, { x: marginX + 19, y, size: fs(9.8), font: fontRegular, color: DARK_RGB });
            y -= sp(12.8);
          });
        }
        y -= sp(4);
      }
    }

    if (key === "projects" && (data.projects?.length ?? 0) > 0) {
      drawSection(labels.projects);
      for (const proj of data.projects ?? []) {
        const title = proj.stack?.trim() ? `${proj.name} (${proj.stack.trim()})` : proj.name;
        drawSplitRow(title, proj.url || "", fontBold, fontItalic, fs(9.8), sp(12.5));
        for (const h of proj.highlights.map((x) => x.trim()).filter(Boolean)) {
          const lines = wrapTextByWidth(h, contentW - 22, fontRegular, fs(9.8));
          lines.forEach((line, idx) => {
            ensureSpace(sp(12.8));
            if (idx === 0) {
              page.drawText("•", { x: marginX + 10, y, size: fs(9.8), font: fontRegular, color: DARK_RGB });
            }
            page.drawText(line, { x: marginX + 19, y, size: fs(9.8), font: fontRegular, color: DARK_RGB });
            y -= sp(12.8);
          });
        }
        y -= sp(3);
      }
    }

    if (key === "education" && data.education.some((e) => e.degree.trim() || e.institution.trim())) {
      drawSection(labels.education);
      for (const edu of data.education) {
        if (!edu.degree.trim() && !edu.institution.trim()) continue;
        const period = formatPeriodLabel(edu.start_date, edu.end_date, lang);
        drawSplitRow(edu.degree || "", period, fontBold, fontRegular, fs(10), sp(12.5));
        drawSplitRow(edu.institution || "", edu.location || "", fontItalic, fontItalic, fs(9.5), sp(12.5), MUTED_RGB, MUTED_RGB);
      }
    }
  }

  return pdfDoc.save();
}

export async function buildDocxBytes(data: ResumeData): Promise<Uint8Array> {
  const lang: ResumeLanguage = data.meta?.language || "pt-BR";
  const template: TemplateId = data.meta?.template || "harvard-1page";
  const visualStyle = data.meta?.visualStyle || "tradicional";
  const docxFont = visualStyle === "moderno" ? "Calibri" : "Georgia";
  const labels = SECTION_LABELS[lang];
  const order = TEMPLATE_ORDER[template] || TEMPLATE_ORDER["harvard-1page"];

  const children: Paragraph[] = [];

  if (data.basics.name.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [new TextRun({ text: data.basics.name.trim(), bold: true, size: 32, color: PRIMARY_HEX, font: docxFont })],
      })
    );
  }
  if (data.basics.headline?.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [new TextRun({ text: data.basics.headline.trim(), bold: true, size: 21, color: "212529", font: docxFont })],
      })
    );
  }
  const contacts = [
    data.basics.email,
    data.basics.phone,
    data.basics.location,
    data.basics.linkedin,
    data.basics.github,
  ]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join(" | ");
  if (contacts) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 },
        children: [new TextRun({ text: contacts, size: 19, color: "495057", font: docxFont })],
      })
    );
  }

  const addSectionTitle = (title: string) => {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 80 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: PRIMARY_HEX, space: 2 },
        },
        children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 22, color: PRIMARY_HEX, font: docxFont })],
      })
    );
  };

  for (const key of order) {
    if (key === "summary" && data.summary.trim()) {
      addSectionTitle(labels.summary);
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [new TextRun({ text: data.summary.trim(), size: 20, font: docxFont })],
        })
      );
    }

    if (key === "skills" && data.skills.some((g) => g.items.some((i) => i.trim()))) {
      addSectionTitle(labels.skills);
      for (const g of data.skills) {
        const items = g.items.map((i) => i.trim()).filter(Boolean).join(", ");
        if (!items) continue;
        const runs: TextRun[] = [];
        if (g.category.trim()) {
          runs.push(new TextRun({ text: `${g.category.trim()}: `, bold: true, size: 20, font: docxFont }));
        }
        runs.push(new TextRun({ text: items, size: 20, font: docxFont }));
        children.push(new Paragraph({ spacing: { after: 40 }, children: runs }));
      }
    }

    if (key === "experience" && data.experience.length > 0) {
      addSectionTitle(labels.experience);
      for (const exp of data.experience) {
        const roleLabel = exp.tag?.trim() ? `${exp.role} (${exp.tag.trim()})` : exp.role;
        const period = formatPeriodLabel(exp.start_date, exp.end_date, lang);
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 20 },
            children: [
              new TextRun({ text: `${roleLabel}${period ? ` | ${period}` : ""}`, bold: true, size: 21, font: docxFont }),
            ],
          })
        );
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: `${exp.company}${exp.location ? ` | ${exp.location}` : ""}`,
                italics: true,
                size: 20,
                color: "495057",
                font: docxFont,
              }),
            ],
          })
        );
        for (const h of exp.highlights.map((x) => x.trim()).filter(Boolean)) {
          children.push(
            new Paragraph({
              spacing: { after: 30 },
              children: [new TextRun({ text: `• ${h}`, size: 20, font: docxFont })],
            })
          );
        }
      }
    }

    if (key === "projects" && (data.projects?.length ?? 0) > 0) {
      addSectionTitle(labels.projects);
      for (const proj of data.projects ?? []) {
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 30 },
            children: [
              new TextRun({
                text: `${proj.name}${proj.stack ? ` (${proj.stack})` : ""}`,
                bold: true,
                size: 20,
                font: docxFont,
              }),
            ],
          })
        );
        for (const h of proj.highlights.map((x) => x.trim()).filter(Boolean)) {
          children.push(
            new Paragraph({
              spacing: { after: 30 },
              children: [new TextRun({ text: `• ${h}`, size: 20, font: docxFont })],
            })
          );
        }
      }
    }

    if (key === "education" && data.education.some((e) => e.degree.trim() || e.institution.trim())) {
      addSectionTitle(labels.education);
      for (const edu of data.education) {
        if (!edu.degree.trim() && !edu.institution.trim()) continue;
        const period = formatPeriodLabel(edu.start_date, edu.end_date, lang);
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 20 },
            children: [
              new TextRun({
                text: `${edu.degree}${period ? ` | ${period}` : ""}`,
                bold: true,
                size: 20,
                font: docxFont,
              }),
            ],
          })
        );
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: `${edu.institution}${edu.location ? ` | ${edu.location}` : ""}`,
                italics: true,
                size: 20,
                color: "495057",
                font: docxFont,
              }),
            ],
          })
        );
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } },
        },
        children,
      },
    ],
  });

  const buf = await Packer.toBuffer(doc);
  return new Uint8Array(buf);
}

export function buildMarkdown(data: ResumeData): string {
  const lang: ResumeLanguage = data.meta?.language || "pt-BR";
  const template: TemplateId = data.meta?.template || "harvard-1page";
  const labels = SECTION_LABELS[lang];
  const order = TEMPLATE_ORDER[template] || TEMPLATE_ORDER["harvard-1page"];
  const lines: string[] = [];

  if (data.basics.name.trim()) lines.push(`# ${data.basics.name.trim()}`);
  if (data.basics.headline?.trim()) lines.push(`**${data.basics.headline.trim()}**`);
  const contacts = [data.basics.location, data.basics.phone, data.basics.email, data.basics.linkedin, data.basics.github]
    .map((v) => v?.trim())
    .filter(Boolean)
    .join(" | ");
  if (contacts) lines.push(contacts);

  for (const key of order) {
    if (key === "summary" && data.summary.trim()) {
      lines.push("", `## ${labels.summary.toUpperCase()}`, data.summary.trim());
    }
    if (key === "skills" && data.skills.some((g) => g.items.some((i) => i.trim()))) {
      lines.push("", `## ${labels.skills.toUpperCase()}`);
      for (const g of data.skills) {
        const items = g.items.map((i) => i.trim()).filter(Boolean).join(", ");
        if (items) lines.push(g.category ? `- **${g.category}:** ${items}` : `- ${items}`);
      }
    }
    if (key === "experience" && data.experience.length > 0) {
      lines.push("", `## ${labels.experience.toUpperCase()}`);
      for (const exp of data.experience) {
        const period = formatPeriodLabel(exp.start_date, exp.end_date, lang);
        lines.push("", `**${exp.role}**${period ? ` | ${period}` : ""}`, `*${exp.company}*${exp.location ? ` | ${exp.location}` : ""}`);
        for (const h of exp.highlights.map((x) => x.trim()).filter(Boolean)) {
          lines.push(`- ${h}`);
        }
      }
    }
    if (key === "education" && data.education.some((e) => e.degree.trim() || e.institution.trim())) {
      lines.push("", `## ${labels.education.toUpperCase()}`);
      for (const edu of data.education) {
        if (!edu.degree.trim() && !edu.institution.trim()) continue;
        const period = formatPeriodLabel(edu.start_date, edu.end_date, lang);
        lines.push("", `**${edu.degree}**${period ? ` | ${period}` : ""}`, `*${edu.institution}*`);
      }
    }
  }
  lines.push("");
  return lines.join("\n");
}
