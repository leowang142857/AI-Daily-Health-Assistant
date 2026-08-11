import React from 'react';
import { ViewState } from '../types';
import { Activity, Armchair, Dumbbell, Utensils } from 'lucide-react';

interface LayoutProps {
  currentView: ViewState;
  onViewChange: (view: ViewState) => void;
  children: React.ReactNode;
}

const titles: Record<ViewState, { title: string; sub: string }> = {
  [ViewState.DASHBOARD]: { title: '今日概览', sub: '姿态 · 训练 · 饮食一体掌控' },
  [ViewState.POSTURE]: { title: '姿态监测', sub: '实时骨骼追踪与矫正提示' },
  [ViewState.WORKOUT]: { title: '训练教练', sub: '计划生成与动作点评' },
  [ViewState.DIET]: { title: '饮食管理', sub: '热量估算与营养库扩充' },
};

const Layout: React.FC<LayoutProps> = ({ currentView, onViewChange, children }) => {
  const navItems = [
    { id: ViewState.DASHBOARD, label: '概览', icon: Activity },
    { id: ViewState.POSTURE, label: '姿态', icon: Armchair },
    { id: ViewState.WORKOUT, label: '训练', icon: Dumbbell },
    { id: ViewState.DIET, label: '饮食', icon: Utensils },
  ];

  const meta = titles[currentView];

  return (
    <div className="relative flex h-full w-full">
      <aside className="relative z-10 flex w-[4.75rem] shrink-0 flex-col border-r border-[var(--line)] bg-paper/80 backdrop-blur-md lg:w-60">
        <div className="flex h-20 items-center justify-center border-b border-[var(--line)] px-3 lg:justify-start lg:px-5">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden bg-moss text-paper">
              <span className="font-display text-lg font-extrabold leading-none">Z</span>
              <span className="absolute -right-1 -top-1 h-6 w-6 rounded-full bg-ember/20 blur-md" />
            </div>
            <div className="hidden lg:block">
              <p className="font-display text-xl font-bold tracking-tight text-ink">ZenHealth</p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">Form Studio</p>
            </div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onViewChange(item.id)}
                style={{ animationDelay: `${index * 60}ms` }}
                className={`group relative flex w-full items-center justify-center gap-3 px-3 py-3 text-left transition-all duration-300 animate-rise lg:justify-start ${
                  isActive
                    ? 'bg-moss text-paper'
                    : 'text-[var(--muted)] hover:bg-mist hover:text-ink'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] bg-ember" />
                )}
                <Icon className={`h-5 w-5 ${isActive ? 'text-paper' : 'text-[var(--muted)] group-hover:text-moss'}`} />
                <span className={`hidden text-sm lg:block ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="hidden border-t border-[var(--line)] p-4 lg:block">
          <p className="font-display text-sm font-semibold text-ink">今日节奏</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            保持肩线水平，餐后记录热量，训练前先做 5 分钟活动度。
          </p>
          <div className="mt-4 h-[3px] w-full overflow-hidden bg-mist-deep">
            <div className="h-full w-3/4 bg-moss transition-all duration-700" />
          </div>
        </div>
      </aside>

      <main className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex items-end justify-between gap-4 border-b border-[var(--line)] bg-paper/70 px-5 py-5 backdrop-blur-md md:px-8">
          <div className="animate-rise">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-moss">ZenHealth</p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink md:text-4xl">
              {meta.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">{meta.sub}</p>
          </div>
          <div className="hidden items-center gap-3 sm:flex">
            <div className="border border-[var(--line)] bg-mist px-3 py-2 text-xs font-medium text-[var(--muted)]">
              实时姿态引擎已就绪
            </div>
            <div className="flex h-11 w-11 items-center justify-center border border-[var(--line)] bg-moss-soft font-display text-sm font-bold text-moss-deep">
              ZH
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-5 py-6 pb-24 md:px-8 md:py-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Layout;
