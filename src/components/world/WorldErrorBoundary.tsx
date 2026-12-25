import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class WorldErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[WorldCanvas] Rendering error:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#f7f5f0] px-6 text-center text-[#1d1c1a]">
        <div className="max-w-md rounded-3xl border border-black/10 bg-white/90 p-7 shadow-sm backdrop-blur-sm">
          <div className="font-serif-cn text-xl font-semibold">3D 桃花源暂时未能启动</div>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5c5952]">
            当前浏览器可能禁用了 WebGL 或显存资源不足。你可以重试加载，或直接进入轻量阅读版浏览全部作品与文章。
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5 text-xs font-medium">
            <a
              href="/products/"
              className="rounded-full bg-[#1d1c1a] px-4 py-2 text-[#f7f5f0] transition hover:opacity-90"
            >
              作品图鉴
            </a>
            <a
              href="/posts/"
              className="rounded-full border border-black/12 bg-white px-4 py-2 text-[#1d1c1a] transition hover:border-black/30"
            >
              全部文章
            </a>
            <a
              href="/about/"
              className="rounded-full border border-black/12 bg-white px-4 py-2 text-[#1d1c1a] transition hover:border-black/30"
            >
              关于我
            </a>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="cursor-pointer rounded-full border border-black/12 bg-transparent px-4 py-2 text-[#5c5952] transition hover:text-[#1d1c1a]"
            >
              重新加载 3D
            </button>
          </div>
        </div>
      </div>
    );
  }
}
