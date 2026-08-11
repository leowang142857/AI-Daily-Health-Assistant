import React from 'react';
import { ViewState } from '../types';
import { ArrowUpRight, Armchair, Dumbbell, Utensils } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  onNavigate: (view: ViewState) => void;
}

const data = [
  { name: '一', score: 65 },
  { name: '二', score: 59 },
  { name: '三', score: 80 },
  { name: '四', score: 81 },
  { name: '五', score: 86 },
  { name: '六', score: 90 },
  { name: '日', score: 94 },
];

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden border border-[var(--line)] bg-ink text-paper animate-rise">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 20%, rgba(194,65,12,0.35), transparent 35%), radial-gradient(circle at 20% 80%, rgba(47,93,80,0.45), transparent 40%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=%27%23ffffff%27 fill-opacity=\'0.35\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
          }}
        />

        <div className="relative grid gap-8 px-6 py-8 md:grid-cols-[1.3fr_0.7fr] md:px-10 md:py-12">
          <div>
            <p className="font-display text-5xl font-extrabold tracking-tight md:text-6xl">ZenHealth</p>
            <h2 className="mt-4 max-w-xl text-xl font-medium leading-relaxed text-white/80 md:text-2xl">
              把姿态校准、动作训练与热量估算收进同一个工作室。
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/55">
              本周姿态评分提升 12%。今天建议先做一次实时姿态扫描，再开始下肢训练。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate(ViewState.WORKOUT)}
                className="bg-ember px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110"
              >
                开始训练
              </button>
              <button
                onClick={() => onNavigate(ViewState.POSTURE)}
                className="border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                检测姿态
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-end border-t border-white/10 pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">本周焦点</p>
            <p className="mt-3 font-display text-3xl font-bold">姿态 86</p>
            <p className="mt-2 text-sm text-white/60">骨骼追踪 + 关节角度实时评分</p>
            <div className="mt-6 h-1.5 w-full bg-white/10">
              <div className="h-full w-[86%] bg-gradient-to-r from-moss to-ember transition-all duration-1000" />
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            label: '姿态监测',
            desc: '全身体态关键点 + 平滑滤波',
            action: ViewState.POSTURE,
            icon: Armchair,
          },
          {
            label: '训练教练',
            desc: '按目标生成三日计划',
            action: ViewState.WORKOUT,
            icon: Dumbbell,
          },
          {
            label: '饮食热量',
            desc: '拍照估算并联网扩充营养库',
            action: ViewState.DIET,
            icon: Utensils,
          },
        ].map((item, i) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={() => onNavigate(item.action)}
              style={{ animationDelay: `${120 + i * 80}ms` }}
              className="group border border-[var(--line)] bg-paper/80 p-5 text-left transition hover:border-moss/40 hover:bg-mist animate-rise"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center bg-moss-soft text-moss">
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-[var(--muted)] transition group-hover:text-moss" />
              </div>
              <p className="mt-5 font-display text-xl font-bold text-ink">{item.label}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{item.desc}</p>
            </button>
          );
        })}
      </section>

      <section className="border border-[var(--line)] bg-paper/80 p-5 md:p-6 animate-rise" style={{ animationDelay: '280ms' }}>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl font-bold text-ink">健康一致性</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">过去 7 天综合评分走势</p>
          </div>
          <span className="text-xs font-medium text-moss">近 7 日</span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2f5d50" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#2f5d50" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d5dbd6" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#5c6560', fontSize: 12 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#5c6560', fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  borderRadius: 0,
                  border: '1px solid #d5dbd6',
                  background: '#fafbfa',
                  boxShadow: 'none',
                }}
                cursor={{ stroke: '#9aa59e', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#2f5d50"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorScore)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
