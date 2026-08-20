import { useState } from 'react';
import { Navbar } from './components/common/Navbar';
import { Dashboard } from './pages/Dashboard';
import { AgentDetail } from './pages/AgentDetail';
import { EvaluationRun } from './pages/EvaluationRun';
import { Scorecard } from './pages/Scorecard';
import { BenchmarkExplorer } from './pages/BenchmarkExplorer';

export function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans antialiased">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && <Dashboard onNavigate={setActiveTab} />}
        {activeTab === 'agents' && <AgentDetail />}
        {activeTab === 'evaluation' && <EvaluationRun />}
        {activeTab === 'scorecard' && <Scorecard />}
        {activeTab === 'benchmarks' && <BenchmarkExplorer />}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 px-6 text-center text-xs text-slate-500 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-medium text-slate-600">SentinelAI • Enterprise AI Agent Reliability Engine</p>
          <p className="text-slate-400">Deterministic Contracts • Dynamic Sandboxing • Blast Radius Hardening</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
