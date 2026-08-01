/**
 * convert.routes.js
 * Rota principal: recebe um arquivo + formato de destino, delega ao
 * conversor correto e devolve o arquivo processado.
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const { isSafeFile } = require('../converters/security');
const { getConverterFor } = require('../converters');

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const OUTPUT_DIR = path.join(__dirname, '..', 'outputs');
const MAX_FILE_SIZE_MB = 100;

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 },
});

/**
 * POST /api/convert
 * multipart/form-data: file, targetExt, options (JSON string)
 */
router.post('/convert', upload.single('file'), async (req, res) => {
  const uploadedPath = req.file?.path;

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'no_file', message: 'Nenhum arquivo foi enviado.' });
    }

    const targetExt = (req.body.targetExt || '').toLowerCase().trim();
    if (!targetExt) {
      return res.status(400).json({ error: 'no_target', message: 'Formato de destino não informado.' });
    }

    // ---- Checagem básica de segurança ----
    const safe = await isSafeFile(req.file);
    if (!safe.ok) {
      cleanup(uploadedPath);
      return res.status(422).json({ error: 'unsafe_file', message: safe.reason });
    }

    const sourceExt = path.extname(req.file.originalname).slice(1).toLowerCase();
    const converter = getConverterFor(sourceExt, targetExt);

    if (!converter) {
      cleanup(uploadedPath);
      return res.status(400).json({
        error: 'unsupported_conversion',
        message: `Conversão de .${sourceExt} para .${targetExt} não é suportada.`,
      });
    }

    let options = {};
    try { options = JSON.parse(req.body.options || '{}'); } catch { /* ignora opções inválidas */ }
    // injeta o formato de destino explicitamente para conversores genéricos (ex: imagem)
    options.__targetExt = targetExt;

    const outputPath = await converter({
      inputPath: uploadedPath,
      outputDir: OUTPUT_DIR,
      originalName: req.file.originalname,
      options,
    });

    const outName = path.basename(outputPath);
    res.setHeader('Content-Disposition', `attachment; filename="${outName}"`);
    res.sendFile(outputPath, (err) => {
      // limpa upload original e output após o envio (ou após falha)
      cleanup(uploadedPath);
      cleanup(outputPath);
      if (err) console.error('[convert] erro ao enviar arquivo:', err.message);
    });
  } catch (err) {
    cleanup(uploadedPath);
    console.error('[convert] erro na conversão:', err);
    res.status(500).json({
      error: 'conversion_failed',
      message: 'Não foi possível converter este arquivo. Verifique se ele não está corrompido.',
    });
  }
});

function cleanup(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, () => {}); // falha silenciosa: arquivo pode já ter sido removido
}

module.exports = router;
