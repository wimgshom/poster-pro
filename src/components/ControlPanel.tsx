import React, { useState, useEffect } from 'react';
import type { fabric } from 'fabric';
import { getPlatformAPI } from '../utils/platformAPI';

interface ControlPanelProps {
  selectedObject: fabric.Object | null;
  onUpdateTextAttribute: (key: string, value: any) => void;
  onDeleteSelected: () => void;
  onBringForward: () => void;
  onSendBackwards: () => void;
  // 升级新增：图层列表与点击联动
  layers: { id: string; type: string; name: string; isActive: boolean }[];
  onSelectLayer: (id: string) => void;
  canvasWidth: number;
  canvasHeight: number;
  onUpdateCanvasSize: (width: number, height: number) => void;
  onDeselectObject?: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  selectedObject,
  onUpdateTextAttribute,
  onDeleteSelected,
  onBringForward,
  onSendBackwards,
  layers,
  onSelectLayer,
  canvasWidth,
  canvasHeight,
  onUpdateCanvasSize,
  onDeselectObject,
}) => {
  const [textVal, setTextVal] = useState('');
  const [fontSize, setFontSize] = useState(48);
  const [fontFamily, setFontFamily] = useState('Inter');
  const [fillColor, setFillColor] = useState('#ffffff');
  const [fontWeight, setFontWeight] = useState('normal');
  const [fontStyle, setFontStyle] = useState<'normal' | 'italic'>('normal');
  const [charSpacing, setCharSpacing] = useState(0);
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('center');
  const [opacity, setOpacity] = useState(1);
  const [systemFonts, setSystemFonts] = useState<string[]>([]);

  // Local state for width and height input values (as strings so users can clear them and type freely)
  const [widthInput, setWidthInput] = useState(canvasWidth.toString());
  const [heightInput, setHeightInput] = useState(canvasHeight.toString());

  // Keep local state in sync when props change
  useEffect(() => {
    setWidthInput(canvasWidth.toString());
  }, [canvasWidth]);

  useEffect(() => {
    setHeightInput(canvasHeight.toString());
  }, [canvasHeight]);

  const PRESETS = [
    { name: '自定义尺寸', width: canvasWidth, height: canvasHeight },
    { name: '标准海报 (800 x 1200)', width: 800, height: 1200 },
    { name: '横向海报 (1200 x 800)', width: 1200, height: 800 },
    { name: '正方形插图 (1000 x 1000)', width: 1000, height: 1000 },
    { name: 'A4 宣传册 (794 x 1123)', width: 794, height: 1123 },
    { name: '手机壁纸 (1080 x 1920)', width: 1080, height: 1920 },
    { name: '微信封面 (900 x 383)', width: 900, height: 383 },
  ];

  const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const idx = parseInt(e.target.value);
    if (idx > 0) {
      const selected = PRESETS[idx];
      onUpdateCanvasSize(selected.width, selected.height);
    }
  };

  const platformAPI = getPlatformAPI();

  // 获取系统/可用字体
  useEffect(() => {
    const fetchFonts = async () => {
      try {
        const fonts = await platformAPI.getMacFonts();
        if (fonts && fonts.length > 0) {
          setSystemFonts(fonts);
        }
      } catch (err) {
        console.error('获取系统字体失败:', err);
      }
    };
    fetchFonts();
  }, []);

  // 状态同步
  useEffect(() => {
    if (!selectedObject) return;

    if (selectedObject.type === 'i-text') {
      const txt = selectedObject as fabric.IText;
      setTextVal(txt.text || '');
      setFontSize(txt.fontSize || 48);
      setFontFamily(txt.fontFamily || 'Inter');
      setFillColor((txt.fill as string) || '#ffffff');
      setFontWeight((txt.fontWeight as string) || 'normal');
      setFontStyle((txt.fontStyle as 'normal' | 'italic') || 'normal');
      setCharSpacing(txt.charSpacing || 0);
      setTextAlign((txt.textAlign as 'left' | 'center' | 'right') || 'center');
      setOpacity(txt.opacity !== undefined ? txt.opacity : 1);
    } else {
      setOpacity(selectedObject.opacity !== undefined ? selectedObject.opacity : 1);
    }
  }, [selectedObject]);

  const isText = selectedObject && selectedObject.type === 'i-text';

  return (
    <div className="w-full min-[680px]:w-72 lg:w-80 xl:w-96 h-full glass-panel p-3.5 lg:p-5 xl:p-6 min-[680px]:border-l border-white/5 flex flex-col relative z-10 shadow-2xl justify-between overflow-hidden">
      {/* 滚动内容区 */}
      <div className="flex-1 overflow-y-auto space-y-6 pr-1">
        {/* --- 属性面板头部 --- */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">排版属性编辑</h2>
            <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-1">
              {selectedObject ? (isText ? '文字图层' : '图片图层') : '全局画布'}
            </p>
          </div>
          {selectedObject && onDeselectObject && (
            <button
              type="button"
              onClick={onDeselectObject}
              className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[10px] font-bold text-sky-400 tracking-wider transition-colors active:scale-95"
            >
              画布尺寸
            </button>
          )}
        </div>

        {/* --- 1. 选中图层时的具体属性调节 --- */}
        {selectedObject ? (
          <div className="space-y-5">
            {isText && (
              <div className="space-y-4">
                {/* 文本修改 */}
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">修改文字内容</label>
                  <textarea
                    value={textVal}
                    onChange={(e) => {
                      setTextVal(e.target.value);
                      onUpdateTextAttribute('text', e.target.value);
                    }}
                    rows={3}
                    className="w-full bg-[#12141a] border border-white/5 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:border-sky-500/50 focus:bg-[#0f1116] transition-colors resize-none"
                  />
                </div>

                {/* 字体选择 */}
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">选择字体 (Font Family)</label>
                  <select
                    value={fontFamily}
                    onChange={(e) => {
                      setFontFamily(e.target.value);
                      onUpdateTextAttribute('fontFamily', e.target.value);
                    }}
                    className="w-full bg-[#12141a] border border-white/5 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:border-sky-500/50 focus:bg-[#0f1116] transition-colors"
                  >
                    {systemFonts.map((font) => (
                      <option key={font} value={font} style={{ fontFamily: font }}>
                        {font}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 尺寸与颜色 */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">字号 (Size)</label>
                    <div className="flex items-center bg-[#12141a] border border-white/5 rounded-xl overflow-hidden">
                      <button
                        onClick={() => {
                          const newSize = Math.max(10, fontSize - 4);
                          setFontSize(newSize);
                          onUpdateTextAttribute('fontSize', newSize);
                        }}
                        className="px-3 py-2.5 bg-white/[0.02] hover:bg-white/[0.08] text-sm text-slate-400 font-bold active:bg-sky-500/10 active:text-sky-400 transition-colors"
                      >
                        －
                      </button>
                      <input
                        type="number"
                        value={fontSize}
                        onChange={(e) => {
                          const newSize = parseInt(e.target.value) || 24;
                          setFontSize(newSize);
                          onUpdateTextAttribute('fontSize', newSize);
                        }}
                        className="w-full bg-transparent text-center text-sm text-slate-200 font-bold border-0 focus:ring-0 focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          const newSize = fontSize + 4;
                          setFontSize(newSize);
                          onUpdateTextAttribute('fontSize', newSize);
                        }}
                        className="px-3 py-2.5 bg-white/[0.02] hover:bg-white/[0.08] text-sm text-slate-400 font-bold active:bg-sky-500/10 active:text-sky-400 transition-colors"
                      >
                        ＋
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">颜色 (Color)</label>
                    <div className="flex gap-2 items-center bg-[#12141a] border border-white/5 rounded-xl px-2.5 py-2">
                      <input
                        type="color"
                        value={fillColor}
                        onChange={(e) => {
                          setFillColor(e.target.value);
                          onUpdateTextAttribute('fill', e.target.value);
                        }}
                        className="w-8 h-7 bg-transparent border-0 cursor-pointer p-0"
                      />
                      <span className="text-xs font-mono uppercase font-bold text-slate-400">
                        {fillColor.slice(1)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 粗细与样式 */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">字重 (Weight)</label>
                    <select
                      value={fontWeight}
                      onChange={(e) => {
                        setFontWeight(e.target.value);
                        onUpdateTextAttribute('fontWeight', e.target.value);
                      }}
                      className="w-full bg-[#12141a] border border-white/5 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:border-sky-500/50 transition-colors"
                    >
                      <option value="normal">常规 (Normal)</option>
                      <option value="bold">粗体 (Bold)</option>
                      <option value="300">细体 (Light)</option>
                      <option value="900">超粗 (Heavy)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">倾斜 (Style)</label>
                    <select
                      value={fontStyle}
                      onChange={(e) => {
                        setFontStyle(e.target.value as 'normal' | 'italic');
                        onUpdateTextAttribute('fontStyle', e.target.value);
                      }}
                      className="w-full bg-[#12141a] border border-white/5 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:border-sky-500/50 transition-colors"
                    >
                      <option value="normal">常规 (Regular)</option>
                      <option value="italic">斜体 (Italic)</option>
                    </select>
                  </div>
                </div>

                {/* 对齐 */}
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">对齐 (Align)</label>
                  <div className="flex rounded-xl border border-white/5 bg-[#12141a] overflow-hidden text-slate-400 p-0.5">
                    <button
                      onClick={() => {
                        setTextAlign('left');
                        onUpdateTextAttribute('textAlign', 'left');
                      }}
                      title="左对齐"
                      className={`flex-1 py-2 rounded-lg flex items-center justify-center transition-colors ${
                        textAlign === 'left' ? 'bg-sky-500/10 text-sky-400 font-bold border border-sky-500/10' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 6h16M4 12h10M4 18h14" />
                      </svg>
                    </button>
                    <button
                      onClick={() => {
                        setTextAlign('center');
                        onUpdateTextAttribute('textAlign', 'center');
                      }}
                      title="居中对齐"
                      className={`flex-1 py-2 rounded-lg flex items-center justify-center border-x border-white/5 transition-colors ${
                        textAlign === 'center' ? 'bg-sky-500/10 text-sky-400 font-bold border border-sky-500/10' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 6h16M7 12h10M5 18h14" />
                      </svg>
                    </button>
                    <button
                      onClick={() => {
                        setTextAlign('right');
                        onUpdateTextAttribute('textAlign', 'right');
                      }}
                      title="右对齐"
                      className={`flex-1 py-2 rounded-lg flex items-center justify-center transition-colors ${
                        textAlign === 'right' ? 'bg-sky-500/10 text-sky-400 font-bold border border-sky-500/10' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 6h16M10 12h10M6 18h14" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* 字间距 */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">
                    <span>字间距 (Spacing)</span>
                    <span className="font-mono text-sky-400 font-bold">{charSpacing}</span>
                  </div>
                  <input
                    type="range"
                    min="-20"
                    max="200"
                    step="5"
                    value={charSpacing}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      setCharSpacing(val);
                      onUpdateTextAttribute('charSpacing', val);
                    }}
                    className="w-full accent-sky-500 bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            )}

            {/* 不透明度 */}
            <div className="space-y-1.5 border-t border-white/5 pt-4">
              <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">
                <span>不透明度 (Opacity)</span>
                <span className="font-mono text-sky-400 font-bold">{Math.round(opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={opacity}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setOpacity(val);
                  onUpdateTextAttribute('opacity', val);
                }}
                className="w-full accent-sky-500 bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* 层级调整 */}
            <div className="space-y-2 border-t border-white/5 pt-4">
              <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">图层层级调整</label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={onBringForward}
                  className="py-2.5 px-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 text-slate-300 font-semibold transition-all flex items-center justify-center gap-1.5 active:scale-95"
                >
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                  </svg>
                  上移一层
                </button>
                <button
                  onClick={onSendBackwards}
                  className="py-2.5 px-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 text-slate-300 font-semibold transition-all flex items-center justify-center gap-1.5 active:scale-95"
                >
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                  </svg>
                  下移一层
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4.5 rounded-2xl bg-white/[0.01] border border-white/5 space-y-4 shadow-inner">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider pl-1">自定义画布尺寸</p>
              
              {/* 预设选择 */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">尺寸预设</label>
                <select
                  value={PRESETS.findIndex(p => p.width === canvasWidth && p.height === canvasHeight)}
                  onChange={handlePresetChange}
                  className="w-full bg-[#12141a] border border-white/5 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:border-sky-500/50 focus:bg-[#0f1116] transition-colors cursor-pointer"
                >
                  {PRESETS.map((p, idx) => (
                    <option key={idx} value={idx}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 宽高物理输入 */}
              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">宽度 (Width)</label>
                  <input
                    type="number"
                    value={widthInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWidthInput(val);
                      const num = parseInt(val);
                      if (!isNaN(num) && num >= 100 && num <= 8000) {
                        onUpdateCanvasSize(num, canvasHeight);
                      }
                    }}
                    onBlur={() => {
                      let num = parseInt(widthInput);
                      if (isNaN(num) || num < 100) {
                        num = 100;
                      } else if (num > 8000) {
                        num = 8000;
                      }
                      setWidthInput(num.toString());
                      onUpdateCanvasSize(num, canvasHeight);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="w-full bg-[#12141a] border border-white/5 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:border-sky-500/50 focus:bg-[#0f1116] transition-colors"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">高度 (Height)</label>
                  <input
                    type="number"
                    value={heightInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setHeightInput(val);
                      const num = parseInt(val);
                      if (!isNaN(num) && num >= 100 && num <= 8000) {
                        onUpdateCanvasSize(canvasWidth, num);
                      }
                    }}
                    onBlur={() => {
                      let num = parseInt(heightInput);
                      if (isNaN(num) || num < 100) {
                        num = 100;
                      } else if (num > 8000) {
                        num = 8000;
                      }
                      setHeightInput(num.toString());
                      onUpdateCanvasSize(canvasWidth, num);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="w-full bg-[#12141a] border border-white/5 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 focus:border-sky-500/50 focus:bg-[#0f1116] transition-colors"
                  />
                </div>
              </div>

              {/* 宽高对调按钮 */}
              <button
                onClick={() => onUpdateCanvasSize(canvasHeight, canvasWidth)}
                className="w-full py-2 border border-white/10 hover:border-white/20 hover:bg-white/[0.02] text-slate-300 hover:text-slate-100 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 active:scale-95"
              >
                {/* SVG Swap */}
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                </svg>
                对调宽度与高度
              </button>
            </div>

            <div className="text-center py-4 text-[10px] text-slate-600 font-semibold uppercase tracking-wider">
              或点击画布上的文字/图片元素进行属性编辑
            </div>
          </div>
        )}

        {/* --- 2. 升级核心：Layers 图层列表展示 (始终可见) --- */}
        <div className="border-t border-white/5 pt-5 flex flex-col space-y-3">
          <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">图层面板 (Layers)</label>
          {layers.length === 0 ? (
            <div className="text-center py-6 text-[10px] text-slate-600 font-semibold bg-white/[0.01] rounded-xl border border-dashed border-white/[0.03]">
              暂无图层
            </div>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  onClick={() => onSelectLayer(layer.id)}
                  className={`px-3 py-2.5 rounded-xl flex items-center gap-2.5 transition-all cursor-pointer border ${
                    layer.isActive
                      ? 'bg-sky-500/10 text-sky-400 border-sky-500/20 font-bold'
                      : 'bg-white/[0.01] hover:bg-white/[0.04] text-slate-400 border-white/5'
                  }`}
                >
                  {/* 图层类型图标 */}
                  {layer.type === 'text' || layer.type === 'i-text' ? (
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M12 6v14m-3 0h6" />
                    </svg>
                  ) : (
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  )}
                  <span className="text-xs truncate">{layer.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* --- 底层删除层级区 --- */}
      {selectedObject && (
        <div className="pt-4 border-t border-white/5">
          <button
            onClick={onDeleteSelected}
            className="w-full py-3 bg-red-950/40 hover:bg-red-900/40 border border-red-900/20 hover:border-red-900/40 text-red-400 hover:text-red-200 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-md shadow-red-950/10 active:scale-95"
          >
            {/* SVG Trash */}
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            删除选中的图层
          </button>
        </div>
      )}
    </div>
  );
};
