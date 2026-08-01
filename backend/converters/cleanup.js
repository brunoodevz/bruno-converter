/**
 * cleanup.js
 * Rotina de limpeza automática das pastas uploads/ e outputs/.
 *
 * A rota de conversão já apaga o arquivo logo após o download,
 * mas esta rotina é uma segunda camada de segurança: remove qualquer
 * arquivo esquecido (ex: cliente caiu no meio do download) após
 * MAX_AGE_MS de existência.
 */

const fs = require('fs');
const path = require('path');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const OUTPUT_DIR = path.join(__dirname, '..', 'outputs');
const MAX_AGE_MS = 60 * 60 * 1000; // 1 hora
const CHECK_INTERVAL_MS = 10 * 60 * 1000; // checa a cada 10 minutos

function cleanOldFiles(dir) {
  if (!fs.existsSync(dir)) return;
  const now = Date.now();

  for (const name of fs.readdirSync(dir)) {
    if (name === '.gitkeep') continue;
    const fullPath = path.join(dir, name);
    try {
      const stats = fs.statSync(fullPath);
      const age = now - stats.mtimeMs;
      if (age > MAX_AGE_MS) {
        fs.rmSync(fullPath, { recursive: true, force: true });
        console.log(`[cleanup] removido (idade ${Math.round(age / 60000)}min): ${name}`);
      }
    } catch {
      // arquivo pode ter sido removido concorrentemente; ignora
    }
  }
}

function runCleanup() {
  cleanOldFiles(UPLOAD_DIR);
  cleanOldFiles(OUTPUT_DIR);
}

function startCleanupJob() {
  runCleanup(); // roda uma vez ao iniciar
  setInterval(runCleanup, CHECK_INTERVAL_MS);
  console.log('[cleanup] rotina de exclusão automática ativa (arquivos > 1h são removidos)');
}

module.exports = { startCleanupJob, runCleanup };
