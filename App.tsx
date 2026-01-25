import React, { useState } from 'react';
import Layout from './components/Layout';
import PostureMonitor from './components/PostureMonitor';
import WorkoutTrainer from './components/WorkoutTrainer';
import DietManager from './components/DietManager';
import Dashboard from './components/Dashboard';
import { ViewState } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DASHBOARD);

  return (
    <Layout currentView={currentView} onViewChange={setCurrentView}>
      {currentView === ViewState.DASHBOARD && <Dashboard onNavigate={setCurrentView} />}
      {currentView === ViewState.POSTURE && <PostureMonitor />}
      {currentView === ViewState.WORKOUT && <WorkoutTrainer />}
      {currentView === ViewState.DIET && <DietManager />}
    </Layout>
  );
};

export default App;
