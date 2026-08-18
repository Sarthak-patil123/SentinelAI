import { Upload } from 'lucide-react';

export const AgentDetail = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Agent Upload & Pre-Flight Risk Linter</h2>
          <p className="text-slate-400 text-sm">Upload JSON agent definitions and perform static capability linting.</p>
        </div>
      </div>
      <div className="glass-panel rounded-2xl p-6 text-center text-slate-400">
        <Upload className="w-10 h-10 mx-auto text-indigo-400 mb-3" />
        <p className="font-semibold text-white">Upload Agent Configuration Manifest</p>
        <p className="text-xs text-slate-500 mt-1">JSON Schema validation, capability detection, and static linter audits.</p>
      </div>
    </div>
  );
};
