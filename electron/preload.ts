import { contextBridge, ipcRenderer } from 'electron';

// 暴露给前端的安全 API
contextBridge.exposeInMainWorld('electronAPI', {
  // 打开本地图片选择器
  selectLocalImage: () => ipcRenderer.invoke('select-local-image'),
  
  // 保存自定义模板到本地应用目录
  saveUserTemplate: (templateName: string, dataStr: string) => 
    ipcRenderer.invoke('save-user-template', templateName, dataStr),
  
  // 获取本地保存的所有自定义模板列表
  getUserTemplates: () => ipcRenderer.invoke('get-user-templates'),
  
  // 删除某个自定义模板
  deleteUserTemplate: (templateName: string) => 
    ipcRenderer.invoke('delete-user-template', templateName),
  
  // 导出模板到电脑任意位置
  exportTemplate: (defaultName: string, dataStr: string) => 
    ipcRenderer.invoke('export-template', defaultName, dataStr),
  
  // 导出高清图片到电脑任意位置
  exportImage: (defaultName: string, base64Data: string) =>
    ipcRenderer.invoke('export-image', defaultName, base64Data),
  
  // 从电脑导入外部模板文件
  importTemplate: () => ipcRenderer.invoke('import-template'),
  
  // 获取 Mac 系统字体列表
  getMacFonts: () => ipcRenderer.invoke('get-mac-fonts'),
  
  // 保存最后一次工作区状态
  saveLastState: (dataStr: string) => ipcRenderer.invoke('save-last-state', dataStr),
  
  // 获取最后一次工作区状态
  getLastState: () => ipcRenderer.invoke('get-last-state'),
  
  // 重命名自定义模板
  renameUserTemplate: (oldName: string, newName: string) =>
    ipcRenderer.invoke('rename-user-template', oldName, newName),
});
