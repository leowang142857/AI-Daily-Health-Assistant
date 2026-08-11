import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Plus, Search, Database, Globe2, PieChart } from 'lucide-react';
import { ResponsiveContainer, PieChart as RePie, Pie, Cell, Tooltip, Legend } from 'recharts';
import { analyzeFoodImage, fileToGenerativePart, lookupFoodCaloriesOnline } from '../services/geminiService';
import {
  foodEntryToItem,
  getAllFoodEntries,
  getDatabaseStats,
  searchFoodOnline,
  searchLocalFoods,
  upsertFoodEntry,
} from '../services/foodDatabase';
import { FeedbackType, FoodDatabaseEntry, FoodItem } from '../types';

const COLORS = ['#2f5d50', '#c2410c', '#b45309'];

const DietManager: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [analyzedFood, setAnalyzedFood] = useState<FoodItem | null>(null);
  const [history, setHistory] = useState<FoodItem[]>([]);
  const [feedback, setFeedback] = useState<FeedbackType>(null);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FoodDatabaseEntry[]>([]);
  const [dbStats, setDbStats] = useState(getDatabaseStats());
  const [searchNote, setSearchNote] = useState('可搜索本地库或联网扩充热量数据');

  const refreshStats = () => setDbStats(getDatabaseStats());

  useEffect(() => {
    setSearchResults(searchLocalFoods('', 10));
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLoading(true);
      setFeedback(null);
      try {
        const base64 = await fileToGenerativePart(file);
        const data = await analyzeFoodImage(base64);
        setAnalyzedFood(data);
        refreshStats();
      } catch (err) {
        console.error(err);
        alert('无法分析食物图片，请换一张更清晰的照片。');
      } finally {
        setLoading(false);
      }
    }
  };

  const saveFood = () => {
    if (analyzedFood) {
      setHistory((prev) => [analyzedFood, ...prev]);
      upsertFoodEntry({
        name: analyzedFood.name,
        calories: analyzedFood.calories,
        protein: analyzedFood.protein,
        carbs: analyzedFood.carbs,
        fat: analyzedFood.fat,
        servingSize: analyzedFood.servingSize || '1份',
        source: 'user',
      });
      setAnalyzedFood(null);
      refreshStats();
    }
  };

  const handleSearch = async (online = false) => {
    const q = query.trim();
    if (!q) {
      setSearchResults(searchLocalFoods('', 10));
      setSearchNote('显示本地营养库条目');
      return;
    }

    setSearching(true);
    try {
      if (!online) {
        const local = searchLocalFoods(q, 12);
        setSearchResults(local);
        setSearchNote(local.length ? `本地匹配 ${local.length} 条` : '本地无匹配，可尝试联网搜索');
      } else {
        // Combine Open Food Facts + Gemini grounded lookup
        const [off, geminiRaw] = await Promise.allSettled([
          searchFoodOnline(q, { limit: 8, cache: true }),
          lookupFoodCaloriesOnline(q),
        ]);

        const merged: FoodDatabaseEntry[] = [];
        if (off.status === 'fulfilled') merged.push(...off.value);

        if (geminiRaw.status === 'fulfilled') {
          try {
            const parsed = JSON.parse(
              geminiRaw.value.replace(/```json/gi, '').replace(/```/g, '').trim()
            ) as Array<{
              name: string;
              calories: number;
              protein: number;
              carbs: number;
              fat: number;
              servingSize?: string;
            }>;
            for (const item of parsed) {
              if (!item?.name || item.calories == null) continue;
              const entry = upsertFoodEntry({
                name: item.name,
                calories: Number(item.calories),
                protein: Number(item.protein || 0),
                carbs: Number(item.carbs || 0),
                fat: Number(item.fat || 0),
                servingSize: item.servingSize || '1份',
                source: 'web',
              });
              merged.push(entry);
            }
          } catch (err) {
            console.warn('Gemini lookup parse failed', err);
          }
        }

        // de-dupe by name
        const map = new Map<string, FoodDatabaseEntry>();
        for (const item of merged) map.set(item.name.toLowerCase(), item);
        const unique = Array.from(map.values());
        setSearchResults(unique.length ? unique : searchLocalFoods(q, 12));
        setSearchNote(
          unique.length
            ? `联网检索到 ${unique.length} 条，已写入本地营养库`
            : '联网暂无结果，已回退本地库'
        );
        refreshStats();
      }
    } catch (err) {
      console.error(err);
      setSearchNote('搜索失败，请检查网络后重试');
      setSearchResults(searchLocalFoods(q, 12));
    } finally {
      setSearching(false);
    }
  };

  const trackFromDb = (entry: FoodDatabaseEntry) => {
    const item = foodEntryToItem(entry, `来自营养库（${entry.source}），份量 ${entry.servingSize}`);
    setHistory((prev) => [item, ...prev]);
  };

  const totalCalories = history.reduce((acc, item) => acc + item.calories, 0);
  const totalMacros = history.reduce(
    (acc, item) => ({
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    { protein: 0, carbs: 0, fat: 0 }
  );

  const chartData = [
    { name: '蛋白质', value: Math.round(totalMacros.protein) },
    { name: '碳水', value: Math.round(totalMacros.carbs) },
    { name: '脂肪', value: Math.round(totalMacros.fat) },
  ];
  const hasData = chartData.some((d) => d.value > 0);
  const libraryCount = useMemo(() => getAllFoodEntries().length, [dbStats]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <section className="border border-[var(--line)] bg-paper/85 p-5 md:p-6 animate-rise">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">餐食热量估算</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">拍照识别 + 营养库校准，得到更稳的大致热量</p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center bg-moss px-4 py-2.5 text-sm font-semibold text-paper transition hover:bg-moss-deep"
            >
              <Camera className="mr-2 h-4 w-4" />
              拍摄/上传
            </button>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" capture="environment" onChange={handleFileUpload} />
          </div>

          {loading && (
            <div className="flex flex-col items-center justify-center py-14">
              <div className="mb-4 h-8 w-8 animate-spin border-2 border-moss/20 border-t-moss" />
              <p className="text-sm text-[var(--muted)]">正在识别食物并联网校准热量…</p>
            </div>
          )}

          {!loading && analyzedFood && (
            <div className="border border-[var(--line)] bg-mist/60 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-ink">{analyzedFood.name}</h3>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    来源：{analyzedFood.source || 'vision'}
                    {analyzedFood.servingSize ? ` · ${analyzedFood.servingSize}` : ''}
                    {analyzedFood.confidence != null ? ` · 置信 ${(analyzedFood.confidence * 100).toFixed(0)}%` : ''}
                  </p>
                </div>
                <div className="bg-ink px-3 py-2 text-right text-paper">
                  <p className="text-[10px] uppercase tracking-wider text-white/50">估计热量</p>
                  <p className="font-display text-2xl font-bold">{analyzedFood.calories} kcal</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  ['蛋白质', analyzedFood.protein],
                  ['碳水', analyzedFood.carbs],
                  ['脂肪', analyzedFood.fat],
                ].map(([label, val]) => (
                  <div key={String(label)} className="bg-paper px-3 py-3 text-center">
                    <p className="text-[11px] uppercase tracking-wider text-[var(--muted)]">{label}</p>
                    <p className="mt-1 font-semibold text-ink">{val}g</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-l-2 border-ember bg-ember-soft/50 px-3 py-3 text-sm text-ink">
                {analyzedFood.advice}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <span>反馈</span>
                  <button onClick={() => setFeedback('useful')} className={feedback === 'useful' ? 'font-bold text-moss' : 'hover:text-ink'}>
                    有用
                  </button>
                  <span>·</span>
                  <button onClick={() => setFeedback('useless')} className={feedback === 'useless' ? 'font-bold text-ember' : 'hover:text-ink'}>
                    不准
                  </button>
                </div>
                <button onClick={saveFood} className="bg-ink px-5 py-2 text-sm font-semibold text-paper transition hover:bg-moss-deep">
                  记入今日饮食
                </button>
              </div>
            </div>
          )}

          {!loading && !analyzedFood && (
            <div className="border border-dashed border-[var(--line)] py-14 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center bg-moss-soft text-moss">
                <Plus className="h-6 w-6" />
              </div>
              <p className="text-sm text-[var(--muted)]">上传餐食照片，获取大致热量与宏量营养素</p>
            </div>
          )}
        </section>

        <section className="border border-[var(--line)] bg-paper/85 p-5 md:p-6 animate-rise" style={{ animationDelay: '80ms' }}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-bold text-ink">营养库检索</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">{searchNote}</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
              <Database className="h-4 w-4" />
              {libraryCount} 条 · 内置 {dbStats.seed} / 联网 {dbStats.web} / 自建 {dbStats.user}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch(false)}
                placeholder="例如：鸡胸肉、宫保鸡丁、燕麦粥…"
                className="w-full border border-[var(--line)] bg-mist/50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-moss"
              />
            </div>
            <button
              onClick={() => handleSearch(false)}
              disabled={searching}
              className="border border-[var(--line)] bg-mist px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-moss-soft disabled:opacity-50"
            >
              本地搜索
            </button>
            <button
              onClick={() => handleSearch(true)}
              disabled={searching}
              className="flex items-center justify-center bg-ember px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              <Globe2 className="mr-2 h-4 w-4" />
              {searching ? '检索中…' : '联网扩充'}
            </button>
          </div>

          <div className="mt-4 divide-y divide-[var(--line)] border border-[var(--line)]">
            {searchResults.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-[var(--muted)]">暂无结果</p>
            ) : (
              searchResults.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-mist/70">
                  <div>
                    <p className="font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {item.calories} kcal · P {item.protein}g · C {item.carbs}g · F {item.fat}g · {item.servingSize}
                      <span className="ml-2 uppercase tracking-wider">{item.source}</span>
                    </p>
                  </div>
                  <button
                    onClick={() => trackFromDb(item)}
                    className="border border-moss/30 px-3 py-1.5 text-xs font-semibold text-moss transition hover:bg-moss-soft"
                  >
                    加入今日
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="border border-[var(--line)] bg-paper/85 p-5 md:p-6 animate-rise" style={{ animationDelay: '140ms' }}>
          <h3 className="mb-4 font-display text-xl font-bold text-ink">今日记录</h3>
          {history.length === 0 ? (
            <p className="text-sm italic text-[var(--muted)]">今天还没有记录餐食。</p>
          ) : (
            <div className="space-y-2">
              {history.map((item, idx) => (
                <div key={`${item.name}-${idx}`} className="flex items-center justify-between border-b border-[var(--line)] py-3 last:border-0">
                  <div>
                    <p className="font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-[var(--muted)]">{item.calories} kcal</p>
                  </div>
                  <div className="flex gap-3 text-xs text-[var(--muted)]">
                    <span>P {item.protein}</span>
                    <span>C {item.carbs}</span>
                    <span>F {item.fat}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <aside className="space-y-6">
        <div className="border border-[var(--line)] bg-paper/85 p-5 min-h-[300px] animate-rise" style={{ animationDelay: '100ms' }}>
          <h3 className="font-display text-xl font-bold text-ink">宏量构成</h3>
          <div className="mt-2 flex h-[250px] items-center justify-center">
            {hasData ? (
              <ResponsiveContainer width="100%" height={250}>
                <RePie data={chartData} innerRadius={58} outerRadius={78} dataKey="value">
                  {chartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </RePie>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-[var(--muted)]">
                <PieChart className="mx-auto mb-2 h-10 w-10 opacity-30" />
                <p className="text-xs">记录餐食后显示构成</p>
              </div>
            )}
          </div>
        </div>

        <div className="border border-[var(--line)] bg-ink p-5 text-paper animate-rise" style={{ animationDelay: '160ms' }}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">今日热量</p>
          <div className="mt-2 flex items-end gap-2">
            <span className="font-display text-4xl font-bold">{totalCalories}</span>
            <span className="mb-1 text-sm text-white/50">/ 2400 kcal</span>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-moss to-ember transition-all duration-500"
              style={{ width: `${Math.min((totalCalories / 2400) * 100, 100)}%` }}
            />
          </div>
          <p className="mt-4 text-xs leading-relaxed text-white/55">
            热量值为大致估计：图像识别负责份量判断，联网与本地库负责营养密度校准。
          </p>
        </div>
      </aside>
    </div>
  );
};

export default DietManager;
