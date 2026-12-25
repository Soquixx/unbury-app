import type { ScreenshotCard } from '../types';
import { containsSensitiveAuth } from './rules';

const DB_NAME = 'unbury_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'cards';

export function cardContainsSensitiveAuth(card: ScreenshotCard): boolean {
  const combined = [card.title, card.code, card.notes, card.rawText].join('\n');
  return containsSensitiveAuth(combined);
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open local database.'));
  });
}

export async function getAllCards(): Promise<ScreenshotCard[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    let safeCards: ScreenshotCard[] = [];

    req.onsuccess = () => {
      const all = (req.result as ScreenshotCard[]) || [];
      safeCards = [];
      // Purge any legacy card containing OTPs or passwords on read
      for (const card of all) {
        if (cardContainsSensitiveAuth(card)) {
          store.delete(card.id);
        } else {
          safeCards.push(card);
        }
      }
      safeCards.sort((a, b) => a.createdAt - b.createdAt);
    };

    tx.oncomplete = () => {
      db.close();
      resolve(safeCards);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to read saved cards.'));
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to read saved cards.'));
  });
}

export async function saveCard(card: ScreenshotCard): Promise<boolean> {
  // Never save cards containing OTPs or passwords
  if (cardContainsSensitiveAuth(card)) {
    await deleteCard(card.id).catch(() => undefined);
    return false;
  }

  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(card);
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save card.'));
    };
  });
}

export async function saveCardsBatch(cards: ScreenshotCard[]): Promise<void> {
  const safeCards = cards.filter((card) => !cardContainsSensitiveAuth(card));
  if (safeCards.length === 0) return;

  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const card of safeCards) {
      store.put(card);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save cards.'));
    };
  });
}

export async function deleteCard(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete card.'));
    };
  });
}

export async function clearAllCards(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to clear cards.'));
    };
  });
}
