import React, { useState, useRef } from 'react';
import { Dumbbell, Upload, Check, ChevronRight, Video, Sparkles, ThumbsUp, ThumbsDown } from 'lucide-react';
import { generateWorkoutPlan, analyzeWorkoutForm, fileToGenerativePart } from '../services/geminiService';
import { WorkoutPlan } from '../types';

const WorkoutTrainer: React.FC = () => {
  const [mode, setMode] = useState<'PLAN' | 'FORM'>('PLAN');
  const [goal, setGoal] = useState('');
  const [plan, setPlan] = useState<WorkoutPlan[] | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Form Check State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [formFeedback, setFormFeedback] = useState<string>('');
  const [exerciseType, setExerciseType] = useState('Squat');

  const handleGeneratePlan = async () => {
    if (!goal) return;
    setLoading(true);
    try {
      const jsonStr = await generateWorkoutPlan(goal);
      const parsed = JSON.parse(jsonStr.replace(/```json/g, '').replace(/```/g, ''));
      setPlan(parsed);
    } catch (e) {
      alert("Failed to generate plan. Please try again.");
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
    } catch (e) {
      alert("Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Mode Switcher */}
      <div className="flex space-x-1 bg-white p-1 rounded-xl shadow-sm border border-slate-200 w-fit">
        <button
          onClick={() => setMode('PLAN')}
          className={`px-5 py-2.5 text-sm font-medium rounded-lg transition-all ${mode === 'PLAN' ? 'bg-teal-50 text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
        >
          Plan Generator
        </button>
        <button
          onClick={() => setMode('FORM')}
          className={`px-5 py-2.5 text-sm font-medium rounded-lg transition-all ${mode === 'FORM' ? 'bg-teal-50 text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
        >
          Form Analysis
        </button>
      </div>

      {mode === 'PLAN' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="text-lg font-bold text-slate-800 mb-4">Define Your Goal</h3>
              <div className="space-y-4">
                <textarea
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g., I have 30 mins a day, want to build glutes, and have a pair of dumbbells. I also have mild knee pain."
                  className="w-full h-32 p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none text-slate-700 placeholder:text-slate-400 text-sm"
                />
                <button
                  onClick={handleGeneratePlan}
                  disabled={loading || !goal}
                  className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white py-3 rounded-xl font-semibold transition-all flex justify-center items-center shadow-lg shadow-teal-500/20"
                >
                  {loading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : 'Generate Plan with AI'}
                </button>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-2xl text-white shadow-lg">
              <Sparkles className="w-8 h-8 mb-4 opacity-80" />
              <h4 className="font-bold text-lg mb-2">Pro Tip</h4>
              <p className="text-indigo-100 text-sm leading-relaxed">
                Be specific about your equipment and injuries. Gemini will tailor the sets, reps, and modifications specifically for you.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8">
            {plan ? (
              <div className="grid gap-6">
                {plan.map((day, idx) => (
                  <div key={idx} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                      <h4 className="font-bold text-slate-800">{day.day}</h4>
                      <span className="text-xs font-semibold px-2.5 py-1 bg-teal-100 text-teal-700 rounded-full">{day.focus}</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {day.exercises.map((ex, i) => (
                        <div key={i} className="p-4 hover:bg-slate-50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <p className="font-semibold text-slate-900">{ex.name}</p>
                            <p className="text-xs text-slate-500 mt-1">{ex.note}</p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="px-3 py-1 bg-slate-100 rounded text-xs font-medium text-slate-600">
                              {ex.sets} Sets
                            </div>
                            <div className="px-3 py-1 bg-slate-100 rounded text-xs font-medium text-slate-600">
                              {ex.reps} Reps
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                <Dumbbell className="w-16 h-16 text-slate-200 mb-4" />
                <p>Your personalized workout plan will appear here</p>
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'FORM' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="text-lg font-bold text-slate-800 mb-4">Analyze Your Form</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Exercise Type</label>
                  <select 
                    value={exerciseType} 
                    onChange={(e) => setExerciseType(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:border-teal-500"
                  >
                    <option value="Squat">Squat</option>
                    <option value="Deadlift">Deadlift</option>
                    <option value="Push Up">Push Up</option>
                    <option value="Plank">Plank</option>
                    <option value="Yoga Warrior II">Yoga Warrior II</option>
                  </select>
                </div>

                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors group"
                >
                  {selectedImage ? (
                    <img src={selectedImage} alt="Preview" className="max-h-64 rounded-lg shadow-sm" />
                  ) : (
                    <>
                      <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3 group-hover:bg-white group-hover:shadow-sm transition-all">
                        <Upload className="w-6 h-6 text-slate-400" />
                      </div>
                      <p className="text-sm font-medium text-slate-600">Click to upload photo or frame</p>
                      <p className="text-xs text-slate-400 mt-1">Supports JPG, PNG</p>
                    </>
                  )}
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                </div>

                <button
                  onClick={handleAnalyzeForm}
                  disabled={loading || !selectedImage}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white py-3 rounded-xl font-semibold transition-all flex justify-center items-center"
                >
                  {loading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : 'Analyze Form'}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl flex flex-col">
            <h3 className="text-lg font-bold mb-6 flex items-center">
              <Video className="w-5 h-5 mr-2 text-indigo-400" />
              AI Coach Feedback
            </h3>
            
            <div className="flex-1 overflow-y-auto">
              {formFeedback ? (
                <div className="prose prose-invert max-w-none">
                  <div className="whitespace-pre-wrap text-slate-300 text-sm leading-relaxed">
                    {formFeedback}
                  </div>
                  
                  <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between">
                     <p className="text-xs text-slate-500">Was this helpful?</p>
                     <div className="flex space-x-2">
                        <button className="p-2 hover:bg-white/10 rounded-full transition-colors"><ThumbsUp className="w-4 h-4 text-green-400" /></button>
                        <button className="p-2 hover:bg-white/10 rounded-full transition-colors"><ThumbsDown className="w-4 h-4 text-red-400" /></button>
                     </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-600">
                  <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                    <Video className="w-8 h-8 opacity-20" />
                  </div>
                  <p>Upload a photo to receive professional form critique.</p>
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
