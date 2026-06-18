import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught React error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 bg-red-950/90 text-red-200 font-mono text-xs overflow-auto w-screen h-screen select-text flex flex-col justify-start items-start gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">⚠️</span>
            <div>
              <h1 className="text-lg font-bold text-red-400">React 渲染期崩溃 (Render Process Crash)</h1>
              <p className="text-[10px] text-red-500 font-semibold tracking-wide uppercase mt-0.5">
                前端发生未捕获的运行时错误，React 已安全截获
              </p>
            </div>
          </div>
          
          <div className="w-full space-y-2">
            <p className="font-bold text-red-300">异常消息 (Error Message):</p>
            <div className="bg-black/40 p-3.5 rounded-xl border border-red-900/30 text-sm font-semibold">
              {this.state.error?.toString()}
            </div>
          </div>

          <div className="w-full flex-1 flex flex-col min-h-0 space-y-2">
            <p className="font-bold text-red-300">调用栈信息 (Stack Trace):</p>
            <pre className="flex-1 bg-black/40 p-4 rounded-xl border border-red-900/30 whitespace-pre-wrap overflow-auto max-h-80">
              {this.state.error?.stack}
            </pre>
          </div>

          {this.state.errorInfo && (
            <div className="w-full space-y-2">
              <p className="font-bold text-red-300">组件树堆栈 (Component Stack):</p>
              <pre className="bg-black/40 p-4 rounded-xl border border-red-900/30 whitespace-pre-wrap overflow-auto max-h-40">
                {this.state.errorInfo.componentStack}
              </pre>
            </div>
          )}
          
          <p className="text-slate-400 text-[10px] mt-2 font-sans font-semibold">
            提示：请将此页面的红色崩溃画面整体截图发送给 AI 编码助手，以便我们精确定位并修复。
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}
