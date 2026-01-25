import React from 'react';
import { ViewState } from '../types';
import { Activity, Armchair, Dumbbell, Utensils, HeartPulse } from 'lucide-react';

interface LayoutProps {
  currentView: ViewState;
  onViewChange: (view: ViewState) => void;
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ currentView, onViewChange, children }) => {
  const navItems = [
    { id: ViewState.DASHBOARD, label: 'Dashboard', icon: Activity },
    { id: ViewState.POSTURE, label: 'Posture Monitor', icon: Armchair },
    { id: ViewState.WORKOUT, label: 'Trainer', icon: Dumbbell },
    { id: ViewState.DIET, label: 'Diet Manager', icon: Utensils },
  ];

  return (
    <div className="flex h-full w-full bg-slate-50 text-slate-800">
      {/* Sidebar */}
      <aside className="w-20 lg:w-64 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 transition-all duration-300">
        <div>
          <div className="h-16 flex items-center justify-center lg:justify-start lg:px-6 border-b border-slate-100">
            <HeartPulse className="w-8 h-8 text-teal-600" />
            <span className="hidden lg:block ml-3 font-bold text-xl text-slate-800 tracking-tight">ZenHealth</span>
          </div>
          <nav className="p-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onViewChange(item.id)}
                  className={`w-full flex items-center justify-center lg:justify-start p-3 rounded-xl transition-all duration-200 group ${
                    isActive 
                      ? 'bg-teal-50 text-teal-700 shadow-sm' 
                      : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-6 h-6 ${isActive ? 'text-teal-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                  <span className={`hidden lg:block ml-3 font-medium ${isActive ? 'font-semibold' : ''}`}>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 hidden lg:block">
          <div className="bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl p-4 text-white shadow-lg shadow-teal-500/20">
            <p className="text-xs font-medium opacity-80 mb-1">Daily Status</p>
            <p className="font-semibold">Keep it up!</p>
            <div className="mt-3 w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
              <div className="bg-white h-full w-[75%] rounded-full"></div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative scroll-smooth">
        <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-800 capitalize">
            {currentView.toLowerCase().replace('_', ' ')}
          </h1>
          <div className="flex items-center space-x-4">
             <div className="hidden md:flex items-center text-sm font-medium text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
                <span>🔥 1,240 kcal burned</span>
             </div>
             <button className="h-10 w-10 rounded-full bg-slate-200 overflow-hidden border-2 border-white shadow-sm">
                <img src="https://picsum.photos/100/100" alt="User" className="h-full w-full object-cover" />
             </button>
          </div>
        </header>
        <div className="p-6 max-w-7xl mx-auto pb-24">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
