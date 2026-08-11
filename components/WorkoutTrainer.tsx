import React, { useState, useRef } from 'react';
import { Dumbbell, Upload, Video, ThumbsUp, ThumbsDown } from 'lucide-react';
import { generateWorkoutPlan, analyzeWorkoutForm, fileToGenerativePart } from '../services/geminiService';
import { WorkoutPlan } from '../types';

const WorkoutTrainer: React.FC = () => {
  const [mode, setMode] = useState<'PLAN' | 'FORM'>('PLAN');
  const [goal, setGoal] = useState('');
  const [plan, setPlan] = useState<WorkoutPlan[] | null>(null);
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [formFeedback, setFormFeedback] = useState<string>('');
  const [exerciseType, setExerciseType] = useState('深蹲');

  const handleGeneratePlan = async () => {
    if (!goal) return;
    setLoading(true);
    try {
      const jsonStr = await generateWorkoutPlan(goal);
      const parsed = JSON.parse(jsonStr.replace(/```json/g, '').replace(/```/g, ''));
      setPlan(parsed);
    } catch {
      alert('计划生成失败，请重试。');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const base64 = await fileToGenerativePart(file);
      setSelectedImage(`data:image/jpeg;base64,${base64}`);
      setFormFeedback('');
    }
  };

  const handleAnalyzeForm = async () => {
    if (!selectedImage) return;
    setLoading(true);
    try {
      const base64 = selectedImage.split(',')[1];
      const result = await analyzeWorkoutForm(base64, exerciseType);
      setFormFeedback(result);
    } catch {
      alert('动作分析失败。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="inline-flex border border-[var(--line)] bg-paper/80 p-1 animate-rise">
        {[
          { id: 'PLAN' as const, label: '训练计划' },
          { id: 'FORM' as const, label: '动作分析' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setMode(item.id)}
            className={`px-5 py-2.5 text-sm font-semibold transition ${
              mode === item.id ? 'bg-moss text-paper' : 'text-[var(--muted)] hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {mode === 'PLAN' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-4">
            <div className="border border-[var(--line)] bg-paper/85 p-5 animate-rise">
              <h3 className="font-display text-xl font-bold text-ink">描述你的目标</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">越具体越好：时长、器械、伤病、偏好肌群</p>
              <textarea
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="例如：每天 30 分钟，想练臀腿，只有一对哑铃，膝盖轻微不适。"
                className="mt-4 h-36 w-full resize-none border border-[var(--line)] bg-mist/40 p-4 text-sm text-ink outline-none transition focus:border-moss"
              />
              <button
                onClick={handleGeneratePlan}
                disabled={loading || !goal}
                className="mt-4 flex w-full items-center justify-center bg-moss py-3 text-sm font-semibold text-paper transition hover:bg-moss-deep disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? <div className="h-5 w-5 animate-spin border-2 border-white/20 border-t-white" /> : '生成三日计划'}
              </button>
            </div>

            <div className="border border-[var(--line)] bg-mist/70 p-5 animate-rise" style={{ animationDelay: '80ms' }}>
              <p className="font-display text-lg font-bold text-ink">教练提示</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                写明可用器械和伤病史，计划会自动调整组数、次数与替代动作，避免无效训练。
              </p>
            </div>
          </div>

          <div className="lg:col-span-8">
            {plan ? (
              <div className="grid gap-4">
                {plan.map((day, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden border border-[var(--line)] bg-paper/85 animate-rise"
                    style={{ animationDelay: `${idx * 70}ms` }}
                  >
                    <div className="flex items-center justify-between border-b border-[var(--line)] bg-mist/50 px-5 py-3">
                      <h4 className="font-display text-lg font-bold text-ink">{day.day}</h4>
                      <span className="bg-moss-soft px-2.5 py-1 text-xs font-semibold text-moss">{day.focus}</span>
                    </div>
                    <div className="divide-y divide-[var(--line)]">
                      {day.exercises.map((ex, i) => (
                        <div key={i} className="flex flex-col justify-between gap-3 px-5 py-4 md:flex-row md:items-center">
                          <div>
                            <p className="font-semibold text-ink">{ex.name}</p>
                            <p className="mt-1 text-xs text-[var(--muted)]">{ex.note}</p>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <span className="bg-mist px-3 py-1 text-xs font-medium text-[var(--muted)]">{ex.sets} 组</span>
                            <span className="bg-mist px-3 py-1 text-xs font-medium text-[var(--muted)]">{ex.reps} 次</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex min-h-[400px] flex-col items-center justify-center border border-dashed border-[var(--line)] bg-mist/40 text-[var(--muted)] animate-rise">
                <Dumbbell className="mb-4 h-12 w-12 opacity-30" />
                <p className="text-sm">个性化训练计划会显示在这里</p>
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'FORM' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="border border-[var(--line)] bg-paper/85 p-5 animate-rise">
            <h3 className="font-display text-xl font-bold text-ink">上传动作照片</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">尽量全身入镜，侧面或 45° 角度更利于判断关节轨迹</p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-ink">动作类型</label>
                <select
                  value={exerciseType}
                  onChange={(e) => setExerciseType(e.target.value)}
                  className="w-full border border-[var(--line)] bg-mist/40 p-2.5 text-sm outline-none focus:border-moss"
                >
                  <option value="深蹲">深蹲</option>
                  <option value="硬拉">硬拉</option>
                  <option value="俯卧撑">俯卧撑</option>
                  <option value="平板支撑">平板支撑</option>
                  <option value="战士二式">战士二式</option>
                </select>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-[var(--line)] p-8 transition hover:bg-mist/50"
              >
                {selectedImage ? (
                  <img src={selectedImage} alt="Preview" className="max-h-64 object-contain" />
                ) : (
                  <>
                    <div className="mb-3 flex h-11 w-11 items-center justify-center bg-mist text-[var(--muted)]">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-ink">点击上传动作帧</p>
                    <p className="mt-1 text-xs text-[var(--muted)]">支持 JPG / PNG</p>
                  </>
                )}
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
              </div>

              <button
                onClick={handleAnalyzeForm}
                disabled={loading || !selectedImage}
                className="flex w-full items-center justify-center bg-ink py-3 text-sm font-semibold text-paper transition hover:bg-moss-deep disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? <div className="h-5 w-5 animate-spin border-2 border-white/20 border-t-white" /> : '分析动作质量'}
              </button>
            </div>
          </div>

          <div className="flex flex-col border border-[var(--line)] bg-ink p-5 text-paper animate-rise" style={{ animationDelay: '90ms' }}>
            <h3 className="mb-5 flex items-center font-display text-xl font-bold">
              <Video className="mr-2 h-5 w-5 text-ember" />
              教练反馈
            </h3>

            <div className="flex-1 overflow-y-auto">
              {formFeedback ? (
                <div>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-white/75">{formFeedback}</div>
                  <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
                    <p className="text-xs text-white/40">这条反馈有帮助吗？</p>
                    <div className="flex gap-2">
                      <button className="p-2 transition hover:bg-white/10">
                        <ThumbsUp className="h-4 w-4 text-emerald-300" />
                      </button>
                      <button className="p-2 transition hover:bg-white/10">
                        <ThumbsDown className="h-4 w-4 text-red-300" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-white/40">
                  <Video className="mb-3 h-8 w-8 opacity-30" />
                  <p className="text-sm">上传照片后会给出评分与改进要点</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkoutTrainer;
