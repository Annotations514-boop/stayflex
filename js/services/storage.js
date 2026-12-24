// Speicher-Adapter. Version 1 speichert ausschließlich auf dem Gerät (localStorage), ohne Konto und ohne Server.
// Die Schnittstelle (load/save/clear) ist bewusst klein, damit später ein anderer Speicher
// (verschlüsselt, IndexedDB, Supabase mit Anmeldung) eingesetzt werden kann, ohne die App umzubauen.

import { migrate, defaultState } from '../core/state.js';

const KEY = 'mova.v1';
const OLD_KEY = 'sachte.v1'; // Daten aus der Zeit vor der Umbenennung werden übernommen

export function createStorage() {
  let persistent = true;
  let timer = 0;

  function load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) return migrate(JSON.parse(raw));
      const old = window.localStorage.getItem(OLD_KEY);
      if (!old) return defaultState();
      // Einmaliger Umzug: alte Daten unter dem neuen Namen ablegen, den alten Eintrag entfernen.
      const state = migrate(JSON.parse(old));
      window.localStorage.setItem(KEY, JSON.stringify(state));
      window.localStorage.removeItem(OLD_KEY);
      return state;
    } catch {
      persistent = false;
      return defaultState();
    }
  }

  function saveNow(state) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      persistent = true;
    } catch {
      persistent = false;
    }
  }

  function save(state) {
    clearTimeout(timer);
    timer = setTimeout(() => saveNow(state), 150);
  }

  function clear() {
    clearTimeout(timer);
    try { window.localStorage.removeItem(KEY); window.localStorage.removeItem(OLD_KEY); } catch { /* nichts zu löschen */ }
  }

  return { load, save, saveNow, clear, get persistent() { return persistent; } };
}
