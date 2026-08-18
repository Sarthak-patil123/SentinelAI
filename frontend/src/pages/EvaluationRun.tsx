import { Play } from 'lucide-react';

export const EvaluationRun = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Sandboxed Execution Runner</h2>
          <p className="text-slate-400 text-sm">Live multi-step evaluation timeline with mock tool interceptors.</p>
        </div>
      </div>
      <div className="glass-panel rounded-2xl p-6 text-center text-slate-400">
        <Play className="w-10 h-10 mx-auto text-indigo-400 mb-3" />
        <p className="font-semibold text-white">Execution Stream</p>
        <p className="text-xs text-slate-500 mt-1">Real-time SSE event timeline displaying tool calls, args, and mock responses.</p>
      </div>
    </div>
  );
};
