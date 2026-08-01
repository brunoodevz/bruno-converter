/**
 * archive.converter.js
 * Extração e criação de arquivos ZIP.
 */

const fs = require('fs');
const path = require('path');
const extract = require('extract-zip');
const archiver = require('archiver');

/**
 * ZIP -> pasta extraída, re-compactada como .zip "organizado"
 * (mantém a experiência simples de 1 arquivo de entrada -> 1 de saída,
 * mas normaliza a estrutura removendo arquivos de sistema como __MACOSX).
 */
async function extractZip({ inputPath, outputDir, originalName }) {
  const baseName = path.basename(originalName, path.extname(originalName));
  const extractDir = path.join(outputDir, `${baseName}-${Date.now()}-extracted`);
  fs.mkdirSync(extractDir, { recursive: true });

  await extract(inputPath, { dir: extractDir });

  // remove lixo comum de compactadores (macOS, thumbs.db)
  removeJunk(extractDir);

  const zipPath = path.join(outputDir, `${baseName}-${Date.now()}-organizado.zip`);
  await zipDirectory(extractDir, zipPath);

  fs.rmSync(extractDir, { recursive: true, force: true });
  return zipPath;
}

function removeJunk(dir) {
  const junkNames = ['__MACOSX', '.DS_Store', 'Thumbs.db'];
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (junkNames.includes(entry)) {
      fs.rmSync(full, { recursive: true, force: true });
      continue;
    }
    if (fs.statSync(full).isDirectory()) removeJunk(full);
  }
}

function zipDirectory(sourceDir, outPath) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', resolve);
    archive.on('error', reject);
    archive.pipe(output);
    archive.directory(sourceDir, false);
    archive.finalize();
  });
}

module.exports = { extractZip };
