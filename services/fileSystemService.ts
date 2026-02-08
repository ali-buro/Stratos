
import { ArchiveData, StrategicAnalysis, RawEvent } from '../types';

let directoryHandle: FileSystemDirectoryHandle | null = null;

/**
 * Vérifie si le navigateur supporte l'accès au système de fichiers.
 */
export const isFileSystemApiSupported = () => {
  if (typeof window === 'undefined') return false;
  // On ne bloque plus l'iframe ici, on laisse l'utilisateur essayer
  return 'showDirectoryPicker' in window && window.isSecureContext;
};

/**
 * Demande à l'utilisateur de choisir un dossier sur son PC
 */
export const connectToLocalFolder = async () => {
  if (!isFileSystemApiSupported()) {
    throw new Error("NAVIGATEUR_NON_COMPATIBLE");
  }

  try {
    // Demander l'accès au dossier
    directoryHandle = await (window as any).showDirectoryPicker({
      mode: 'readwrite'
    });
    
    // Vérifier les permissions
    const options = { mode: 'readwrite' };
    if ((await (directoryHandle as any).queryPermission(options)) !== 'granted') {
      if ((await (directoryHandle as any).requestPermission(options)) !== 'granted') {
        throw new Error("PERMISSION_REFUSEE");
      }
    }

    return true;
  } catch (err: any) {
    if (err.name === 'AbortError') return false;
    throw err;
  }
};

/**
 * Sauvegarde une analyse spécifique dans le dossier local
 */
export const saveAnalysisToDisk = async (analysis: StrategicAnalysis) => {
  if (!directoryHandle) return false;

  try {
    const fileName = `stratos_${analysis.theaterId}_${new Date().getTime()}.json`;
    const fileHandle = await directoryHandle.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(analysis, null, 2));
    await writable.close();
    return true;
  } catch (err) {
    console.error("[STRATOS-DISK] Erreur d'écriture :", err);
    return false;
  }
};

export const saveFullArchiveToDisk = async (archive: ArchiveData) => {
  if (!directoryHandle) return false;
  try {
    const fileName = `STRATOS_BACKUP_FULL.json`;
    const fileHandle = await directoryHandle.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(archive, null, 2));
    await writable.close();
    return true;
  } catch (err) {
    return false;
  }
};

export const isDiskConnected = () => !!directoryHandle;
