import { app, BrowserWindow, ipcMain, dialog, protocol, net } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { exec } from 'child_process';

// 1. 注册自定义 app 协议特权（必须在 app.whenReady 前调用）
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);

let mainWindow: BrowserWindow | null = null;

// 创建应用主窗口
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    titleBarStyle: 'hiddenInset', // 优雅的 macOS 融合标题栏
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // 判断是否为开发环境
  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    // 使用自定义 app:// 协议加载本地 index.html，让 Chromium 允许加载本地 ES Module
    mainWindow.loadURL('app://localhost/index.html');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 简易的 MIME 类型解析器，确保打包后的静态资源返回正确的 Content-Type
function getFileMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.html': return 'text/html; charset=utf-8';
    case '.js': return 'text/javascript; charset=utf-8';
    case '.css': return 'text/css; charset=utf-8';
    case '.svg': return 'image/svg+xml; charset=utf-8';
    case '.png': return 'image/png';
    case '.jpg':
    case '.jpeg': return 'image/jpeg';
    case '.gif': return 'image/gif';
    case '.webp': return 'image/webp';
    case '.json': return 'application/json; charset=utf-8';
    default: return 'application/octet-stream';
  }
}

let hasShownError = false;

app.whenReady().then(() => {


  // 2. 注册自定义 app:// 协议的处理程序，代理到本地编译好的 dist-vite 文件夹
  protocol.handle('app', (request) => {
    let filePath = '';
    try {
      const url = new URL(request.url);
      let pathname = url.pathname;
      
      // 防御性过滤：若路径因某些主机占位而带有 /-/，自动剥离，还原真实路径
      if (pathname.startsWith('/-')) {
        pathname = pathname.substring(2);
      }
      
      const relativePath = pathname === '/' || pathname === '/index.html' ? 'index.html' : pathname;
      filePath = path.normalize(path.join(__dirname, '../dist-vite', relativePath));
      
      // 使用 Node fs 读取文件，能完美无阻碍地读取 app.asar 虚拟包内的静态资产
      if (fs.existsSync(filePath)) {
        const fileBuffer = fs.readFileSync(filePath);
        const mimeType = getFileMimeType(filePath);
        const uint8Array = new Uint8Array(fileBuffer);
        
        return new Response(uint8Array, {
          headers: {
            'content-type': mimeType,
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': '*',
            'Access-Control-Allow-Methods': '*'
          }
        });
      }
      
      // 404 弹窗告警：说明文件物理上不存在
      if (!hasShownError) {
        hasShownError = true;
        dialog.showErrorBox(
          '静态资源 404 未找到',
          `无法在本地包中加载此文件。\n` +
          `请求网址: ${request.url}\n` +
          `尝试映射至本地路径: ${filePath}\n\n` +
          `请截图此弹窗发给AI助手排查原因。`
        );
      }
      
      return new Response('File not found', { status: 404 });
    } catch (error: any) {
      console.error('app 协议读取本地文件失败:', error);
      if (!hasShownError) {
        hasShownError = true;
        dialog.showErrorBox(
          'app协议读取失败',
          `路径: ${filePath}\n` +
          `错误详情: ${error.stack}`
        );
      }
      return new Response('File not found', { status: 404 });
    }
  });

  // 确保用户模板保存目录存在
  const userTemplatesDir = path.join(app.getPath('userData'), 'user_templates');
  if (!fs.existsSync(userTemplatesDir)) {
    fs.mkdirSync(userTemplatesDir, { recursive: true });
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// === IPC 通信事件处理 ===

// 1. 选择本地图片并转为 Base64
ipcMain.handle('select-local-image', async () => {
  if (!mainWindow) return null;
  
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择图片',
    filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] }],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  const filePath = result.filePaths[0];
  try {
    const fileBuffer = fs.readFileSync(filePath);
    const mimeType = getMimeType(filePath);
    return `data:${mimeType};base64,${fileBuffer.toString('base64')}`;
  } catch (error) {
    console.error('读取图片失败:', error);
    return null;
  }
});

// Helper: 获取 MIME 类型
function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.png': return 'image/png';
    case '.gif': return 'image/gif';
    case '.webp': return 'image/webp';
    case '.jpg':
    case '.jpeg':
    default:
      return 'image/jpeg';
  }
}

// 2. 保存用户模板到本地
ipcMain.handle('save-user-template', async (_, templateName: string, dataStr: string) => {
  try {
    const userTemplatesDir = path.join(app.getPath('userData'), 'user_templates');
    const safeName = templateName.replace(/[^a-zA-Z0-9_\u4e00-\u9fa5]/g, '_');
    const filePath = path.join(userTemplatesDir, `${safeName}.json`);
    
    fs.writeFileSync(filePath, dataStr, 'utf8');
    return { success: true };
  } catch (error: any) {
    console.error('保存本地模板失败:', error);
    return { success: false, error: error.message };
  }
});

// 3. 获取本地保存的所有自定义模板列表
ipcMain.handle('get-user-templates', async () => {
  try {
    const userTemplatesDir = path.join(app.getPath('userData'), 'user_templates');
    if (!fs.existsSync(userTemplatesDir)) return [];

    const files = fs.readdirSync(userTemplatesDir);
    const templates = files
      .filter(file => file.endsWith('.json'))
      .map(file => {
        const filePath = path.join(userTemplatesDir, file);
        const fileContent = fs.readFileSync(filePath, 'utf8');
        return {
          name: path.basename(file, '.json'),
          data: JSON.parse(fileContent),
        };
      });
    return templates;
  } catch (error) {
    console.error('获取模板列表失败:', error);
    return [];
  }
});

// 4. 删除本地自定义模板
ipcMain.handle('delete-user-template', async (_, templateName: string) => {
  try {
    const userTemplatesDir = path.join(app.getPath('userData'), 'user_templates');
    const filePath = path.join(userTemplatesDir, `${templateName}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return { success: true };
    }
    return { success: false, error: '文件不存在' };
  } catch (error: any) {
    console.error('删除模板失败:', error);
    return { success: false, error: error.message };
  }
});

// 5. 导出模板到外部文件 (.poster)
ipcMain.handle('export-template', async (_, defaultName: string, dataStr: string) => {
  if (!mainWindow) return { success: false };

  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出海报模板',
    defaultPath: path.join(app.getPath('downloads'), `${defaultName}.poster`),
    filters: [{ name: 'PosterPro Template', extensions: ['poster'] }],
  });

  if (result.canceled || !result.filePath) {
    return { success: false, cancelled: true };
  }

  try {
    fs.writeFileSync(result.filePath, dataStr, 'utf8');
    return { success: true };
  } catch (error: any) {
    console.error('导出模板失败:', error);
    return { success: false, error: error.message };
  }
});

// 5.5. 导出高清海报为图片 (.png)
ipcMain.handle('export-image', async (_, defaultName: string, base64Data: string) => {
  if (!mainWindow) return { success: false };

  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出高清海报图片',
    defaultPath: path.join(app.getPath('desktop'), `${defaultName}.png`),
    filters: [{ name: 'PNG Image', extensions: ['png'] }],
  });

  if (result.canceled || !result.filePath) {
    return { success: false, cancelled: true };
  }

  try {
    const base64DataClean = base64Data.replace(/^data:image\/\w+;base64,/, '');
    fs.writeFileSync(result.filePath, Buffer.from(base64DataClean, 'base64'));
    return { success: true };
  } catch (error: any) {
    console.error('导出图片失败:', error);
    return { success: false, error: error.message };
  }
});

// 6. 从外部文件导入模板 (.poster)
ipcMain.handle('import-template', async () => {
  if (!mainWindow) return null;

  const result = await dialog.showOpenDialog(mainWindow, {
    title: '导入海报模板',
    filters: [{ name: 'PosterPro Template', extensions: ['poster'] }],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  try {
    const filePath = result.filePaths[0];
    const content = fs.readFileSync(filePath, 'utf8');
    return {
      name: path.basename(filePath, '.poster'),
      data: JSON.parse(content),
    };
  } catch (error) {
    console.error('导入模板失败:', error);
    return null;
  }
});

// 7. 获取 Mac 系统字体
ipcMain.handle('get-mac-fonts', async () => {
  const standardFonts = [
    // 经典中文字体
    'PingFang SC',
    'Hiragino Sans GB',
    'Heiti SC',
    'Songti SC',
    'Kaiti SC',
    'Yuanti SC',
    'Lantinghei SC',
    'Noto Serif SC',
    // 经典英文字体
    'Inter',
    'Outfit',
    'Futura',
    'Helvetica Neue',
    'Arial',
    'Georgia',
    'Times New Roman',
    'Courier New',
    'Baskerville',
    'Copperplate',
    'Optima'
  ];

  // 尝试在 Mac 上运行 fc-list 命令获取更多字体，如果不存在就返回常用列表
  return new Promise((resolve) => {
    exec('fc-list : family | sort -u', (error, stdout) => {
      if (error || !stdout) {
        resolve(standardFonts);
        return;
      }
      
      const systemFonts = stdout
        .split('\n')
        .map(line => {
          // 处理形如 "PingFang SC,平方-简" 的多名称，只取第一个
          const name = line.split(',')[0].trim();
          return name;
        })
        .filter(name => name.length > 0 && !name.startsWith('@')); // 过滤掉竖排字体标志 @
      
      // 合并并去重
      const allFonts = Array.from(new Set([...standardFonts, ...systemFonts]));
      resolve(allFonts);
    });
  });
});

// 8. 保存上一次的工作区状态 (Auto-save)
ipcMain.handle('save-last-state', async (_, dataStr: string) => {
  try {
    const filePath = path.join(app.getPath('userData'), 'last_active_project.json');
    fs.writeFileSync(filePath, dataStr, 'utf8');
    return { success: true };
  } catch (error: any) {
    console.error('自动保存工作区失败:', error);
    return { success: false, error: error.message };
  }
});

// 9. 获取上一次的工作区状态 (Auto-recover)
ipcMain.handle('get-last-state', async () => {
  try {
    const filePath = path.join(app.getPath('userData'), 'last_active_project.json');
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, 'utf8');
    }
    return null;
  } catch (error) {
    console.error('读取工作区状态失败:', error);
    return null;
  }
});

// 10. 重命名自定义项目文件
ipcMain.handle('rename-user-template', async (_, oldName: string, newName: string) => {
  try {
    const userTemplatesDir = path.join(app.getPath('userData'), 'user_templates');
    const oldPath = path.join(userTemplatesDir, `${oldName}.json`);
    const newPath = path.join(userTemplatesDir, `${newName}.json`);
    if (fs.existsSync(oldPath)) {
      fs.renameSync(oldPath, newPath);
      return { success: true };
    }
    return { success: false, error: '原文件不存在' };
  } catch (err: any) {
    console.error('重命名文件失败:', err);
    return { success: false, error: err.message };
  }
});

