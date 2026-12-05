// Gerador do Relatório Técnico e Funcional — Plataforma Flagrante
// Receita de capa R1 (Pure Paragraph Left) + paleta DM-1 (Deep Cyan / tech)
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  ImageRun, PageBreak, Header, Footer, PageNumber, NumberFormat,
  AlignmentType, HeadingLevel, WidthType, BorderStyle, ShadingType,
  SectionType, TableLayoutType, VerticalAlign, LevelFormat, TableOfContents,
} = require("docx");
const fs = require("fs");
const path = require("path");
const sizeOf = require("image-size");

const IMG_DIR = "/home/z/my-project/flagrante/report-img";
const OUT = "/home/z/my-project/download/Relatorio_Tecnico_Funcional_Flagrante.docx";

/* ---------- Paleta DM-1 (design-system.md) ---------- */
const P = {
  bg: "162235", accent: "37DCF2",
  cover: { titleColor: "FFFFFF", subtitleColor: "B0B8C0", metaColor: "90989F", footerColor: "687078" },
  table: { headerBg: "1B6B7A", headerText: "FFFFFF", accentLine: "1B6B7A", innerLine: "C8DDE2", surface: "EDF3F5" },
  headingColor: "162235", body: "000000", caption: "595959", pageGray: "808080",
};

const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };

const FONT_HEAD = { ascii: "Arial", hAnsi: "Arial", eastAsia: "Arial" };
const FONT_BODY = { ascii: "Calibri", hAnsi: "Calibri", eastAsia: "Calibri" };

/* ---------- Largura estimada de texto latino (twips) ---------- */
function estimateTextWidth(text, pt) {
  let w = 0;
  for (const ch of text) {
    if (/[\u4e00-\u9fff]/.test(ch)) w += pt * 20;
    else if (/[A-ZÁÀÂÃÉÊÍÓÔÕÚÜÇ0-9]/.test(ch)) w += pt * 13;
    else if (/[ \-—–.,:;&/]/.test(ch)) w += pt * 7;
    else w += pt * 11;
  }
  return w;
}

/* ---------- calcCoverSpacing (design-system.md) ---------- */
function calcCoverSpacing(params) {
  const {
    titleLineCount = 1, titlePt = 36, hasSubtitle = false,
    hasEnglishLabel = false, metaLineCount = 0,
    fixedHeight = 800, pageHeight = 16838,
    marginTop = 0, marginBottom = 0, subtitleLines = 1,
  } = params;
  const SAFETY = 1200;
  const usableHeight = pageHeight - marginTop - marginBottom - SAFETY;
  const titleHeight = titleLineCount * (titlePt * 23 + 200);
  const subtitleHeight = hasSubtitle ? subtitleLines * (12 * 23 + 300) + 300 : 0;
  const englishLabelHeight = hasEnglishLabel ? (9 * 23 + 600) : 0;
  const metaHeight = metaLineCount * (10 * 23 + 100);
  const implicitParaHeight = 3 * 300;
  const contentHeight = titleHeight + subtitleHeight + englishLabelHeight + metaHeight + fixedHeight + implicitParaHeight;
  const remainingSpace = usableHeight - contentHeight;
  const safeRemaining = Math.max(remainingSpace, 400);
  const FOOTER_MIN = 800;
  const rawTop = Math.floor(safeRemaining * 0.45);
  const rawBottom = Math.floor(safeRemaining * 0.45);
  const bottomSpacing = Math.max(rawBottom, FOOTER_MIN);
  const topSpacing = Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400);
  const midSpacing = Math.max(safeRemaining - topSpacing - bottomSpacing, 0);
  return { topSpacing, midSpacing, bottomSpacing };
}

/* ---------- Título da capa: tamanho que cabe em todas as linhas ---------- */
function fitPtForLines(lines, maxWidthTwips, preferredPt = 40, minPt = 24) {
  let pt = preferredPt;
  while (pt > minPt) {
    if (lines.every((l) => estimateTextWidth(l, pt) <= maxWidthTwips)) return pt;
    pt -= 2;
  }
  return minPt;
}

/* ---------- Recipe R1: Pure Paragraph Cover (adaptado a texto latino) ---------- */
function buildCoverR1(config) {
  const PAL = config.palette;
  const padL = 1200, padR = 800;
  const availableWidth = 11906 - padL - padR - 300;
  const titleLines = config.titleLines;
  const titlePt = fitPtForLines(titleLines, availableWidth, 40, 24);
  const titleSize = titlePt * 2;

  const spacing = calcCoverSpacing({
    titleLineCount: titleLines.length, titlePt,
    hasSubtitle: !!config.subtitle, hasEnglishLabel: !!config.englishLabel,
    metaLineCount: (config.metaLines || []).length,
    fixedHeight: 400, subtitleLines: 2,
  });

  const accentLeft = { style: BorderStyle.SINGLE, size: 8, color: PAL.accent, space: 12 };
  const children = [];

  // 1. Espaço superior dinâmico
  children.push(new Paragraph({ spacing: { before: spacing.topSpacing } }));

  // 2. Rótulo superior com borda inferior em acento
  children.push(new Paragraph({
    indent: { left: padL, right: padR }, spacing: { after: 500 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: PAL.accent, space: 8 } },
    children: [new TextRun({
      text: config.englishLabel.split("").join("  "),
      size: 18, color: PAL.accent, font: FONT_HEAD, characterSpacing: 40,
    })],
  }));

  // 3. Título principal (linhas semânticas, tamanho dinâmico)
  for (let i = 0; i < titleLines.length; i++) {
    children.push(new Paragraph({
      indent: { left: padL },
      spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
      children: [new TextRun({ text: titleLines[i], size: titleSize, bold: true, color: PAL.cover.titleColor, font: FONT_HEAD })],
    }));
  }

  // 4. Subtítulo
  children.push(new Paragraph({
    indent: { left: padL, right: padR }, spacing: { after: 800, line: 312 },
    children: [new TextRun({ text: config.subtitle, size: 24, color: PAL.cover.subtitleColor, font: FONT_BODY })],
  }));

  // 5. Linhas de meta-informação com borda esquerda em acento
  for (const line of config.metaLines || []) {
    children.push(new Paragraph({
      indent: { left: padL + 200 }, spacing: { after: 80 },
      border: { left: accentLeft },
      children: [new TextRun({ text: line, size: 24, color: PAL.cover.metaColor, font: FONT_BODY })],
    }));
  }

  // 6. Espaço inferior dinâmico
  children.push(new Paragraph({ spacing: { before: spacing.bottomSpacing } }));

  // 7. Rodapé da capa com separador superior
  children.push(new Paragraph({
    indent: { left: padL, right: padR },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: PAL.accent, space: 8 } },
    spacing: { before: 200 },
    children: [
      new TextRun({ text: config.footerLeft || "", size: 16, color: PAL.cover.footerColor, font: FONT_HEAD }),
      new TextRun({ text: "                                        " }),
      new TextRun({ text: config.footerRight || "", size: 16, color: PAL.cover.footerColor, font: FONT_HEAD }),
    ],
  }));

  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: "exact" },
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, fill: PAL.bg },
        borders: noBorders,
        verticalAlign: VerticalAlign.TOP,
        children,
      })],
    })],
  })];
}

/* ---------- Helpers de corpo ---------- */
// **negrito** dentro do texto -> runs
function runs(text, base = {}) {
  const parts = String(text).split("**");
  const out = [];
  parts.forEach((seg, i) => {
    if (seg === "") return;
    out.push(new TextRun({
      text: seg, size: base.size || 24, font: base.font || FONT_BODY,
      color: base.color || P.body, bold: i % 2 === 1 ? true : !!base.bold,
      italics: !!base.italics,
    }));
  });
  return out;
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160, line: 312 },
    children: [new TextRun({ text, bold: true, size: 32, color: P.headingColor, font: FONT_HEAD })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 260, after: 120, line: 312 },
    children: [new TextRun({ text, bold: true, size: 28, color: P.headingColor, font: FONT_HEAD })],
  });
}

function bodyP(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 160, line: 312 },
    children: runs(text),
  });
}

function bulletP(text) {
  return new Paragraph({
    bullet: { level: 0 },
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 100, line: 312 },
    children: runs(text),
  });
}

function numP(text, ref) {
  return new Paragraph({
    numbering: { reference: ref, level: 0 },
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 100, line: 312 },
    children: runs(text),
  });
}

function tableCaption(text) {
  return new Paragraph({
    keepNext: true,
    alignment: AlignmentType.LEFT,
    spacing: { before: 120, after: 100, line: 312 },
    children: [new TextRun({ text, bold: true, size: 21, color: P.headingColor, font: FONT_BODY })],
  });
}

function buildTable({ widths, header, rows }) {
  const mkCell = (text, isHeader, w) => new TableCell({
    width: { size: w, type: WidthType.PERCENTAGE },
    margins: { top: 60, bottom: 60, left: 120, right: 120 },
    shading: isHeader
      ? { type: ShadingType.CLEAR, fill: P.table.headerBg }
      : undefined,
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { line: 312 },
      children: runs(text, {
        size: 21,
        bold: isHeader,
        color: isHeader ? P.table.headerText : P.body,
        font: FONT_BODY,
      }),
    })],
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 6, color: P.table.accentLine },
      bottom: { style: BorderStyle.SINGLE, size: 6, color: P.table.accentLine },
      left: NB, right: NB,
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: P.table.innerLine },
      insideVertical: NB,
    },
    rows: [
      new TableRow({
        tableHeader: true, cantSplit: true,
        children: header.map((t, i) => mkCell(t, true, widths[i])),
      }),
      ...rows.map((r, ri) => new TableRow({
        cantSplit: true,
        children: r.map((t, i) => {
          const cell = mkCell(t, false, widths[i]);
          if (ri % 2 === 1) {
            return new TableCell({
              width: { size: widths[i], type: WidthType.PERCENTAGE },
              margins: { top: 60, bottom: 60, left: 120, right: 120 },
              shading: { type: ShadingType.CLEAR, fill: P.table.surface },
              verticalAlign: VerticalAlign.CENTER,
              children: cell.options.children,
            });
          }
          return cell;
        }),
      })),
    ],
  });
}

function buildFigure({ path: file, width, caption }) {
  const abs = path.join(IMG_DIR, file);
  const buf = fs.readFileSync(abs);
  const dim = sizeOf.imageSize ? sizeOf.imageSize(buf) : sizeOf(buf);
  const displayHeight = Math.round(width * dim.height / dim.width);
  return [
    new Paragraph({
      keepNext: true,
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 60 },
      children: [new ImageRun({ data: buf, transformation: { width, height: displayHeight }, type: "png" })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240, line: 312 },
      children: [new TextRun({ text: caption, size: 20, color: P.caption, italics: true, font: FONT_BODY })],
    }),
  ];
}

/* ---------- Interpretador de blocos ---------- */
function renderBlocks(blocks, numRefs) {
  const out = [];
  let numIdx = 0;
  for (const b of blocks) {
    if (b.h1 !== undefined) out.push(h1(b.h1));
    else if (b.h2 !== undefined) out.push(h2(b.h2));
    else if (b.p !== undefined) out.push(bodyP(b.p));
    else if (b.bullets !== undefined) b.bullets.forEach((t) => out.push(bulletP(t)));
    else if (b.num !== undefined) {
      const ref = numRefs[numIdx++];
      b.num.forEach((t) => out.push(numP(t, ref)));
    }
    else if (b.tcaption !== undefined) out.push(tableCaption(b.tcaption));
    else if (b.table !== undefined) out.push(buildTable(b.table));
    else if (b.figure !== undefined) out.push(...buildFigure(b.figure));
  }
  return out;
}

/* ---------- Conteúdo ---------- */
const { sumarioExecutivo, secao1, secao2 } = require("./content1.js");
const { secao3, secao4, secao5, conclusao } = require("./content2.js");

const bodyChildren = [
  h1("Sumário Executivo"),
  ...renderBlocks(sumarioExecutivo, []).map((x) => x),
  h1("1. Arquitetura e Telas Criadas"),
  ...renderBlocks(secao1, []),
  h1("2. Funcionalidades Reais vs. Simuladas"),
  ...renderBlocks(secao2, []),
  h1("3. Blocos Explicativos / Guia Embutido"),
  ...renderBlocks(secao3, []),
  h1("4. Dados Iniciais e Regras de Negócio"),
  ...renderBlocks(secao4, []),
  h1("5. O Que Falta Para Produção Real"),
  ...renderBlocks(secao5, ["roadmap-fases"]),
  h1("Conclusão"),
  ...renderBlocks(conclusao, []),
];

/* ---------- Sumário (TOC) ---------- */
const tocChildren = [
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 480, after: 360 },
    children: [new TextRun({ text: "Sumário", bold: true, size: 32, color: P.headingColor, font: FONT_HEAD })],
  }),
  new TableOfContents("Sumário", { hyperlink: true, headingStyleRange: "1-3" }),
  new Paragraph({
    spacing: { before: 200, line: 312 },
    children: [new TextRun({
      text: "Nota: este sumário é gerado por códigos de campo do Word. Após editar o documento, clique com o botão direito sobre o sumário e escolha \u201CAtualizar campo\u201D para atualizar os números de página.",
      italics: true, size: 18, color: "888888", font: FONT_BODY,
    })],
  }),
  // A quebra para o corpo é feita pela própria seção seguinte (NEXT_PAGE):
  // um PageBreak aqui causaria página em branco (regra de seções duplas).
];

/* ---------- Montagem ---------- */
const pgSize = { width: 11906, height: 16838 };
const pgMargin = { top: 1440, bottom: 1440, left: 1701, right: 1417 };

const doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: FONT_BODY, size: 24, color: P.body },
        paragraph: { spacing: { line: 312 } },
      },
      heading1: {
        run: { font: FONT_HEAD, size: 32, bold: true, color: P.headingColor },
        paragraph: { spacing: { before: 360, after: 160, line: 312 }, outlineLevel: 0 },
      },
      heading2: {
        run: { font: FONT_HEAD, size: 28, bold: true, color: P.headingColor },
        paragraph: { spacing: { before: 260, after: 120, line: 312 }, outlineLevel: 1 },
      },
      heading3: {
        run: { font: FONT_HEAD, size: 24, bold: true, color: P.headingColor },
        paragraph: { spacing: { before: 200, after: 100, line: 312 }, outlineLevel: 2 },
      },
    },
  },
  numbering: {
    config: [{
      reference: "roadmap-fases",
      levels: [{
        level: 0, format: LevelFormat.DECIMAL, text: "%1.",
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } },
      }],
    }],
  },
  sections: [
    // Seção 1 — Capa (margem 0, sem rodapé)
    {
      properties: { page: { size: pgSize, margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
      children: buildCoverR1({
        titleLines: ["Relatório", "Técnico e Funcional"],
        subtitle: "Vitrine Online & Central de Sincronização Universal de Estoque — Loja Flagrante (Garavelo)",
        englishLabel: "PROJETO FLAGRANTE",
        metaLines: [
          "Loja de demonstração: Flagrante — Garavelo, Goiânia/GO",
          "Plataforma: Vitrine Online & Central de Sincronização de Estoque",
          "Escopo: arquitetura, funcionalidades, regras e caminho para produção",
          "Versão do documento: 1.0",
        ],
        footerLeft: "Documentação do projeto",
        footerRight: "Goiânia, 6 de dezembro de 2026",
        palette: P,
      }),
    },
    // Seção 2 — Sumário (sem numeração de página)
    {
      properties: { type: SectionType.NEXT_PAGE, page: { size: pgSize, margin: pgMargin } },
      children: tocChildren,
    },
    // Seção 3 — Corpo (arábico a partir de 1)
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: { size: pgSize, margin: pgMargin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: "Relatório Técnico e Funcional — Plataforma Flagrante", size: 18, color: P.pageGray, font: FONT_BODY })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: P.pageGray, font: FONT_BODY })],
          })],
        }),
      },
      children: bodyChildren,
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  console.log("OK:", OUT, buf.length, "bytes");
});
