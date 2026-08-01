/**
 * app.js
 * Orquestra a conversão da fila, popula o catálogo de formatos na home
 * e registra o service worker (PWA).
 */

async function runConversion(item) {
  setCardStatus(item.id, 'working', 'Convertendo…');
  try {
    const settings = BrunoStorage.getSettings();
    const options = { quality: settings.defaultImageQuality };

    const { blob, outName } = await convertFile(
      item.file,
      item.targetExt,
      options,
      (pct) => setCardProgress(item.id, pct)
    );

    setCardStatus(item.id, 'done', 'Concluído');
    setCardResult(item.id, { blob, outName, originalSize: item.file.size });

    BrunoStorage.addHistoryEntry({
      originalName: item.file.name,
      outputName: outName,
      fromExt: getExtension(item.file.name),
      toExt: item.targetExt,
      originalSize: item.file.size,
      outputSize: blob.size,
      status: 'success',
    });

    if (settings.notifyOnComplete) {
      showToast(`${item.file.name} convertido com sucesso.`, 'success');
    }
  } catch (err) {
    setCardStatus(item.id, 'error', 'Erro');
    setCardError(item.id, err.message || 'Não foi possível converter este arquivo.');
    BrunoStorage.addHistoryEntry({
      originalName: item.file.name,
      fromExt: getExtension(item.file.name),
      toExt: item.targetExt,
      originalSize: item.file.size,
      status: 'error',
      errorMessage: err.message,
    });
    showToast(`Falha ao converter ${item.file.name}.`, 'error');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('convertAllBtn')?.addEventListener('click', async () => {
    const items = Array.from(queue.values()).filter((i) => i.status !== 'done');
    for (const item of items) {
      item.status = 'working';
      await runConversion(item);
      item.status = 'done';
    }
  });

  renderFormatShowcase();
  registerServiceWorker();
});

function renderFormatShowcase() {
  const grid = document.getElementById('formatsGrid');
  if (!grid || typeof FORMAT_SHOWCASE === 'undefined') return;

  grid.innerHTML = FORMAT_SHOWCASE.map((f) => `
    <div class="format-card">
      <div class="format-card__row">
        <span class="format-card__chip">${f.from}</span>
        <span class="format-card__arrow">→</span>
        <span class="format-card__chip format-card__chip--to">${f.to}</span>
      </div>
      <h3>${f.from} para ${f.to}</h3>
      <p>${f.desc}</p>
      <span class="format-card__category">${CATEGORY_LABEL[f.category]}</span>
    </div>
  `).join('');
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {
        // Falha silenciosa: PWA é um extra, não deve quebrar o app.
      });
    });
  }
}
