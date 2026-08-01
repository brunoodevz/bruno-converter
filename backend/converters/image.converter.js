/**
 * image.converter.js
 * Conversão de imagens no backend usando "sharp" (libvips).
 *
 * Nota: no fluxo padrão do Bruno Converter, PNG/JPG/WebP são convertidos
 * diretamente no navegador via <canvas> (ver frontend/js/converters.js),
 * o que é mais rápido e mais privado. Este módulo existe para:
 *   - Clientes que não suportam Canvas/File API moderna
 *   - Redimensionamento e compressão avançados (melhor qualidade que Canvas)
 *   - Uso via API pública (integrações de terceiros)
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const MIME_BY_EXT = {
  png: 'png',
  jpg: 'jpeg',
  jpeg: 'jpeg',
  webp: 'webp',
};

/**
 * Converte uma imagem entre formatos, com suporte a redimensionamento e qualidade.
 * options: { quality?: number(1-100), resizeWidth?: number, resizeHeight?: number }
 */
async function convertImage({ inputPath, outputDir, originalName, options = {} }) {
  const ext = inferTargetExtFromRegistryCall(originalName, options);

  const baseName = path.basename(originalName, path.extname(originalName));
  const outputPath = path.join(outputDir, `${baseName}-${Date.now()}.${ext}`);

  let pipeline = sharp(inputPath);

  if (options.resizeWidth) {
    pipeline = pipeline.resize({
      width: options.resizeWidth,
      height: options.resizeHeight || undefined,
      fit: options.maintainAspect === false ? 'fill' : 'inside',
    });
  }

  const format = MIME_BY_EXT[ext] || 'png';
  const quality = options.quality ?? 85;

  if (format === 'jpeg') pipeline = pipeline.flatten({ background: '#FFFFFF' }).jpeg({ quality });
  else if (format === 'webp') pipeline = pipeline.webp({ quality });
  else pipeline = pipeline.png({ compressionLevel: 9 });

  await pipeline.toFile(outputPath);
  return outputPath;
}

// A extensão de destino real é resolvida pela rota (targetExt do body),
// então recebemos via options.__targetExt injetado pela camada de rota.
function inferTargetExtFromRegistryCall(originalName, options) {
  return options.__targetExt || 'png';
}

module.exports = { convertImage };
