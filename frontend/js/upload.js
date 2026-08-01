/**
 * upload.js
 * Gerencia o drag-and-drop, seleção de arquivos, validação e renderização
 * dos cards de cada arquivo na fila de conversão.
 */

const MAX_UPLOAD_MB = () => BrunoStorage.getSettings().maxUploadMB || 100;
const ACCEPTED_EXT = Object.keys(FORMAT_CATALOG);

const queue = new Map(); // id -> { file, targetExt, status, ... }

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function showToast(message, type = 'info') {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  stack.appendChild(toast);
  setTimeout(() => toast.remove(), 4200);
}

function validateFile(file) {
  const ext = getExtension(file.name);
  const maxBytes = MAX_UPLOAD_MB() * 1024 * 1024;

  if (!ACCEPTED_EXT.includes(ext)) {
    return `Formato .${ext} não é suportado ainda.`;
  }
  if (file.size > maxBytes) {
    return `Arquivo maior que ${MAX_UPLOAD_MB()} MB. Reduza o tamanho ou ajuste o limite nas configurações.`;
  }
  if (file.size === 0) {
    return 'Arquivo vazio ou corrompido.';
  }
  return null;
}

function addFilesToQueue(fileList) {
  const files = Array.from(fileList);
  let addedAny = false;

  files.forEach((file) => {
    const error = validateFile(file);
    const id = crypto.randomUUID();

    if (error) {
      showToast(`${file.name}: ${error}`, 'error');
      return;
    }

    const catalogEntry = getTargetsFor(file.name);
    if (!catalogEntry) return;

    queue.set(id, {
      id, file, status: 'idle',
      targetExt: catalogEntry.targets[0]?.ext || null,
      catalogEntry,
    });
    addedAny = true;
  });

  if (addedAny) renderQueue();
  updateConvertButtonState();
}

function removeFromQueue(id) {
  queue.delete(id);
  renderQueue();
  updateConvertButtonState();
}

function updateConvertButtonState() {
  const btn = document.getElementById('convertAllBtn');
  const clearBtn = document.getElementById('clearAllBtn');
  if (!btn) return;
  const hasFiles = queue.size > 0;
  btn.disabled = !hasFiles;
  clearBtn.hidden = !hasFiles;
}

function iconLabelFor(ext) {
  const map = {
    pdf: 'PDF', docx: 'DOC', doc: 'DOC', txt: 'TXT',
    png: 'PNG', jpg: 'JPG', jpeg: 'JPG', webp: 'WEBP',
    mp3: 'MP3', wav: 'WAV', ogg: 'OGG',
    mp4: 'MP4', webm: 'WEBM', zip: 'ZIP',
  };
  return map[ext] || ext.toUpperCase();
}

function renderQueue() {
  const fileList = document.getElementById('fileList');
  const emptyState = document.getElementById('dropzoneEmpty');
  const template = document.getElementById('fileItemTemplate');

  fileList.innerHTML = '';

  if (queue.size === 0) {
    fileList.hidden = true;
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;
  fileList.hidden = false;

  queue.forEach((item) => {
    const node = template.content.cloneNode(true);
    const card = node.querySelector('[data-file-card]');
    card.dataset.id = item.id;

    node.querySelector('[data-file-icon]').textContent = iconLabelFor(getExtension(item.file.name));
    node.querySelector('[data-file-name]').textContent = item.file.name;
    node.querySelector('[data-file-size]').textContent = formatBytes(item.file.size);

    const select = node.querySelector('[data-format-select]');
    item.catalogEntry.targets.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.ext;
      opt.textContent = t.label;
      select.appendChild(opt);
    });
    select.value = item.targetExt;
    select.addEventListener('change', (e) => {
      item.targetExt = e.target.value;
    });

    node.querySelector('[data-remove-file]').addEventListener('click', () => removeFromQueue(item.id));

    fileList.appendChild(node);
  });
}

function getQueueItemEl(id) {
  return document.querySelector(`[data-file-card][data-id="${id}"]`);
}

function setCardProgress(id, percent) {
  const el = getQueueItemEl(id);
  if (!el) return;
  const wrap = el.querySelector('[data-progress-wrap]');
  wrap.hidden = false;
  el.querySelector('[data-progress-fill]').style.width = percent + '%';
  el.querySelector('[data-progress-pct]').textContent = percent + '%';
}

function setCardStatus(id, status, label) {
  const el = getQueueItemEl(id);
  if (!el) return;
  const badge = el.querySelector('[data-status-badge]');
  badge.className = `badge badge--${status}`;
  badge.textContent = label;
}

function setCardResult(id, { blob, outName, originalSize }) {
  const el = getQueueItemEl(id);
  if (!el) return;
  el.querySelector('[data-progress-wrap]').hidden = true;

  const resultWrap = el.querySelector('[data-result-wrap]');
  resultWrap.hidden = false;

  const sizesEl = el.querySelector('[data-result-sizes]');
  const delta = blob.size <= originalSize ? '↓' : '↑';
  sizesEl.innerHTML = `${formatBytes(originalSize)} → <strong>${formatBytes(blob.size)}</strong> ${delta}`;

  const url = URL.createObjectURL(blob);
  const downloadBtn = el.querySelector('[data-download-btn]');
  downloadBtn.href = url;
  downloadBtn.download = outName;
}

function setCardError(id, message) {
  const el = getQueueItemEl(id);
  if (!el) return;
  el.querySelector('[data-progress-wrap]').hidden = true;
  const errEl = el.querySelector('[data-error-msg]');
  errEl.hidden = false;
  errEl.textContent = message;
}

/* ---------- Ligação dos eventos de upload ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  if (!dropzone) return;

  dropzone.addEventListener('click', (e) => {
    if (e.target.closest('[data-file-card]')) return; // não reabre picker ao clicar em item
    fileInput.click();
  });
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    addFilesToQueue(e.target.files);
    fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    })
  );
  ['dragleave', 'drop'].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
    })
  );
  dropzone.addEventListener('drop', (e) => {
    if (e.dataTransfer?.files?.length) addFilesToQueue(e.dataTransfer.files);
  });

  document.getElementById('clearAllBtn')?.addEventListener('click', () => {
    queue.clear();
    renderQueue();
    updateConvertButtonState();
  });
});
