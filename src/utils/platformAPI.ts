export interface UserTemplateItem {
  name: string;
  data: any;
}

export interface PlatformAPI {
  selectLocalImage: () => Promise<string | null>;
  saveUserTemplate: (
    templateName: string,
    dataStr: string
  ) => Promise<{ success: boolean; path?: string; error?: string }>;
  getUserTemplates: () => Promise<UserTemplateItem[]>;
  deleteUserTemplate: (
    templateName: string
  ) => Promise<{ success: boolean; error?: string }>;
  renameUserTemplate: (
    oldName: string,
    newName: string
  ) => Promise<{ success: boolean; error?: string }>;
  exportTemplate: (
    defaultName: string,
    dataStr: string
  ) => Promise<{ success: boolean; error?: string }>;
  exportImage: (
    defaultName: string,
    base64Data: string
  ) => Promise<{ success: boolean; error?: string }>;
  importTemplate: () => Promise<UserTemplateItem | null>;
  getMacFonts: () => Promise<string[]>;
  saveLastState: (dataStr: string) => Promise<void>;
  getLastState: () => Promise<string | null>;
}

const DB_NAME = 'PosterProDB';
const DB_VERSION = 1;
const STORE_TEMPLATES = 'templates';
const STORE_STATE = 'state';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TEMPLATES)) {
        db.createObjectStore(STORE_TEMPLATES, { keyPath: 'name' });
      }
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

async function shareOrDownloadFile(file: File, fallbackFilename: string): Promise<void> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.share &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      files: [file],
      title: fallbackFilename,
    });
    return;
  }

  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fallbackFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    document.body.appendChild(input);

    let settled = false;
    const cleanup = (file: File | null) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('focus', handleWindowFocus);
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
      resolve(file);
    };

    const handleWindowFocus = () => {
      // Wait briefly so the change event fires before focus fallback resolves null
      setTimeout(() => {
        if (!settled) {
          cleanup(input.files?.[0] || null);
        }
      }, 400);
    };

    input.addEventListener('change', () => {
      cleanup(input.files?.[0] || null);
    });
    input.addEventListener('cancel', () => {
      cleanup(null);
    });

    window.addEventListener('focus', handleWindowFocus, { once: true });
    input.click();
  });
}

const IOS_AND_WEB_FONTS = [
  'Inter',
  'Outfit',
  'Noto Serif SC',
  'PingFang SC',
  'Hiragino Sans GB',
  'Georgia',
  'Helvetica Neue',
  'Avenir Next',
  'Didot',
  'Baskerville',
  'Futura',
  'Times New Roman',
  'Courier New',
];

const webPlatformAPI: PlatformAPI = {
  async selectLocalImage() {
    const file = await pickFile('image/*');
    if (!file) return null;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  },

  async saveUserTemplate(templateName: string, dataStr: string) {
    try {
      const db = await openDatabase();
      const data = JSON.parse(dataStr);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_TEMPLATES, 'readwrite');
        tx.objectStore(STORE_TEMPLATES).put({
          name: templateName,
          data,
          updatedAt: Date.now(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || '保存失败' };
    }
  },

  async getUserTemplates() {
    try {
      const db = await openDatabase();
      const items = await new Promise<any[]>((resolve, reject) => {
        const tx = db.transaction(STORE_TEMPLATES, 'readonly');
        const req = tx.objectStore(STORE_TEMPLATES).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return items.map((item) => ({ name: item.name, data: item.data }));
    } catch (err) {
      console.error('IndexedDB 读取模板失败:', err);
      return [];
    }
  },

  async deleteUserTemplate(templateName: string) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_TEMPLATES, 'readwrite');
        tx.objectStore(STORE_TEMPLATES).delete(templateName);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || '删除失败' };
    }
  },

  async renameUserTemplate(oldName: string, newName: string) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_TEMPLATES, 'readwrite');
        const store = tx.objectStore(STORE_TEMPLATES);
        const getReq = store.get(oldName);
        getReq.onsuccess = () => {
          const existing = getReq.result;
          if (!existing) {
            reject(new Error('原文件不存在'));
            return;
          }
          const checkReq = store.get(newName);
          checkReq.onsuccess = () => {
            if (checkReq.result && oldName !== newName) {
              reject(new Error('目标文件名已存在'));
              return;
            }
            store.delete(oldName);
            store.put({
              name: newName,
              data: existing.data,
              updatedAt: Date.now(),
            });
          };
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || '重命名失败' };
    }
  },

  async exportTemplate(defaultName: string, dataStr: string) {
    try {
      const filename = `${defaultName || 'template'}.POSTER`;
      const file = new File([dataStr], filename, { type: 'application/json' });
      await shareOrDownloadFile(file, filename);
      return { success: true };
    } catch (err: any) {
      if (err?.name === 'AbortError') return { success: false };
      return { success: false, error: err?.message || '导出失败' };
    }
  },

  async exportImage(defaultName: string, base64Data: string) {
    try {
      const filename = `${defaultName || 'poster'}.png`;
      const blob = dataUrlToBlob(base64Data);
      const file = new File([blob], filename, { type: 'image/png' });
      await shareOrDownloadFile(file, filename);
      return { success: true };
    } catch (err: any) {
      if (err?.name === 'AbortError') return { success: false };
      return { success: false, error: err?.message || '导出失败' };
    }
  },

  async importTemplate() {
    const file = await pickFile('.poster,.POSTER,.json,application/json');
    if (!file) return null;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const name = file.name.replace(/\.(poster|json)$/i, '');
      return { name, data };
    } catch (err) {
      console.error('解析导入模板失败:', err);
      return null;
    }
  },

  async getMacFonts() {
    return IOS_AND_WEB_FONTS;
  },

  async saveLastState(dataStr: string) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_STATE, 'readwrite');
        tx.objectStore(STORE_STATE).put({ key: 'last_state', value: dataStr });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.error('保存工作区草稿失败:', err);
    }
  },

  async getLastState() {
    try {
      const db = await openDatabase();
      const result = await new Promise<any>((resolve, reject) => {
        const tx = db.transaction(STORE_STATE, 'readonly');
        const req = tx.objectStore(STORE_STATE).get('last_state');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      return result?.value || null;
    } catch (err) {
      console.error('读取工作区草稿失败:', err);
      return null;
    }
  },
};

export function getPlatformAPI(): PlatformAPI {
  const electronAPI = (window as any).electronAPI as PlatformAPI | undefined;
  return electronAPI || webPlatformAPI;
}
