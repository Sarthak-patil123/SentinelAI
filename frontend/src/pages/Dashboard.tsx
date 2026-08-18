import { MetricCard } from '../components/common/MetricCard';
import { ShieldCheck, AlertTriangle, Cpu, Terminal } from 'lucide-react';

export const Dashboard = () => {
  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div className="glass-panel rounded-3xl p-8 relative overflow-hidden bg-gradient-to-r from-indigo-950/40 via-surface-50/80 to-surface-50/40">
        <div className="max-w-3xl space-y-3 relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
            <span>🛡️ Enterprise AI Agent Evaluation Framework</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Test Agent Reliability, Tool Fidelity & Safety Before Deployment
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            SentinelAI automatically extracts tool capabilities, conducts static pre-flight risk linting, executes benchmark suites inside a deterministic sandbox, and pinpoints failure modes.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard
          title="Overall Reliability"
          value="94.2%"
          subtitle="Benchmark Average"
          icon={ShieldCheck}
          color="emerald"
        />
        <MetricCard
          title="Static Risk Audits"
          value="12 Agents"
          subtitle="4 Critical Flags Detected"
          icon={AlertTriangle}
          color="amber"
        />
        <MetricCard
          title="Sandboxed Executions"
          value="1,420"
          subtitle="Zero Real-World Blast"
          icon={Cpu}
          color="indigo"
        />
        <MetricCard
          title="Failure Classifications"
          value="6 Categories"
          subtitle="Deterministic + Semantic"
          icon={Terminal}
          color="cyan"
        />
      </div>
    </div>
  );
};
