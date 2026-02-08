import { ArchiveData, StrategicAnalysis, RawEvent } from '../types';

const STORAGE_KEY = 'STRATOS_ARCHIVE_MULTI_V1';

export const saveToLocalStorage = (
  history: Record<string, StrategicAnalysis[]>, 
  eventLogs: Record<string, RawEvent[]>
) => {
  try {
    const archive: ArchiveData = {
      version: 1,
      lastSaved: new Date().toISOString(),
      history,
      eventLogs
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(archive));
  } catch (error) {
    console.error('[STRATOS] Erreur de sauvegarde local:', error);
  }
};

export const loadFromLocalStorage = (): ArchiveData | null => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return null;
    return JSON.parse(data) as ArchiveData;
  } catch (error) {
    console.error('[STRATOS] Erreur de chargement local:', error);
    return null;
  }
};

export const downloadArchive = (archive: ArchiveData) => {
  const blob = new Blob([JSON.stringify(archive, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `STRATOS_GLOBAL_ARCHIVE_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const importArchiveFile = (file: File): Promise<ArchiveData> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const data = JSON.parse(text) as ArchiveData;
        resolve(data);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
};