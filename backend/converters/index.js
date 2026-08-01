/**
 * converters/index.js
 * Registro central de conversores. Cada conversor recebe
 * { inputPath, outputDir, originalName, options } e retorna o
 * caminho do arquivo de saída.
 *
 * Prioridade de implementação (conforme solicitado):
 *   1. Upload (routes/convert.routes.js)          ✅
 *   2. Conversão de imagens (image.converter.js)   ✅ funcional (sharp)
 *   3. Conversão de áudio  (audio.converter.js)    ✅ funcional (ffmpeg)
 *   4. Conversão de PDF    (document.converter.js) ✅ funcional (pdf-lib/mammoth/libreoffice)
 *   5. Vídeo e ZIP                                 ✅ estrutura pronta (ffmpeg/archiver)
 */

const image = require('./image.converter');
const document = require('./document.converter');
const audio = require('./audio.converter');
const video = require('./video.converter');
const archive = require('./archive.converter');

// chave: "origem->destino"
const REGISTRY = {
  // ---- Documentos ----
  'pdf->docx': document.pdfToDocx,
  'pdf->txt': document.pdfToTxt,
  'pdf->png': document.pdfToImages,
  'docx->pdf': document.docxToPdf,
  'doc->pdf': document.docxToPdf,
  'txt->pdf': document.txtToPdf,
  'jpg->pdf': document.imagesToPdf,
  'jpeg->pdf': document.imagesToPdf,
  'png->pdf': document.imagesToPdf,

  // ---- Imagens ----
  'jpg->png': image.convertImage,
  'jpeg->png': image.convertImage,
  'png->jpg': image.convertImage,
  'png->webp': image.convertImage,
  'jpg->webp': image.convertImage,
  'jpeg->webp': image.convertImage,
  'webp->png': image.convertImage,
  'webp->jpg': image.convertImage,

  // ---- Áudio ----
  'mp3->ogg': audio.convertAudio,
  'ogg->mp3': audio.convertAudio,
  'wav->mp3': audio.convertAudio,
  'mp3->wav': audio.convertAudio,

  // ---- Vídeo ----
  'mp4->webm': video.convertVideo,
  'webm->mp4': video.convertVideo,
  'mp4->mp3': video.extractAudio,

  // ---- Arquivos compactados ----
  'zip->files': archive.extractZip,
};

function getConverterFor(sourceExt, targetExt) {
  const key = `${sourceExt}->${targetExt}`;
  return REGISTRY[key] || null;
}

module.exports = { getConverterFor };
