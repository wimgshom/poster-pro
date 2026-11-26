import React, { useRef, useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { CanvasEditor, CanvasEditorRef } from './components/CanvasEditor';
import { ControlPanel } from './components/ControlPanel';
import { PRESET_TEMPLATES, PosterTemplate } from './templates';
import { getPlatformAPI } from './utils/platformAPI';
import type { fabric } from 'fabric';

export const App: React.FC = () => {
  const canvasRef = useRef<CanvasEditorRef>(null);
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [currentTemplateName, setCurrentTemplateName] = useState('未命名海报');
  const [mobileSheet, setMobileSheet] = useState<'none' | 'sidebar' | 'controls'>('none');
  const [showInstallHint, setShowInstallHint] = useState(false);
  const isElectron = typeof window !== 'undefined' && Boolean((window as any).electronAPI);

  useEffect(() => {
    if (isElectron) return;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    const isDismissed = sessionStorage.getItem('pwa_hint_dismissed') === '1';
    if (!isStandalone && !isDismissed) {
      setShowInstallHint(true);
    }
  }, [isElectron]);
  const currentTemplateNameRef = useRef(currentTemplateName);
  useEffect(() => {
    currentTemplateNameRef.current = currentTemplateName;
  }, [currentTemplateName]);

  const [layers, setLayers] = useState<{ id: string; type: string; name: string; isActive: boolean }[]>([]);
  const layersRef = useRef(layers);
  useEffect(() => {
    layersRef.current = layers;
  }, [layers]);

  const [canvasWidth, setCanvasWidth] = useState(800);
  const [canvasHeight, setCanvasHeight] = useState(1200);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [userTemplates, setUserTemplates] = useState<{ name: string; data: any }[]>([]);

  const fetchUserTemplates = async () => {
    try {
      const list = await platformAPI.getUserTemplates();
      setUserTemplates(list || []);
    } catch (err) {
      console.error('获取自定义模板失败:', err);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const syncCanvasSize = () => {
    if (canvasRef.current) {
      const size = canvasRef.current.getCanvasSize();
      setCanvasWidth(size.width);
      setCanvasHeight(size.height);
    }
  };

  const handleUpdateCanvasSize = (width: number, height: number) => {
    setCanvasWidth(width);
    setCanvasHeight(height);
    canvasRef.current?.updateCanvasSize(width, height);
  };
  
  // 防止在初始化加载时触发自动保存覆盖空白
  const isInitializedRef = useRef<boolean>(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLoadingRef = useRef<boolean>(false);

  const platformAPI = getPlatformAPI();

  const userTemplatesRef = useRef(userTemplates);
  useEffect(() => {
    userTemplatesRef.current = userTemplates;
  }, [userTemplates]);

  // 辅助函数：获取下一个可用的唯一序列项目名称
  const getNextAvailableName = (baseName: string) => {
    let newName = baseName;
    let counter = 1;
    const existingNames = userTemplatesRef.current.map((ut) => ut.name);
    while (existingNames.includes(newName)) {
      counter++;
      newName = `${baseName}${counter}`;
    }
    return newName;
  };

  // 1. 初始化时尝试读取上次的状态，若无则加载默认第一个海报模板
  useEffect(() => {
    const initializeApp = async () => {
      isLoadingRef.current = true;
      // 稍微延时以确保 Fabric 画布初始化完成
      await new Promise((resolve) => setTimeout(resolve, 150));
      await fetchUserTemplates();

      try {
        const lastState = await platformAPI.getLastState();
        if (lastState) {
          const parsed = JSON.parse(lastState);
          if (canvasRef.current && parsed) {
            let canvasJSON = parsed;
            let name = '恢复的草稿';
            if (parsed.canvasJSON) {
              canvasJSON = parsed.canvasJSON;
              name = parsed.canvasName || '恢复的草稿';
            }
            await canvasRef.current.loadCanvasFromJSON(canvasJSON);
            setCurrentTemplateName(name);
            syncLayers();
            syncCanvasSize();
            isInitializedRef.current = true;
            setTimeout(() => {
              isLoadingRef.current = false;
            }, 200);
            return;
          }
        }
      } catch (err) {
        console.error('恢复历史工作区失败:', err);
      }

      // 回退到加载默认模板
      if (PRESET_TEMPLATES.length > 0) {
        await handleSelectTemplate(PRESET_TEMPLATES[0]);
      }
      isInitializedRef.current = true;
      setTimeout(() => {
        isLoadingRef.current = false;
      }, 200);
    };

    initializeApp();

    // 全局按键拦截监听 (⌘Z / ⌘⇧Z)
    window.addEventListener('keydown', handleGlobalKeyDown);

    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  // 2. 全局键盘快捷键拦截
  const handleGlobalKeyDown = (e: KeyboardEvent) => {
    // 若焦点在 textarea 或 input 输入框内，则不拦截，由浏览器默认撤销处理
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
      return;
    }

    const isCmdOrCtrl = e.metaKey || e.ctrlKey;
    if (isCmdOrCtrl && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        // ⌘⇧Z / Ctrl+Shift+Z => Redo 重做
        canvasRef.current?.redo();
      } else {
        // ⌘Z / Ctrl+Z => Undo 撤销
        canvasRef.current?.undo();
      }
    }

    // ⌘A 全选
    if (isCmdOrCtrl && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      canvasRef.current?.selectAll();
    }

    // ⌘S 手动保存项目
    if (isCmdOrCtrl && e.key.toLowerCase() === 's') {
      e.preventDefault();
      handleManualSave();
    }

    // Delete / Backspace 删除选中元素
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      canvasRef.current?.deleteSelected();
    }
  };

  // 3. 选择并应用模板 (作为草稿预览，不立即在本地创建项目文件)
  const handleSelectTemplate = async (template: PosterTemplate) => {
    if (canvasRef.current) {
      isLoadingRef.current = true;
      await canvasRef.current.loadTemplate(template);
      setCurrentTemplateName(template.name.split(' (')[0]);
      syncLayers();
      syncCanvasSize();
      setTimeout(() => {
        isLoadingRef.current = false;
      }, 200);
    }
  };

  // 4. 画布事件回调：选中图层变化
  const handleObjectSelected = (obj: fabric.Object | null) => {
    setSelectedObject(obj);
    syncLayers();
  };

  // 5. 同步图层面板列表
  const syncLayers = () => {
    if (canvasRef.current) {
      const list = canvasRef.current.getLayersList();
      setLayers(list);
    }
  };

  // 6. 画布修改时的防抖自动保存 (自动晋升为全新的本地项目文件，同步写入)
  const handleCanvasUpdated = () => {
    syncLayers();

    if (!isInitializedRef.current || isLoadingRef.current) return;

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    
    saveTimerRef.current = setTimeout(async () => {
      const json = canvasRef.current?.getCanvasJSON();
      if (json) {
        let activeName = currentTemplateNameRef.current;

        // 判断当前项目是否是系统预置模板或临时名称
        const isPreset = PRESET_TEMPLATES.some(
          (p) => p.name.split(' (')[0] === activeName
        );
        const isTemporary = activeName === '恢复的草稿' || activeName === '未命名海报' || !activeName.trim();

        if (isPreset || isTemporary) {
          const baseName = isPreset ? `${activeName} 设计` : '未命名文件';
          activeName = getNextAvailableName(baseName);
          setCurrentTemplateName(activeName);
        }

        // A. 自动更新覆盖物理项目文件
        await platformAPI.saveUserTemplate(activeName, JSON.stringify(json));

        // B. 自动保存草稿以供冷启动恢复
        const lastStateData = {
          canvasName: activeName,
          canvasJSON: json
        };
        await platformAPI.saveLastState(JSON.stringify(lastStateData));

        // 刷新项目列表
        await fetchUserTemplates();
      }
    }, 1500); // 1.5 秒无修改自动写盘持久化
  };

  // 7. 导出高清 PNG 图片
  const handleExportPNG = async () => {
    if (!canvasRef.current) return;
    try {
      const base64 = canvasRef.current.exportToPNG();
      if (base64) {
        const res = await platformAPI.exportImage(currentTemplateName, base64);
        if (res.success) {
          showToast('导出成功！');
        } else if (res.error) {
          alert('导出图片失败: ' + res.error);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 8. 图层元素选择联动
  const handleSelectLayer = (id: string) => {
    canvasRef.current?.selectObjectById(id);
  };

  // 8.5. 获取当前画布 JSON 表达（用于侧边栏保存模板）
  const handleGetCurrentJSON = () => {
    return canvasRef.current?.getCanvasJSON();
  };

  // 8.6. 从自定义 JSON 加载画布
  const handleLoadCustomJSON = async (json: any, name: string) => {
    if (canvasRef.current) {
      isLoadingRef.current = true;
      await canvasRef.current.loadCanvasFromJSON(json);
      setCurrentTemplateName(name);
      syncLayers();
      syncCanvasSize();
      showToast(`已加载项目 "${name}"`);
      setTimeout(() => {
        isLoadingRef.current = false;
      }, 200);
    }
  };

  // 8.7. 更新选中的文本属性
  const handleUpdateTextAttribute = (key: string, value: any) => {
    canvasRef.current?.updateTextAttribute(key, value);
    handleCanvasUpdated();
  };

  // 8.8. 删除选中的图层
  const handleDeleteSelected = () => {
    canvasRef.current?.deleteSelected();
    handleCanvasUpdated();
  };

  // 8.9. 图层前移
  const handleBringForward = () => {
    canvasRef.current?.bringForward();
    handleCanvasUpdated();
  };

  // 8.10. 图层后移
  const handleSendBackwards = () => {
    canvasRef.current?.sendBackwards();
    handleCanvasUpdated();
  };

  // 9. 上传图片 (作为新图层置入，不改变画布比例)
  const handleAddImage = (base64: string) => {
    if (canvasRef.current) {
      canvasRef.current.addImage(base64);
      handleCanvasUpdated();
      showToast('已添加新图片图层！');
    }
  };

  // 10. 手动保存工作区状态 (⌘S)
  const handleManualSave = async () => {
    if (!canvasRef.current) return;
    const json = canvasRef.current.getCanvasJSON();
    if (json) {
      let activeName = currentTemplateNameRef.current;

      const isPreset = PRESET_TEMPLATES.some(
        (p) => p.name.split(' (')[0] === activeName
      );
      const isTemporary = activeName === '恢复的草稿' || activeName === '未命名海报' || !activeName.trim();

      if (isPreset || isTemporary) {
        const baseName = isPreset ? `${activeName} 设计` : '未命名文件';
        activeName = getNextAvailableName(baseName);
        setCurrentTemplateName(activeName);
      }

      await platformAPI.saveUserTemplate(activeName, JSON.stringify(json));
      
      const lastStateData = {
        canvasName: activeName,
        canvasJSON: json
      };
      await platformAPI.saveLastState(JSON.stringify(lastStateData));
      
      await fetchUserTemplates();
      showToast(`项目 "${activeName}" 已手动保存！`);
    }
  };

  // 11. 创建新建空白画布并重置 (新建画布默认自动保存为新项目)
  const handleNewCanvas = async () => {
    if (!confirm('确定要新建海报项目吗？当前未保存的修改将被清空。')) return;

    const newName = getNextAvailableName('未命名文件');

    const emptyTemplate = {
      id: 'empty-canvas',
      name: newName,
      description: '自定义尺寸空白画布',
      canvas: {
        width: 800,
        height: 1200,
        backgroundColor: '#12141a',
      },
      layers: []
    };

    if (canvasRef.current) {
      isLoadingRef.current = true;
      await canvasRef.current.loadTemplate(emptyTemplate);
      setCurrentTemplateName(newName);
      syncLayers();
      syncCanvasSize();

      // 1. 立即保存为新文件到本地项目目录
      const json = canvasRef.current.getCanvasJSON();
      if (json) {
        await platformAPI.saveUserTemplate(newName, JSON.stringify(json));
        
        const lastStateData = {
          canvasName: newName,
          canvasJSON: json
        };
        await platformAPI.saveLastState(JSON.stringify(lastStateData));
      }
      
      // 2. 刷新项目文件列表
      await fetchUserTemplates();
      setMobileSheet('none');
      showToast(`新建项目 "${newName}" 已生成！`);
      setTimeout(() => {
        isLoadingRef.current = false;
      }, 200);
    }
  };

  // 12. 重命名本地项目文件
  const handleRenameProject = async (oldName: string, newName: string): Promise<boolean> => {
    const cleanNewName = newName.trim();
    if (!cleanNewName) {
      showToast('项目名称不能为空');
      return false;
    }
    if (cleanNewName === oldName) return true;

    try {
      const res = await platformAPI.renameUserTemplate(oldName, cleanNewName);
      if (res.success) {
        if (currentTemplateNameRef.current === oldName) {
          setCurrentTemplateName(cleanNewName);
          
          const json = canvasRef.current?.getCanvasJSON();
          if (json) {
            const lastStateData = {
              canvasName: cleanNewName,
              canvasJSON: json
            };
            await platformAPI.saveLastState(JSON.stringify(lastStateData));
          }
        }
        await fetchUserTemplates();
        showToast(`项目已重命名为 "${cleanNewName}"`);
        return true;
      } else {
        showToast(`重命名失败: ${res.error}`);
        return false;
      }
    } catch (err: any) {
      showToast(`重命名失败: ${err.message}`);
      return false;
    }
  };

  // 13. 删除本地项目文件
  const handleDeleteProject = async (name: string): Promise<boolean> => {
    if (!confirm(`确定要删除项目 "${name}" 吗？`)) return false;

    try {
      const res = await platformAPI.deleteUserTemplate(name);
      if (res.success) {
        if (currentTemplateNameRef.current === name) {
          if (PRESET_TEMPLATES.length > 0) {
            await handleSelectTemplate(PRESET_TEMPLATES[0]);
          } else {
            setCurrentTemplateName('未命名设计');
            canvasRef.current?.loadTemplate({
              id: 'empty',
              name: '未命名设计',
              description: '',
              canvas: { width: 800, height: 1200, backgroundColor: '#12141a' },
              layers: []
            });
          }
        }
        await fetchUserTemplates();
        showToast(`项目 "${name}" 已删除`);
        return true;
      } else {
        showToast(`删除失败: ${res.error}`);
        return false;
      }
    } catch (err: any) {
      showToast(`删除失败: ${err.message}`);
      return false;
    }
  };

  // 移动端快捷选择图片
  const handleMobilePickImage = async () => {
    try {
      const base64 = await platformAPI.selectLocalImage();
      if (base64) {
        handleAddImage(base64);
        setMobileSheet('none');
      }
    } catch (err) {
      console.error('选择图片失败:', err);
    }
  };

  return (
    <div className="w-full h-[100dvh] flex flex-col overflow-hidden bg-[#0c0e12] relative">
      {/* 消息提示框 */}
      {toastMessage && (
        <div className="fixed top-[calc(3.5rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-xl bg-slate-900/90 text-sky-400 font-bold border border-sky-500/25 shadow-2xl shadow-sky-500/10 backdrop-blur-xl z-50 text-xs tracking-wider select-none transition-all flex items-center gap-2 whitespace-nowrap">
          <svg className="w-4 h-4 text-sky-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
          {toastMessage}
        </div>
      )}
      {/* 仅在网页浏览器打开（非主屏幕 Standalone、非 Electron）时显示添加主屏幕引导 */}
      {showInstallHint && (
        <div className="shrink-0 bg-sky-500/15 border-b border-sky-500/25 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] text-sky-200 z-40">
          <span className="truncate">
            iPhone Safari 点「分享 → 添加到主屏幕」，即可无地址栏全屏运行
          </span>
          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem('pwa_hint_dismissed', '1');
              setShowInstallHint(false);
            }}
            className="shrink-0 px-2 py-0.5 rounded bg-white/10 text-sky-300 font-bold touch-manipulation"
          >
            知道了
          </button>
        </div>
      )}
      {/* 顶部标题栏 & 快捷工具栏 (紧凑轻量，Electron 保留红绿灯留白 + iPhone 安全区自适应) */}
      <header 
        className={`shrink-0 min-h-11 xl:h-12 pt-[env(safe-area-inset-top)] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:px-5 ${isElectron ? 'xl:pl-24' : ''} w-full flex items-center justify-between border-b border-white/5 bg-[#141720]/80 backdrop-blur-xl z-30 select-none shadow-sm touch-manipulation`}
        style={isElectron ? ({ WebkitAppRegion: 'drag' } as React.CSSProperties) : undefined}
      >
        {/* 当前海报名称 */}
        <div className="flex items-center gap-1.5 lg:gap-2 min-w-0" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <span className="hidden lg:inline text-slate-500 text-[11px] font-semibold uppercase tracking-wider">当前设计</span>
          <input
            type="text"
            value={currentTemplateName}
            onChange={(e) => setCurrentTemplateName(e.target.value)}
            className="bg-transparent border-0 border-b border-transparent hover:border-white/10 focus:border-sky-500/50 px-1.5 py-0.5 text-xs font-bold text-slate-200 w-32 sm:w-44 xl:w-48 truncate transition-all rounded-lg"
          />
        </div>

        {/* 顶部右侧：触控撤销重做 + 导出图片按钮 */}
        <div className="flex items-center gap-1.5 lg:gap-2.5" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <div className="flex xl:hidden items-center gap-1 mr-0.5">
            <button
              type="button"
              onClick={() => canvasRef.current?.undo()}
              title="撤销"
              className="w-7 h-7 rounded-lg bg-white/[0.04] text-slate-300 flex items-center justify-center active:scale-95 touch-manipulation"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => canvasRef.current?.redo()}
              title="重做"
              className="w-7 h-7 rounded-lg bg-white/[0.04] text-slate-300 flex items-center justify-center active:scale-95 touch-manipulation"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            onClick={handleExportPNG}
            className="h-7 xl:h-8 px-3 xl:px-4 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-[11px] font-bold tracking-wide transition-all shadow-md shadow-sky-500/10 flex items-center gap-1.5 active:scale-95 whitespace-nowrap touch-manipulation"
          >
            {/* SVG Export PNG */}
            <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <span className="hidden sm:inline">导出高清 PNG</span>
            <span className="sm:hidden">导出</span>
          </button>
        </div>
      </header>

      {/* 主应用面板区 (680px以上含iPhone Duo展开态显示左中右三栏；外屏窄屏显示画布+底部抽屉) */}
      <div className="flex-1 min-h-0 flex overflow-hidden w-full relative">
        {/* 左侧侧边栏 (680px+) */}
        <div className="hidden min-[680px]:flex h-full shrink-0">
          <Sidebar
            onSelectTemplate={handleSelectTemplate}
            onAddText={() => canvasRef.current?.addText()}
            onAddImage={handleAddImage}
            currentCanvasJSON={handleGetCurrentJSON}
            onLoadCustomJSON={handleLoadCustomJSON}
            onNewCanvas={handleNewCanvas}
            userTemplates={userTemplates}
            onRefreshTemplates={fetchUserTemplates}
            onRenameProject={handleRenameProject}
            onDeleteProject={handleDeleteProject}
            currentTemplateName={currentTemplateName}
          />
        </div>

        {/* 中间画布区 */}
        <main className="flex-1 min-w-0 min-h-0 h-full p-3 lg:p-6 xl:p-8 bg-[#0a0c10] flex items-center justify-center relative shadow-inner overflow-hidden">
          <CanvasEditor
            ref={canvasRef}
            onObjectSelected={handleObjectSelected}
            onCanvasUpdated={handleCanvasUpdated}
          />
        </main>

        {/* 右侧属性调节面板与图层列表 (680px+) */}
        <div className="hidden min-[680px]:flex h-full shrink-0">
          <ControlPanel
            selectedObject={selectedObject}
            onUpdateTextAttribute={handleUpdateTextAttribute}
            onDeleteSelected={handleDeleteSelected}
            onBringForward={handleBringForward}
            onSendBackwards={handleSendBackwards}
            layers={layers}
            onSelectLayer={handleSelectLayer}
            canvasWidth={canvasWidth}
            canvasHeight={canvasHeight}
            onUpdateCanvasSize={handleUpdateCanvasSize}
            onDeselectObject={() => canvasRef.current?.deselectAll()}
          />
        </div>

        {/* 窄屏外屏弹出抽屉遮罩 & 面板 (<680px) */}
        {mobileSheet !== 'none' && (
          <>
            <div
              onClick={() => setMobileSheet('none')}
              className="min-[680px]:hidden fixed inset-0 bg-black/50 backdrop-blur-xs z-30"
            />
            <div className="min-[680px]:hidden fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] h-[62dvh] bg-[#141720] border-t border-white/10 rounded-t-3xl z-40 flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between px-5 py-2.5 border-b border-white/5 bg-[#181c26]">
                <div className="w-10 h-1 rounded-full bg-white/15 mx-auto absolute left-1/2 -translate-x-1/2 top-2" />
                <span className="text-xs font-bold text-slate-300 tracking-wider uppercase pt-1">
                  {mobileSheet === 'sidebar' ? '模板与文件' : '属性与图层'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileSheet('none')}
                  className="text-xs font-bold text-sky-400 px-2 py-1 rounded-lg active:bg-white/5 touch-manipulation"
                >
                  完成
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                {mobileSheet === 'sidebar' ? (
                  <Sidebar
                    onSelectTemplate={(tpl) => {
                      handleSelectTemplate(tpl);
                      setMobileSheet('none');
                    }}
                    onAddText={() => {
                      canvasRef.current?.addText();
                      setMobileSheet('none');
                    }}
                    onAddImage={(b64) => {
                      handleAddImage(b64);
                      setMobileSheet('none');
                    }}
                    currentCanvasJSON={handleGetCurrentJSON}
                    onLoadCustomJSON={(json, name) => {
                      handleLoadCustomJSON(json, name);
                      setMobileSheet('none');
                    }}
                    onNewCanvas={handleNewCanvas}
                    userTemplates={userTemplates}
                    onRefreshTemplates={fetchUserTemplates}
                    onRenameProject={handleRenameProject}
                    onDeleteProject={handleDeleteProject}
                    currentTemplateName={currentTemplateName}
                  />
                ) : (
                  <ControlPanel
                    selectedObject={selectedObject}
                    onUpdateTextAttribute={handleUpdateTextAttribute}
                    onDeleteSelected={() => {
                      handleDeleteSelected();
                      setMobileSheet('none');
                    }}
                    onBringForward={handleBringForward}
                    onSendBackwards={handleSendBackwards}
                    layers={layers}
                    onSelectLayer={handleSelectLayer}
                    canvasWidth={canvasWidth}
                    canvasHeight={canvasHeight}
                    onUpdateCanvasSize={handleUpdateCanvasSize}
                    onDeselectObject={() => canvasRef.current?.deselectAll()}
                  />
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* 窄屏外屏底部操作栏 (<680px) */}
      <nav className="min-[680px]:hidden shrink-0 w-full bg-[#141720]/95 backdrop-blur-xl border-t border-white/10 pb-[env(safe-area-inset-bottom)] z-50 touch-manipulation">
        <div className="h-16 grid grid-cols-4 items-center px-2">
          <button
            type="button"
            onClick={() => setMobileSheet(mobileSheet === 'sidebar' ? 'none' : 'sidebar')}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors touch-manipulation ${
              mobileSheet === 'sidebar' ? 'text-sky-400 bg-sky-500/10' : 'text-slate-400'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
            </svg>
            <span className="text-[10px] font-bold">模板/文件</span>
          </button>

          <button
            type="button"
            onClick={() => {
              canvasRef.current?.addText();
              setMobileSheet('none');
              showToast('已添加文本图层');
            }}
            className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-slate-300 active:text-sky-400 touch-manipulation"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M12 6v14m-3 0h6" />
            </svg>
            <span className="text-[10px] font-bold">+ 文字</span>
          </button>

          <button
            type="button"
            onClick={handleMobilePickImage}
            className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-slate-300 active:text-sky-400 touch-manipulation"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-[10px] font-bold">+ 图片</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileSheet(mobileSheet === 'controls' ? 'none' : 'controls')}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors relative touch-manipulation ${
              mobileSheet === 'controls'
                ? 'text-sky-400 bg-sky-500/10'
                : selectedObject
                ? 'text-sky-300'
                : 'text-slate-400'
            }`}
          >
            {selectedObject && (
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 absolute top-1.5 right-5" />
            )}
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
            <span className="text-[10px] font-bold">属性/图层</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
