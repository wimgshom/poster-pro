import React, { useState, useEffect } from 'react';
import { PRESET_TEMPLATES, PosterTemplate } from '../templates';
import { getPlatformAPI } from '../utils/platformAPI';

interface SidebarProps {
  onSelectTemplate: (template: PosterTemplate) => void;
  onAddText: () => void;
  onAddImage: (base64Data: string) => void;
  currentCanvasJSON: () => any;
  onLoadCustomJSON: (json: any, name: string) => void;
  onNewCanvas: () => void;
  userTemplates: { name: string; data: any }[];
  onRefreshTemplates: () => Promise<void>;
  onRenameProject?: (oldName: string, newName: string) => Promise<boolean>;
  onDeleteProject?: (name: string) => Promise<boolean>;
  currentTemplateName: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  onSelectTemplate,
  onAddText,
  onAddImage,
  currentCanvasJSON,
  onLoadCustomJSON,
  onNewCanvas,
  userTemplates,
  onRefreshTemplates,
  onRenameProject,
  onDeleteProject,
  currentTemplateName,
}) => {
  const [activeTab, setActiveTab] = useState<'templates' | 'assets' | 'my-templates'>('templates');
  const [newTemplateName, setNewTemplateName] = useState('');
  const [loading, setLoading] = useState(false);
  const [renamingName, setRenamingName] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const handleRenameSubmit = async (oldName: string) => {
    if (!renameValue.trim()) {
      alert('名称不能为空');
      return;
    }
    if (onRenameProject) {
      const success = await onRenameProject(oldName, renameValue.trim());
      if (success) {
        setRenamingName(null);
      }
    }
  };

  const handleDeleteProjectLocal = async (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDeleteProject) {
      await onDeleteProject(name);
    }
  };

  const platformAPI = getPlatformAPI();

  useEffect(() => {
    onRefreshTemplates();
  }, []);

  const handleImageUpload = async () => {
    try {
      const base64 = await platformAPI.selectLocalImage();
      if (base64) {
        onAddImage(base64);
      }
    } catch (err) {
      console.error('上传图片失败:', err);
    }
  };

  const handleSaveTemplate = async () => {
    if (!newTemplateName.trim()) {
      alert('请输入文件名称');
      return;
    }
    const json = currentCanvasJSON();
    if (!json) {
      alert('画布为空，无法保存');
      return;
    }

    setLoading(true);
    try {
      const res = await platformAPI.saveUserTemplate(newTemplateName, JSON.stringify(json));
      if (res.success) {
        setNewTemplateName('');
        await onRefreshTemplates();
        alert('文件已成功保存到本地！');
      } else {
        alert('保存失败: ' + res.error);
      }
    } catch (err: any) {
      alert('调用保存API失败: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTemplate = async (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`确定要删除文件 "${name}" 吗？`)) return;

    try {
      const res = await platformAPI.deleteUserTemplate(name);
      if (res.success) {
        await onRefreshTemplates();
      } else {
        alert('删除失败: ' + res.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportTemplate = async (name: string, data: any, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await platformAPI.exportTemplate(name, JSON.stringify(data));
      if (res.success) {
        // 成功
      } else if (res.error) {
        alert('导出失败: ' + res.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleImportTemplate = async () => {
    try {
      const res = await platformAPI.importTemplate();
      if (res) {
        onLoadCustomJSON(res.data, res.name);
        await platformAPI.saveUserTemplate(res.name, JSON.stringify(res.data));
        await onRefreshTemplates();
        alert(`成功导入文件 "${res.name}"！`);
      }
    } catch (err) {
      console.error('导入失败:', err);
    }
  };

  return (
    <div className="w-full min-[680px]:w-72 lg:w-80 xl:w-96 h-full glass-panel flex flex-col min-[680px]:border-r border-white/5 relative z-10 select-none shadow-2xl">
      {/* 软件标题区域 (小屏隐藏以节省空间) */}
      <div className="hidden lg:flex p-4 xl:p-6 pb-4 xl:pb-5 border-b border-white/5 items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
          {/* Logo SVG */}
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <div>
          <h1 className="font-bold text-base font-sans tracking-wide text-slate-100">
            PosterPro
          </h1>
          <p className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase">海报视觉排版工具</p>
        </div>
      </div>

      {/* Tabs 选择器 */}
      <div className="flex px-4 pt-3 border-b border-white/5 text-xs font-semibold tracking-wider uppercase">
        <button
          onClick={() => setActiveTab('templates')}
          className={`flex-1 py-3 text-center transition-all border-b-2 relative ${
            activeTab === 'templates'
              ? 'border-sky-500 text-sky-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          系统模板
        </button>
        <button
          onClick={() => setActiveTab('assets')}
          className={`flex-1 py-3 text-center transition-all border-b-2 relative ${
            activeTab === 'assets'
              ? 'border-sky-500 text-sky-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          添加素材
        </button>
        <button
          onClick={() => setActiveTab('my-templates')}
          className={`flex-1 py-3 text-center transition-all border-b-2 relative ${
            activeTab === 'my-templates'
              ? 'border-sky-500 text-sky-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          我的文件
        </button>
      </div>

      {/* Tab 内容区 */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Tab 1: 系统内置模板 */}
        {activeTab === 'templates' && (
          <div className="space-y-3">
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">选择排版起点</p>
            {PRESET_TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.id}
                onClick={() => onSelectTemplate(tmpl)}
                className="w-full text-left p-4 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-white/10 transition-all flex flex-col gap-1.5 group shadow-sm"
              >
                <span className="font-bold text-sm text-slate-200 group-hover:text-sky-400 transition-colors">
                  {tmpl.name}
                </span>
                <span className="text-xs text-slate-500 leading-relaxed font-medium">{tmpl.description}</span>
              </button>
            ))}
          </div>
        )}

        {/* Tab 2: 添加文字/图片素材 */}
        {activeTab === 'assets' && (
          <div className="space-y-5">
            <div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1 pb-3">添加文本</p>
              <button
                onClick={onAddText}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold text-sm transition-all shadow-md shadow-sky-500/10 flex items-center justify-center gap-2 group"
              >
                {/* SVG Add */}
                <svg className="w-4 h-4 text-white group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                </svg>
                新增文本框
              </button>
            </div>

            <div className="pt-4 border-t border-white/5">
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1 pb-3">图片上传</p>
              <button
                onClick={handleImageUpload}
                className="w-full py-9 px-4 rounded-2xl border border-dashed border-white/10 hover:border-sky-500/50 bg-white/[0.01] hover:bg-sky-500/[0.03] transition-all flex flex-col items-center justify-center gap-3 group shadow-inner"
              >
                {/* SVG Image */}
                <div className="w-12 h-12 rounded-full bg-slate-800/40 border border-white/5 flex items-center justify-center text-slate-400 group-hover:scale-105 group-hover:bg-sky-500/10 group-hover:text-sky-400 group-hover:border-sky-500/20 transition-all">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="text-center">
                  <span className="font-bold text-sm text-slate-300 group-hover:text-sky-400 transition-colors block">
                    上传本地图片
                  </span>
                  <span className="text-[10px] text-slate-500 font-semibold mt-1 block">支持 PNG, JPG, WEBP</span>
                </div>
              </button>
            </div>

            <div className="pt-4 border-t border-white/5">
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1 pb-3">新建项目</p>
              <button
                onClick={onNewCanvas}
                className="w-full py-3 px-4 rounded-xl border border-white/10 hover:border-white/20 hover:bg-white/[0.02] text-slate-300 hover:text-slate-100 font-bold text-sm transition-all flex items-center justify-center gap-2 group shadow-sm active:scale-95"
              >
                {/* SVG FilePlus */}
                <svg className="w-4 h-4 text-slate-400 group-hover:text-sky-400 group-hover:scale-110 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                创建空白画布
              </button>

              {/* 新建项目下方的项目文件列表 */}
              <div className="mt-4 space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                {userTemplates.map((ut) => {
                  const isActive = currentTemplateName === ut.name;
                  return (
                    <div
                      key={ut.name}
                      onClick={() => onLoadCustomJSON(ut.data, ut.name)}
                      className={`group flex items-center justify-between py-2 px-3 rounded-xl cursor-pointer transition-all border ${
                        isActive
                          ? 'bg-sky-500/10 text-sky-400 border-sky-500/20 shadow-md shadow-sky-500/5'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.02] border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2 overflow-hidden flex-1">
                        <span className={`text-sm flex-shrink-0 ${isActive ? 'text-sky-400 font-bold' : 'text-slate-600'}`}>•</span>
                        {renamingName === ut.name ? (
                          <input
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => handleRenameSubmit(ut.name)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleRenameSubmit(ut.name);
                              if (e.key === 'Escape') setRenamingName(null);
                            }}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                            className="bg-[#12141a] border border-sky-500/50 rounded-lg px-2 py-1 text-xs text-slate-200 w-full focus:outline-none focus:ring-1 focus:ring-sky-500/50"
                          />
                        ) : (
                          <span className={`text-xs truncate ${isActive ? 'font-bold' : 'font-medium'}`}>
                            {ut.name}.POSTER
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity ml-2 flex-shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setRenamingName(ut.name);
                            setRenameValue(ut.name);
                          }}
                          className="p-1 hover:bg-white/10 rounded-lg text-slate-400 hover:text-slate-200 transition-colors"
                          title="重命名"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 00-2 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={(e) => handleDeleteProjectLocal(ut.name, e)}
                          className="p-1 hover:bg-red-500/25 rounded-lg text-slate-400 hover:text-red-400 transition-colors"
                          title="删除"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: 自定义模板导入导出与保存 */}
        {activeTab === 'my-templates' && (
          <div className="space-y-5">
            {/* 保存当前设计区域 */}
            <div className="p-4 rounded-2xl bg-white/[0.01] border border-white/5 space-y-3 shadow-inner">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">保存当前海报为文件</p>
              <input
                type="text"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                placeholder="输入文件名称..."
                className="w-full bg-[#12141a] border border-white/5 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:border-sky-500/50 focus:bg-[#0f1116] transition-colors"
              />
              <button
                onClick={handleSaveTemplate}
                disabled={loading}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-md shadow-indigo-600/10"
              >
                {/* SVG Save */}
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                {loading ? '正在保存...' : '保存本地文件'}
              </button>
            </div>

            {/* 导入外部文件 */}
            <div>
              <button
                onClick={handleImportTemplate}
                className="w-full py-2.5 border border-white/10 hover:border-white/20 hover:bg-white/[0.02] text-slate-300 hover:text-slate-100 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
              >
                {/* SVG Import */}
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                导入外部文件 (.poster)
              </button>
            </div>

            {/* 本地保存的文件列表 */}
            <div className="space-y-3 pt-3 border-t border-white/5">
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">我的本地文件</p>
              {userTemplates.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-600 font-semibold bg-white/[0.01] rounded-2xl border border-white/[0.03] border-dashed">暂无自定义文件</div>
              ) : (
                <div className="space-y-2.5">
                  {userTemplates.map((ut) => (
                    <div
                      key={ut.name}
                      onClick={() => onLoadCustomJSON(ut.data, ut.name)}
                      className="w-full p-4 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 hover:border-white/10 transition-all flex items-center justify-between group cursor-pointer shadow-sm"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="font-bold text-sm text-slate-300 group-hover:text-indigo-400 transition-colors">
                          {ut.name}
                        </span>
                        <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                          图层数量: {ut.data.layers?.length || 0}
                        </span>
                      </div>
                      <div className="flex gap-1.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleExportTemplate(ut.name, ut.data, e)}
                          title="分享文件"
                          className="p-1.5 bg-slate-800/60 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-slate-200 transition-colors border border-white/5"
                        >
                          {/* SVG Export */}
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                        </button>
                        <button
                          onClick={(e) => handleDeleteTemplate(ut.name, e)}
                          title="删除文件"
                          className="p-1.5 bg-red-950/40 hover:bg-red-900/40 rounded-lg text-slate-400 hover:text-red-400 transition-colors border border-red-900/10"
                        >
                          {/* SVG Trash */}
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
