/**
 * document.converter.js
 * Conversões envolvendo PDF, Word (.docx) e texto puro.
 *
 * Bibliotecas:
 *  - pdf-lib: criar PDFs (txt->pdf, imagens->pdf) e manipular páginas
 *  - mammoth: extrair texto de .docx (usado por docx->pdf, via texto)
 *  - libreoffice-convert: conversão fiel docx->pdf e pdf->docx (requer LibreOffice instalado)
 *  - pdf-parse: extrair texto de PDF (pdf->txt)
 *  - pdf-to-img / pdf-lib: pdf->png (rasterização de páginas)
 */

const fs = require('fs');
const path = require('path');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

/**
 * DOCX -> PDF
 * Usa LibreOffice headless via libreoffice-convert para preservar formatação.
 * Fallback: se o binário do LibreOffice não estiver disponível no servidor,
 * lança um erro amigável orientando a instalação.
 */
async function docxToPdf({ inputPath, outputDir, originalName }) {
  const libre = safeRequireLibreOffice();
  const baseName = path.basename(originalName, path.extname(originalName));
  const outputPath = path.join(outputDir, `${baseName}-${Date.now()}.pdf`);

  const inputBuffer = fs.readFileSync(inputPath);

  const outputBuffer = await new Promise((resolve, reject) => {
    libre.convert(inputBuffer, '.pdf', undefined, (err, done) => {
      if (err) return reject(new Error('Não foi possível converter o Word para PDF. Verifique se o LibreOffice está instalado no servidor.'));
      resolve(done);
    });
  });

  fs.writeFileSync(outputPath, outputBuffer);
  return outputPath;
}

/**
 * PDF -> DOCX
 * Extrai o texto do PDF e gera um .docx simples com esse conteúdo.
 * (Conversão fiel de layout exige um motor mais robusto; aqui priorizamos
 * texto editável, que é o caso de uso mais comum.)
 */
async function pdfToDocx({ inputPath, outputDir, originalName }) {
  const pdfParse = safeRequirePdfParse();
  const { Document, Packer, Paragraph } = safeRequireDocx();

  const dataBuffer = fs.readFileSync(inputPath);
  const parsed = await pdfParse(dataBuffer);
  const paragraphs = parsed.text
    .split(/\n+/)
    .filter(Boolean)
    .map((line) => new Paragraph(line));

  const doc = new Document({ sections: [{ children: paragraphs }] });
  const buffer = await Packer.toBuffer(doc);

  const baseName = path.basename(originalName, path.extname(originalName));
  const outputPath = path.join(outputDir, `${baseName}-${Date.now()}.docx`);
  fs.writeFileSync(outputPath, buffer);
  return outputPath;
}

/**
 * PDF -> TXT
 */
async function pdfToTxt({ inputPath, outputDir, originalName }) {
  const pdfParse = safeRequirePdfParse();
  const dataBuffer = fs.readFileSync(inputPath);
  const parsed = await pdfParse(dataBuffer);

  const baseName = path.basename(originalName, path.extname(originalName));
  const outputPath = path.join(outputDir, `${baseName}-${Date.now()}.txt`);
  fs.writeFileSync(outputPath, parsed.text, 'utf-8');
  return outputPath;
}

/**
 * TXT -> PDF
 */
async function txtToPdf({ inputPath, outputDir, originalName }) {
  const text = fs.readFileSync(inputPath, 'utf-8');
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const fontSize = 11;
  const margin = 50;
  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const maxWidth = pageWidth - margin * 2;
  const lineHeight = fontSize * 1.4;

  const lines = wrapText(text, font, fontSize, maxWidth);
  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  for (const line of lines) {
    if (y < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.05, 0.05, 0.05) });
    y -= lineHeight;
  }

  const bytes = await pdfDoc.save();
  const baseName = path.basename(originalName, path.extname(originalName));
  const outputPath = path.join(outputDir, `${baseName}-${Date.now()}.pdf`);
  fs.writeFileSync(outputPath, bytes);
  return outputPath;
}

/**
 * JPG/PNG -> PDF (uma imagem por página; pode ser expandido para múltiplas)
 */
async function imagesToPdf({ inputPath, outputDir, originalName }) {
  const pdfDoc = await PDFDocument.create();
  const imageBytes = fs.readFileSync(inputPath);
  const ext = path.extname(originalName).slice(1).toLowerCase();

  const image = ext === 'png' ? await pdfDoc.embedPng(imageBytes) : await pdfDoc.embedJpg(imageBytes);
  const page = pdfDoc.addPage([image.width, image.height]);
  page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });

  const bytes = await pdfDoc.save();
  const baseName = path.basename(originalName, path.extname(originalName));
  const outputPath = path.join(outputDir, `${baseName}-${Date.now()}.pdf`);
  fs.writeFileSync(outputPath, bytes);
  return outputPath;
}

/**
 * PDF -> imagens (PNG), uma por página.
 * Requer um rasterizador (ex: pdf-to-img ou poppler `pdftoppm`).
 * Aqui delegamos ao binário `pdftoppm` do poppler-utils, comum em servidores Linux.
 */
async function pdfToImages({ inputPath, outputDir, originalName }) {
  const { execFile } = require('child_process');
  const baseName = path.basename(originalName, path.extname(originalName));
  const prefix = path.join(outputDir, `${baseName}-${Date.now()}`);

  await new Promise((resolve, reject) => {
    execFile('pdftoppm', ['-png', inputPath, prefix], (err) => {
      if (err) return reject(new Error('Não foi possível rasterizar o PDF. Verifique se poppler-utils está instalado no servidor.'));
      resolve();
    });
  });

  // pdftoppm gera prefix-1.png, prefix-2.png... Zipar se houver mais de 1 página.
  const dirFiles = fs.readdirSync(outputDir).filter((f) => f.startsWith(path.basename(prefix)));
  if (dirFiles.length === 1) {
    return path.join(outputDir, dirFiles[0]);
  }

  const archiver = require('archiver');
  const zipPath = `${prefix}.zip`;
  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(zipPath);
    const archive = archiver('zip');
    output.on('close', resolve);
    archive.on('error', reject);
    archive.pipe(output);
    dirFiles.forEach((f) => archive.file(path.join(outputDir, f), { name: f }));
    archive.finalize();
  });

  dirFiles.forEach((f) => fs.unlink(path.join(outputDir, f), () => {}));
  return zipPath;
}

/* ---------- Helpers ---------- */

function wrapText(text, font, fontSize, maxWidth) {
  const lines = [];
  text.split('\n').forEach((paragraph) => {
    const words = paragraph.split(' ');
    let current = '';
    words.forEach((word) => {
      const test = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(test, fontSize) > maxWidth) {
        if (current) lines.push(current);
        current = word;
      } else {
        current = test;
      }
    });
    lines.push(current);
  });
  return lines;
}

function safeRequireLibreOffice() {
  try { return require('libreoffice-convert'); }
  catch { throw new Error('Dependência "libreoffice-convert" não instalada no servidor.'); }
}
function safeRequirePdfParse() {
  try { return require('pdf-parse'); }
  catch { throw new Error('Dependência "pdf-parse" não instalada no servidor.'); }
}
function safeRequireDocx() {
  try { return require('docx'); }
  catch { throw new Error('Dependência "docx" não instalada no servidor.'); }
}

module.exports = { docxToPdf, pdfToDocx, pdfToTxt, txtToPdf, imagesToPdf, pdfToImages };
