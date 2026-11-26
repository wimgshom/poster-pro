import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { fabric } from 'fabric';
import { PosterTemplate, TextLayer, ImageLayer } from '../templates';

interface CanvasEditorProps {
  onObjectSelected: (obj: fabric.Object | null) => void;
  onCanvasUpdated: () => void;
}

export interface CanvasEditorRef {
  loadTemplate: (template: PosterTemplate) => Promise<void>;
  addText: () => void;
  addImage: (base64Data: string, params?: { left: number; top: number; scaleX: number; scaleY: number }) => void;
  updateTextAttribute: (key: string, value: any) => void;
  deleteSelected: () => void;
  bringForward: () => void;
  sendBackwards: () => void;
  exportToPNG: () => string;
  getCanvasJSON: () => any;
  loadCanvasFromJSON: (json: any) => Promise<void>;
  // 升级新增：Undo & Redo & Layers API
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  getLayersList: () => { id: string; type: string; name: string; isActive: boolean }[];
  selectObjectById: (id: string) => void;
  updateCanvasSize: (width: number, height: number) => void;
  getCanvasSize: () => { width: number; height: number };
  selectAll: () => void;
  deselectAll: () => void;
}

export const CanvasEditor = forwardRef<CanvasEditorRef, CanvasEditorProps>(
  ({ onObjectSelected, onCanvasUpdated }, ref) => {
    const canvasContainerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fabricCanvasRef = useRef<fabric.Canvas | null>(null);


    // 撤销/重做历史状态管理
    const historyStackRef = useRef<string[]>([]);
    const historyIndexRef = useRef<number>(-1);
    const isApplyingHistoryRef = useRef<boolean>(false);

    // 画布物理尺寸，使用 ref 避免 stale closures 问题
    const canvasWidthRef = useRef(800);
    const canvasHeightRef = useRef(1200);

    // 美化控制手柄样式（圆形手柄，虚线边框，现代感爆棚；移动端优化触控命中区防止误触缩放）
    const applyControlStyle = (obj: fabric.Object) => {
      const isMobileTouch = typeof window !== 'undefined' && (window.innerWidth < 1024 || 'ontouchstart' in window);
      obj.set({
        cornerColor: '#38bdf8', // 亮天蓝色手柄
        cornerStrokeColor: '#ffffff', // 白色描边
        cornerStyle: 'circle', // 圆形手柄
        borderColor: 'rgba(56, 189, 248, 0.7)', // 虚线边框
        borderDashArray: [4, 4],
        cornerSize: isMobileTouch ? 13 : 9,
        touchCornerSize: 22,
        transparentCorners: false,
        padding: isMobileTouch ? 8 : 8,
      });

      // 自动补齐图层唯一 ID
      if (!(obj as any).id) {
        (obj as any).id = Math.random().toString(36).substring(2, 9);
      }
    };

    useEffect(() => {
      if (!canvasRef.current || !canvasContainerRef.current) return;

      // 1. 初始化 Fabric Canvas
      const canvas = new fabric.Canvas(canvasRef.current, {
        width: canvasWidthRef.current,
        height: canvasHeightRef.current,
        backgroundColor: '#12141a',
        preserveObjectStacking: true, // 确保图层顺序正常
        allowTouchScrolling: false, // 禁止画布内触控触发页面滚动
        targetFindTolerance: 14, // 放宽触控点选容差，手指更容易选中元素
        stopContextMenu: true, // 禁止长按弹出系统菜单打断拖拽
      });

      fabricCanvasRef.current = canvas;

      // 2. 自适应屏幕缩放计算 (支持窗口缩放及移动端容器尺寸变化)
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
      const resizeObserver = new ResizeObserver(() => {
        resizeCanvas();
      });
      resizeObserver.observe(canvasContainerRef.current);

      // 3. 监听选择事件，回传选中的元素给父组件
      const handleSelection = () => {
        const activeObj = canvas.getActiveObject();
        onObjectSelected(activeObj || null);
      };

      canvas.on('selection:created', handleSelection);
      canvas.on('selection:updated', handleSelection);
      canvas.on('selection:cleared', () => onObjectSelected(null));

      // 监听画布更新（增删改），保存历史并通知父组件
      const handleUpdate = () => {
        if (!isApplyingHistoryRef.current) {
          saveToHistory();
        }
        onCanvasUpdated();
      };
      
      canvas.on('object:added', (e: any) => {
        if (e.target) applyControlStyle(e.target);
        handleUpdate();
      });
      canvas.on('object:modified', handleUpdate);
      canvas.on('object:removed', handleUpdate);

      // 4. 清理函数
      return () => {
        resizeObserver.disconnect();
        window.removeEventListener('resize', resizeCanvas);
        canvas.dispose();
      };
    }, []);

    // 缩放画布以适应外部容器尺寸
    const resizeCanvas = () => {
      const canvas = fabricCanvasRef.current;
      const container = canvasContainerRef.current;
      if (!canvas || !container) return;

      const margin = typeof window !== 'undefined' && window.innerWidth < 1024 ? 24 : 48;
      const containerWidth = Math.max(container.clientWidth - margin, 100);
      const containerHeight = Math.max(container.clientHeight - margin, 100);

      const w = canvasWidthRef.current;
      const h = canvasHeightRef.current;

      // 计算缩放比，保证海报完整显示
      const scaleX = containerWidth / w;
      const scaleY = containerHeight / h;
      const newZoom = Math.min(scaleX, scaleY, 1); // 最大缩放为 1


      canvas.setZoom(newZoom);
      canvas.setWidth(w * newZoom);
      canvas.setHeight(h * newZoom);
      canvas.renderAll();
    };

    // 保存历史记录状态
    const saveToHistory = () => {
      const jsonStr = JSON.stringify(getCanvasJSONInternal());
      
      // 去重，若和当前记录完全一致则跳过
      if (
        historyIndexRef.current >= 0 &&
        historyStackRef.current[historyIndexRef.current] === jsonStr
      ) {
        return;
      }

      // 如果处于历史栈的中间（被 Undo 过），截断后续的状态
      if (historyIndexRef.current < historyStackRef.current.length - 1) {
        historyStackRef.current = historyStackRef.current.slice(0, historyIndexRef.current + 1);
      }

      historyStackRef.current.push(jsonStr);
      historyIndexRef.current = historyStackRef.current.length - 1;
    };

    // 提取画布的自定义 JSON
    const getCanvasJSONInternal = () => {
      const canvas = fabricCanvasRef.current;
      if (!canvas) return null;

      const objects = canvas.getObjects().map((obj: any) => {
        const base: any = {
          id: (obj as any).id,
          type: obj.type,
          left: obj.left,
          top: obj.top,
          scaleX: obj.scaleX,
          scaleY: obj.scaleY,
          angle: obj.angle,
          opacity: obj.opacity,
          originX: obj.originX,
          originY: obj.originY,
        };

        if (obj.type === 'i-text') {
          const txt = obj as fabric.IText;
          return {
            ...base,
            type: 'text',
            text: txt.text,
            fontSize: txt.fontSize,
            fontFamily: txt.fontFamily,
            fill: txt.fill,
            fontWeight: txt.fontWeight,
            charSpacing: txt.charSpacing,
            textAlign: txt.textAlign,
            fontStyle: txt.fontStyle,
          };
        } else if (obj.type === 'image') {
          const img = obj as fabric.Image;
          return {
            ...base,
            type: 'image',
            src: img.getSrc(),
          };
        }
        return base;
      });

      const bg = canvas.backgroundColor;
      let bgData: any = { backgroundColor: '#12141a' };

      if (bg instanceof fabric.Gradient) {
        bgData = {
          backgroundColor: '#12141a',
          gradient: {
            type: bg.type,
            coords: bg.coords,
            colorStops: bg.colorStops
          }
        };
      } else if (typeof bg === 'string') {
        bgData = { backgroundColor: bg };
      }

      return {
        canvas: {
          ...bgData,
          width: canvasWidthRef.current,
          height: canvasHeightRef.current
        },
        layers: objects
      };
    };

    // 内部通用的加载 JSON Promise 方法，支持撤销重做和状态还原
    const loadCanvasFromJSONInternal = async (json: any) => {
      const canvas = fabricCanvasRef.current;
      if (!canvas || !json) return;

      canvasWidthRef.current = json.canvas?.width || 800;
      canvasHeightRef.current = json.canvas?.height || 1200;
      resizeCanvas();

      canvas.clear();
      onObjectSelected(null);

      // 还原背景色
      if (json.canvas.gradient) {
        const grad = json.canvas.gradient;
        const fabricGradient = new fabric.Gradient({
          type: grad.type,
          coords: grad.coords,
          colorStops: grad.colorStops
        });
        canvas.setBackgroundColor(fabricGradient, () => canvas.renderAll());
      } else {
        canvas.setBackgroundColor(json.canvas.backgroundColor || '#12141a', () => canvas.renderAll());
      }

      // 加载图层
      const loadLayersPromises = json.layers.map((layer: any) => {
        return new Promise<fabric.Object | null>((resolve) => {
          if (layer.type === 'text') {
            const textObj = new fabric.IText(layer.text, {
              left: layer.left,
              top: layer.top,
              scaleX: layer.scaleX || 1,
              scaleY: layer.scaleY || 1,
              angle: layer.angle || 0,
              fontSize: layer.fontSize,
              fontFamily: layer.fontFamily,
              fill: layer.fill,
              fontWeight: layer.fontWeight,
              fontStyle: layer.fontStyle || 'normal',
              charSpacing: layer.charSpacing || 0,
              textAlign: layer.textAlign || 'center',
              opacity: layer.opacity !== undefined ? layer.opacity : 1,
              originX: layer.originX || 'center',
              originY: layer.originY || 'middle',
              cornerColor: '#38bdf8',
              cornerSize: 8,
              transparentCorners: false,
              padding: 6,
            });
            (textObj as any).id = layer.id || Math.random().toString(36).substring(2, 9);
            applyControlStyle(textObj);
            resolve(textObj);
          } else if (layer.type === 'image') {
            fabric.Image.fromURL(layer.src, (img: any) => {
              if (img) {
                img.set({
                  left: layer.left,
                  top: layer.top,
                  scaleX: layer.scaleX || 1,
                  scaleY: layer.scaleY || 1,
                  angle: layer.angle || 0,
                  opacity: layer.opacity !== undefined ? layer.opacity : 1,
                  originX: layer.originX || 'center',
                  originY: layer.originY || 'middle',
                  cornerColor: '#38bdf8',
                  cornerSize: 8,
                  transparentCorners: false,
                  padding: 6,
                });
                (img as any).id = layer.id || Math.random().toString(36).substring(2, 9);
                applyControlStyle(img);
                resolve(img);
              } else {
                resolve(null);
              }
            }, { crossOrigin: 'anonymous' });
          } else {
            resolve(null);
          }
        });
      });

      const loadedObjects = await Promise.all(loadLayersPromises);
      // 严格按照 JSON 定义的顺序将对象添加进画布，保障正确的图层叠放顺序
      loadedObjects.forEach((obj) => {
        if (obj) {
          canvas.add(obj);
        }
      });
      canvas.renderAll();
    };

    // 暴露方法给父组件
    useImperativeHandle(ref, () => ({
      // 1. 加载预置海报模板
      loadTemplate: async (template: PosterTemplate) => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        canvasWidthRef.current = template.canvas.width || 800;
        canvasHeightRef.current = template.canvas.height || 1200;
        resizeCanvas();

        isApplyingHistoryRef.current = true;
        canvas.clear();
        onObjectSelected(null);

        // 处理渐变背景
        if (template.canvas.gradient) {
          const grad = template.canvas.gradient;
          const fabricGradient = new fabric.Gradient({
            type: grad.type,
            coords: {
              x1: grad.coords.x1,
              y1: grad.coords.y1,
              x2: grad.coords.x2,
              y2: grad.coords.y2
            },
            colorStops: grad.colorStops
          });
          canvas.setBackgroundColor(fabricGradient, () => canvas.renderAll());
        } else {
          canvas.setBackgroundColor(template.canvas.backgroundColor, () => canvas.renderAll());
        }

        // 加载图层
        const loadLayersPromises = template.layers.map((layer) => {
          return new Promise<fabric.Object | null>((resolve) => {
            if (layer.type === 'text') {
              const txt = layer as TextLayer;
              const textObj = new fabric.IText(txt.text, {
                left: txt.left,
                top: txt.top,
                fontSize: txt.fontSize,
                fontFamily: txt.fontFamily,
                fill: txt.fill,
                fontWeight: txt.fontWeight,
                fontStyle: txt.fontStyle || 'normal',
                charSpacing: txt.charSpacing || 0,
                textAlign: txt.textAlign || 'center',
                opacity: txt.opacity !== undefined ? txt.opacity : 1,
                originX: 'center',
                originY: 'middle',
              });
              applyControlStyle(textObj);
              resolve(textObj);
            } else if (layer.type === 'image') {
              const imgLayer = layer as ImageLayer;
              fabric.Image.fromURL(imgLayer.src, (img: any) => {
                if (img) {
                  img.set({
                    left: imgLayer.left,
                    top: imgLayer.top,
                    scaleX: imgLayer.scaleX || 1,
                    scaleY: imgLayer.scaleY || 1,
                    angle: imgLayer.angle || 0,
                    opacity: imgLayer.opacity !== undefined ? imgLayer.opacity : 1,
                    originX: imgLayer.originX || 'center',
                    originY: imgLayer.originY || 'middle',
                  });
                  applyControlStyle(img);
                  resolve(img);
                } else {
                  resolve(null);
                }
              }, { crossOrigin: 'anonymous' });
            } else {
              resolve(null);
            }
          });
        });

        const loadedObjects = await Promise.all(loadLayersPromises);
        loadedObjects.forEach((obj) => {
          if (obj) {
            canvas.add(obj);
          }
        });
        canvas.renderAll();
        
        // 重置并锚定初始历史节点
        isApplyingHistoryRef.current = false;
        historyStackRef.current = [JSON.stringify(getCanvasJSONInternal())];
        historyIndexRef.current = 0;
      },

      // 2. 添加文本图层
      addText: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const textObj = new fabric.IText('双击编辑文本', {
          left: canvasWidthRef.current / 2,
          top: canvasHeightRef.current / 2,
          fontSize: 48,
          fontFamily: 'Inter',
          fill: '#ffffff',
          fontWeight: 'normal',
          originX: 'center',
          originY: 'middle',
        });

        applyControlStyle(textObj);
        canvas.add(textObj);
        canvas.setActiveObject(textObj);
        canvas.renderAll();
      },

      // 3. 上传并添加图片
      addImage: (base64Data: string, params?: { left: number; top: number; scaleX: number; scaleY: number }) => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        fabric.Image.fromURL(base64Data, (img: any) => {
          if (params) {
            img.set({
              left: params.left,
              top: params.top,
              scaleX: params.scaleX,
              scaleY: params.scaleY,
              originX: 'center',
              originY: 'middle',
            });
          } else {
            const maxDim = canvasWidthRef.current * 0.8;
            const scale = Math.min(maxDim / (img.width || 1), maxDim / (img.height || 1));
            
            img.set({
              left: canvasWidthRef.current / 2,
              top: canvasHeightRef.current / 2,
              originX: 'center',
              originY: 'middle',
              scaleX: scale,
              scaleY: scale,
            });
          }

          applyControlStyle(img);
          canvas.add(img);
          canvas.setActiveObject(img);
          canvas.renderAll();
        });
      },

      // 4. 更新选中的属性 (文本属性或通用属性如不透明度)
      updateTextAttribute: (key: string, value: any) => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const activeObj = canvas.getActiveObject();
        if (!activeObj) return;

        if (key === 'opacity') {
          activeObj.set('opacity', value);
        } else if (activeObj.type === 'i-text') {
          activeObj.set(key as keyof fabric.Object, value);
        }
        canvas.renderAll();
      },

      // 5. 删除选中的图层
      deleteSelected: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const activeObj = canvas.getActiveObject();
        if (!activeObj) return;

        canvas.remove(activeObj);
        canvas.discardActiveObject();
        canvas.renderAll();
      },

      // 6. 图层前移 (层级递增)
      bringForward: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const activeObj = canvas.getActiveObject();
        if (!activeObj) return;

        canvas.bringForward(activeObj);
        canvas.renderAll();
        saveToHistory();
      },

      // 7. 图层后移 (层级递减)
      sendBackwards: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const activeObj = canvas.getActiveObject();
        if (!activeObj) return;

        canvas.sendBackwards(activeObj);
        canvas.renderAll();
        saveToHistory();
      },

      // 8. 2倍高清导出为 PNG Base64
      exportToPNG: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return '';

        const activeObj = canvas.getActiveObject();
        canvas.discardActiveObject();
        canvas.renderAll();

        const dataURL = canvas.toDataURL({
          format: 'png',
          quality: 1.0,
          multiplier: 2, 
        });

        if (activeObj) {
          canvas.setActiveObject(activeObj);
          canvas.renderAll();
        }

        return dataURL;
      },

      // 9. 获取当前画布的 JSON 表达
      getCanvasJSON: () => {
        return getCanvasJSONInternal();
      },

      // 10. 从 JSON 中加载并重构画布
      loadCanvasFromJSON: async (json: any) => {
        isApplyingHistoryRef.current = true;
        await loadCanvasFromJSONInternal(json);
        isApplyingHistoryRef.current = false;
        
        // 覆盖为初始历史记录
        historyStackRef.current = [JSON.stringify(getCanvasJSONInternal())];
        historyIndexRef.current = 0;
      },

      // === 升级核心：Undo 撤销 ===
      undo: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas || historyIndexRef.current <= 0) return;

        isApplyingHistoryRef.current = true;
        historyIndexRef.current -= 1;
        const targetState = JSON.parse(historyStackRef.current[historyIndexRef.current]);
        
        loadCanvasFromJSONInternal(targetState).then(() => {
          isApplyingHistoryRef.current = false;
          onCanvasUpdated();
        });
      },

      // === 升级核心：Redo 重做 ===
      redo: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas || historyIndexRef.current >= historyStackRef.current.length - 1) return;

        isApplyingHistoryRef.current = true;
        historyIndexRef.current += 1;
        const targetState = JSON.parse(historyStackRef.current[historyIndexRef.current]);

        loadCanvasFromJSONInternal(targetState).then(() => {
          isApplyingHistoryRef.current = false;
          onCanvasUpdated();
        });
      },

      canUndo: () => historyIndexRef.current > 0,
      canRedo: () => historyIndexRef.current < historyStackRef.current.length - 1,

      // === 升级核心：提供图层列表 API ===
      getLayersList: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return [];

        const activeObj = canvas.getActiveObject();
        
        // canvas.getObjects() 数组中越靠后的元素在视觉上越在上层。
        // 为了使列表符合人们习惯，即把上层图层排在列表上方，在此进行 reverse 颠倒。
        return canvas.getObjects().map((obj: any) => {
          // 确保都有唯一的 id
          if (!(obj as any).id) {
            (obj as any).id = Math.random().toString(36).substring(2, 9);
          }
          
          let name = '图片图层';
          if (obj.type === 'i-text') {
            const textVal = (obj as fabric.IText).text || '';
            name = textVal.trim() 
              ? (textVal.length > 18 ? textVal.substring(0, 18) + '...' : textVal) 
              : '空白文本';
          }

          return {
            id: (obj as any).id,
            type: obj.type || 'unknown',
            name: name,
            isActive: activeObj === obj,
          };
        }).reverse();
      },

      // === 升级核心：层级列表点击激活画布中物体 ===
      selectObjectById: (id: string) => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;

        const target = canvas.getObjects().find((o: any) => (o as any).id === id);
        if (target) {
          canvas.setActiveObject(target);
          canvas.renderAll();
        } else {
          canvas.discardActiveObject();
          canvas.renderAll();
        }
      },

      // === 自定义画布尺寸 ===
      updateCanvasSize: (width: number, height: number) => {
        canvasWidthRef.current = width;
        canvasHeightRef.current = height;
        resizeCanvas();
        onCanvasUpdated();
      },
      getCanvasSize: () => {
        return { width: canvasWidthRef.current, height: canvasHeightRef.current };
      },

      // === 全选 ===
      selectAll: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        canvas.discardActiveObject();
        const objs = canvas.getObjects();
        if (objs.length === 0) return;
        const sel = new fabric.ActiveSelection(objs, {
          canvas: canvas,
        });
        canvas.setActiveObject(sel);
        canvas.requestRenderAll();
      },

      // === 取消选中 (切回全局画布设置) ===
      deselectAll: () => {
        const canvas = fabricCanvasRef.current;
        if (!canvas) return;
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        onObjectSelected(null);
      }
    }));

    return (
      <div 
        ref={canvasContainerRef} 
        className="w-full h-full flex items-center justify-center overflow-hidden bg-[#0a0c10] border border-white/5 rounded-2xl relative shadow-2xl"
      >
        <div className="canvas-container touch-none relative bg-[#12141a] rounded-xl overflow-hidden border border-white/5 shadow-inner">
          <canvas ref={canvasRef} />
        </div>
      </div>
    );
  }
);

CanvasEditor.displayName = 'CanvasEditor';
