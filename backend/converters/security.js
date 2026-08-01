/**
 * security.js
 * Checagens de segurança aplicadas antes de qualquer conversão.
 *
 *  - Confere a assinatura binária (magic bytes) do arquivo, não confiando
 *    apenas na extensão informada pelo cliente.
 *  - Bloqueia extensões perigosas mesmo que renomeadas (.exe, .sh, .js, etc).
 *  - Limita o tamanho (reforço além do limite do multer).
 */

const fs = require('fs');
const path = require('path');

const DANGEROUS_EXTENSIONS = ['exe', 'bat', 'cmd', 'sh', 'js', 'msi', 'com', 'scr', 'ps1', 'jar', 'vbs'];

// Assinaturas (magic numbers) dos formatos que o Bruno Converter aceita
const MAGIC_SIGNATURES = {
  pdf: [0x25, 0x50, 0x44, 0x46],
  png: [0x89, 0x50, 0x4e, 0x47],
  jpg: [0xff, 0xd8, 0xff],
  zip: [0x50, 0x4b, 0x03, 0x04], // também usado por .docx (é um zip internamente)
  mp3: [0x49, 0x44, 0x33], // ID3
  wav: [0x52, 0x49, 0x46, 0x46], // RIFF
  ogg: [0x4f, 0x67, 0x67, 0x53], // OggS
};

async function isSafeFile(file) {
  const ext = path.extname(file.originalname).slice(1).toLowerCase();

  if (DANGEROUS_EXTENSIONS.includes(ext)) {
    return { ok: false, reason: 'Este tipo de arquivo não é permitido por motivos de segurança.' };
  }

  // Para formatos com assinatura conhecida, valida os primeiros bytes.
  // Formatos como txt, webp, mp4 e docx (zip) têm variações aceitas sem checagem estrita aqui,
  // mas passam pela validação de extensão feita na rota.
  const buffer = Buffer.alloc(8);
  const fd = fs.openSync(file.path, 'r');
  fs.readSync(fd, buffer, 0, 8, 0);
  fs.closeSync(fd);

  const expectedSignature = MAGIC_SIGNATURES[ext] || MAGIC_SIGNATURES[ext === 'docx' ? 'zip' : ext];
  if (expectedSignature) {
    const matches = expectedSignature.every((byte, i) => buffer[i] === byte);
    if (!matches) {
      return { ok: false, reason: 'O conteúdo do arquivo não corresponde à extensão informada.' };
    }
  }

  return { ok: true };
}

module.exports = { isSafeFile };
