/**
 * storage.js
 * Abstrai o LocalStorage para histórico de conversões e configurações do usuário.
 * Nenhum arquivo é salvo aqui — apenas metadados (nome, formatos, tamanhos, data).
 */

const BrunoStorage = (() => {
  const HISTORY_KEY = 'bruno-converter:history';
  const SETTINGS_KEY = 'bruno-converter:settings';

  const DEFAULT_SETTINGS = {
    autoDeleteMinutes: 60,
    maxUploadMB: 100,
    notifyOnComplete: true,
    saveHistory: true,
    defaultImageQuality: 80,
  };

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
      return [];
    }
  }

  function addHistoryEntry(entry) {
    const settings = getSettings();
    if (!settings.saveHistory) return;

    const history = getHistory();
    history.unshift({
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      ...entry,
    });
    // mantém só as últimas 100 entradas
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 100)));
  }

  function clearHistory() {
    localStorage.removeItem(HISTORY_KEY);
  }

  function removeHistoryEntry(id) {
    const history = getHistory().filter((h) => h.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }

  function getSettings() {
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(partial) {
    const updated = { ...getSettings(), ...partial };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    return updated;
  }

  function resetSettings() {
    localStorage.removeItem(SETTINGS_KEY);
    return { ...DEFAULT_SETTINGS };
  }

  return {
    getHistory, addHistoryEntry, clearHistory, removeHistoryEntry,
    getSettings, saveSettings, resetSettings,
  };
})();
