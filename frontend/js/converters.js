/**
 * converters.js
 * Motor de conversão do Bruno Converter.
 *
 * - Imagens (png/jpg/webp): convertidas 100% no navegador via <canvas>,
 *   sem precisar subir o arquivo — rápido e privado.
 * - Documentos, áudio, vídeo, zip: enviados ao backend (/api/convert),
 *   que roda os conversores reais (LibreOffice/pdf-lib/FFmpeg/etc).
 *
 * Todo conversor client-side segue a assinatura:
 *   async (file, targetExt, options, onProgress) => { blob, outName }
 */

const API_BASE = window.BRUNO_API_BASE || '/api';

const ImageConverter = {
  supportedTargets: ['png', 'jpg', 'jpeg', 'webp'],

  async convert(file, targetExt, options = {}, onProgress = () => {}) {
    onProgress(10);
    const bitmap = await createImageBitmap(file);
    onProgress(40);

    let { width, height } = bitmap;
    if (options.resizeWidth) {
      const ratio = options.resizeWidth / width;
      width = options.resizeWidth;
      height = options.maintainAspect !== false ? Math.round(height * ratio) : (options.resizeHeight || height);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Fundo branco para formatos sem transparência (jpg)
    if (targetExt === 'jpg' || targetExt === 'jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    onProgress(75);

    const mime = targetExt === 'png' ? 'image/png'
      : targetExt === 'webp' ? 'image/webp'
      : 'image/jpeg';

    const quality = (options.quality ?? 85) / 100;

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, mime, mime === 'image/png' ? undefined : quality)
    );
    onProgress(100);

    const outName = file.name.replace(/\.[^.]+$/, '') + '.' + targetExt;
    return { blob, outName };
  },
};

/**
 * Envia o arquivo ao backend para conversões que exigem processamento
 * server-side (documentos, áudio, vídeo, zip). Usa XHR para reportar
 * progresso real de upload.
 */
function convertViaServer(file, targetExt, options = {}, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);
    form.append('targetExt', targetExt);
    form.append('options', JSON.stringify(options));

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/convert`);
    xhr.responseType = 'blob';

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        // upload conta como até 70% do progresso total
        onProgress(Math.round((e.loaded / e.total) * 70));
      }
    };

    xhr.onprogress = () => onProgress(90); // processamento no servidor

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        const disposition = xhr.getResponseHeader('Content-Disposition') || '';
        const match = disposition.match(/filename="?([^"]+)"?/);
        const outName = match ? match[1] : file.name.replace(/\.[^.]+$/, '') + '.' + targetExt;
        resolve({ blob: xhr.response, outName });
      } else {
        reject(new Error(`Falha na conversão (código ${xhr.status}). Tente novamente.`));
      }
    };

    xhr.onerror = () => reject(new Error('Não foi possível conectar ao servidor de conversão.'));
    xhr.send(form);
  });
}

/**
 * Ponto único de entrada: decide se converte no navegador ou no servidor,
 * de acordo com o catálogo em formats.js.
 */
async function convertFile(file, targetExt, options = {}, onProgress = () => {}) {
  const sourceExt = getExtension(file.name);
  const entry = FORMAT_CATALOG[sourceExt];
  const target = entry?.targets.find((t) => t.ext === targetExt);

  if (!target) {
    throw new Error(`Conversão de .${sourceExt} para .${targetExt} não é suportada.`);
  }

  if (target.engine === 'client' && ImageConverter.supportedTargets.includes(targetExt)) {
    return ImageConverter.convert(file, targetExt, options, onProgress);
  }
  return convertViaServer(file, targetExt, options, onProgress);
}
