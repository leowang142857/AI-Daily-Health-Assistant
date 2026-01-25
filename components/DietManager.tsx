import React, { useState, useRef } from 'react';
import { Camera, Plus, ChevronRight, PieChart } from 'lucide-react';
import { ResponsiveContainer, PieChart as RePie, Pie, Cell, Tooltip, Legend } from 'recharts';
import { analyzeFoodImage, fileToGenerativePart } from '../services/geminiService';
import { FoodItem, FeedbackType } from '../types';

const COLORS = ['#14b8a6', '#f59e0b', '#ef4444']; // Teal, Amber, Red

const DietManager: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [analyzedFood, setAnalyzedFood] = useState<FoodItem | null>(null);
  const [history, setHistory] = useState<FoodItem[]>([]);
  const [feedback, setFeedback] = useState<FeedbackType>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLoading(true);
      setFeedback(null);
      try {
        const base64 = await fileToGenerativePart(file);
        const jsonStr = await analyzeFoodImage(base64);
        const data = JSON.parse(jsonStr.replace(/```json/g, '').replace(/```/g, ''));
        setAnalyzedFood(data);
      } catch (err) {
        console.error(err);
        alert("Could not analyze food image. Try a clearer photo.");
      } finally {
        setLoading(false);
      }
    }
  };

  const saveFood = () => {
    if (analyzedFood) {
      setHistory(prev => [analyzedFood, ...prev]);
      setAnalyzedFood(null);
    }
  };

  // Calculate totals
  const totalCalories = history.reduce((acc, item) => acc + item.calories, 0);
  const totalMacros = history.reduce((acc, item) => ({
    protein: acc.protein + item.protein,
    carbs: acc.carbs + item.carbs,
    fat: acc.fat + item.fat
  }), { protein: 0, carbs: 0, fat: 0 });

  const chartData = [
    { name: 'Protein', value: totalMacros.protein },
    { name: 'Carbs', value: totalMacros.carbs },
    { name: 'Fat', value: totalMacros.fat },
  ];

  const hasData = chartData.some(d => d.value > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Input Section */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-800">Meal Scanner</h2>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-colors shadow-lg shadow-teal-500/20"
            >
              <Camera className="w-4 h-4 mr-2" />
              Snap Meal
            </button>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
          </div>

          {loading && (
            <div className="flex flex-col items-center justify-center py-12">
               <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mb-4"></div>
               <p className="text-slate-500 text-sm animate-pulse">Analyzing nutritional content...</p>
            </div>
          )}

          {!loading && analyzedFood && (
            <div className="animate-in fade-in zoom-in duration-300">
               <div className="flex flex-col md:flex-row gap-6 bg-slate-50 rounded-xl p-5 border border-slate-100">
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                       <h3 className="text-xl font-bold text-slate-900">{analyzedFood.name}</h3>
                       <span className="px-3 py-1 bg-teal-100 text-teal-800 text-xs font-bold rounded-full">
                         {analyzedFood.calories} kcal
                       </span>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 mt-4">
                       <div className="bg-white p-2 rounded border border-slate-100 text-center">
                          <p className="text-xs text-slate-400 uppercase font-bold">Protein</p>
                          <p className="font-semibold text-slate-700">{analyzedFood.protein}g</p>
                       </div>
                       <div className="bg-white p-2 rounded border border-slate-100 text-center">
                          <p className="text-xs text-slate-400 uppercase font-bold">Carbs</p>
                          <p className="font-semibold text-slate-700">{analyzedFood.carbs}g</p>
                       </div>
                       <div className="bg-white p-2 rounded border border-slate-100 text-center">
                          <p className="text-xs text-slate-400 uppercase font-bold">Fat</p>
                          <p className="font-semibold text-slate-700">{analyzedFood.fat}g</p>
                       </div>
                    </div>

                    <div className="mt-4 bg-yellow-50 p-3 rounded-lg border border-yellow-100">
                       <p className="text-sm text-yellow-800">💡 {analyzedFood.advice}</p>
                    </div>

                    <div className="mt-4 flex justify-between items-center">
                       <div className="flex space-x-2 text-xs text-slate-400">
                          <span>Feedback:</span>
                          <button onClick={() => setFeedback('useful')} className={`hover:text-teal-600 ${feedback === 'useful' ? 'text-teal-600 font-bold' : ''}`}>Useful</button>
                          <span>•</span>
                          <button onClick={() => setFeedback('useless')} className={`hover:text-red-600 ${feedback === 'useless' ? 'text-red-600 font-bold' : ''}`}>Not Useful</button>
                       </div>
                       <button 
                        onClick={saveFood}
                        className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2 rounded-lg text-sm font-medium"
                       >
                         Track This Meal
                       </button>
                    </div>
                  </div>
               </div>
            </div>
          )}

          {!loading && !analyzedFood && (
            <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-xl">
              <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-3">
                 <Plus className="w-8 h-8 text-teal-300" />
              </div>
              <p className="text-slate-400 text-sm">Upload a photo to detect calories instantly.</p>
            </div>
          )}
        </div>

        {/* History */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 mb-4">Today's Log</h3>
          {history.length === 0 ? (
            <p className="text-sm text-slate-400 italic">No meals logged yet today.</p>
          ) : (
            <div className="space-y-3">
              {history.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg transition-colors border-b border-slate-50 last:border-0">
                   <div>
                      <p className="font-medium text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.calories} kcal</p>
                   </div>
                   <div className="flex space-x-2 text-xs text-slate-400">
                      <span>P: {item.protein}</span>
                      <span>C: {item.carbs}</span>
                      <span>F: {item.fat}</span>
                   </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stats Sidebar */}
      <div className="space-y-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 min-h-[300px] flex flex-col">
          <h3 className="font-bold text-slate-800 mb-2">Macro Breakdown</h3>
          <div className="flex-1 flex items-center justify-center">
            {hasData ? (
               <ResponsiveContainer width="100%" height={250}>
               <RePie data={chartData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                 {chartData.map((entry, index) => (
                   <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                 ))}
                 <Tooltip />
                 <Legend verticalAlign="bottom" height={36}/>
               </RePie>
             </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-400">
                <PieChart className="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p className="text-xs">Log food to see breakdown</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-teal-900 rounded-2xl p-6 text-white shadow-xl">
           <p className="text-teal-200 text-xs font-bold uppercase tracking-wider mb-1">Total Calories</p>
           <div className="flex items-end space-x-2 mb-4">
              <span className="text-4xl font-bold">{totalCalories}</span>
              <span className="text-teal-300 mb-1">/ 2400 kcal</span>
           </div>
           <div className="w-full bg-teal-800 h-2 rounded-full overflow-hidden">
              <div className="bg-teal-400 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min((totalCalories/2400)*100, 100)}%` }}></div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default DietManager;
