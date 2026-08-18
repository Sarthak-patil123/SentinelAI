import { useState } from 'react';
import { Navbar } from './components/common/Navbar';
import { Dashboard } from './pages/Dashboard';
import { AgentDetail } from './pages/AgentDetail';
import { EvaluationRun } from './pages/EvaluationRun';
import { ScorecardView } from './pages/ScorecardView';
import { BenchmarkExplorer } from './pages/BenchmarkExplorer';

export function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col font-sans">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {activeTab === 'dashboard' && <Dashboard onNavigate={setActiveTab} />}
        {activeTab === 'agents' && <AgentDetail />}
        {activeTab === 'evaluation' && <EvaluationRun />}
        {activeTab === 'scorecard' && <ScorecardView />}
        {activeTab === 'benchmarks' && <BenchmarkExplorer />}
      </main>

      <footer className="border-t border-white/5 py-4 px-6 text-center text-xs text-slate-500">
        <p>SentinelAI Engine • Problem Statement 4 Hackathon Prototype • Zero-Blast-Radius AI Agent Evaluation</p>
      </footer>
    </div>
  );
}

export default App;
