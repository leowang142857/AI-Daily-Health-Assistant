import React from 'react';
import { ViewState } from '../types';
import { ArrowRight, Activity, TrendingUp, Calendar } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  onNavigate: (view: ViewState) => void;
}

const data = [
  { name: 'Mon', score: 65 },
  { name: 'Tue', score: 59 },
  { name: 'Wed', score: 80 },
  { name: 'Thu', score: 81 },
  { name: 'Fri', score: 86 },
  { name: 'Sat', score: 90 },
  { name: 'Sun', score: 94 },
];

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl">
        <div className="relative z-10 max-w-lg">
          <h2 className="text-3xl font-bold mb-2">Good Morning, Alex!</h2>
          <p className="text-slate-300 mb-6 leading-relaxed">
            Your posture score improved by <span className="text-teal-400 font-bold">+12%</span> this week. 
            You have a leg workout scheduled for today. Ready to start?
          </p>
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={() => onNavigate(ViewState.WORKOUT)}
              className="bg-teal-500 hover:bg-teal-400 text-white px-6 py-2.5 rounded-xl font-semibold transition-all shadow-lg shadow-teal-500/30"
            >
              Start Workout
            </button>
            <button 
              onClick={() => onNavigate(ViewState.POSTURE)}
              className="bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white px-6 py-2.5 rounded-xl font-semibold transition-all border border-white/10"
            >
              Check Posture
            </button>
          </div>
        </div>
        
        {/* Decorative Background */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/20 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3"></div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Posture Score', val: '86/100', trend: '+4%', icon: Activity, color: 'text-teal-600', bg: 'bg-teal-50' },
          { label: 'Workout Time', val: '45m', trend: '-10%', icon: TrendingUp, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Calories', val: '1,240', trend: 'On Track', icon: Activity, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Streak', val: '12 Days', trend: 'Best!', icon: Calendar, color: 'text-pink-600', bg: 'bg-pink-50' },
        ].map((stat, i) => {
           const Icon = stat.icon;
           return (
             <div key={i} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                   <div className={`p-2.5 rounded-xl ${stat.bg} ${stat.color}`}>
                      <Icon className="w-5 h-5" />
                   </div>
                   <span className={`text-xs font-bold px-2 py-1 rounded-full ${stat.trend.includes('+') || stat.trend === 'On Track' || stat.trend === 'Best!' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {stat.trend}
                   </span>
                </div>
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">{stat.label}</p>
                <p className="text-2xl font-bold text-slate-800 mt-1">{stat.val}</p>
             </div>
           );
        })}
      </div>

      {/* Chart Section */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-slate-800">Health Consistency</h3>
          <select className="bg-slate-50 border-none text-sm text-slate-600 rounded-lg p-2 outline-none">
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
          </select>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0d9488" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#0d9488" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }}
              />
              <Area 
                type="monotone" 
                dataKey="score" 
                stroke="#0d9488" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorScore)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
