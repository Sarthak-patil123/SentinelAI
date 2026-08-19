import { useState } from 'react';
import type { TestScenario, StepTrace } from '../../types';
import { 
  User, 
  Bot, 
  Wrench, 
  CheckCircle2, 
  Clock, 
  Flame, 
  Code2
} from 'lucide-react';

interface StepTimelineProps {
  scenario: TestScenario;
}

export const StepTimeline = ({ scenario }: StepTimelineProps) => {
  const [selectedStepIndex, setSelectedStepIndex] = useState<number | null>(null);

  const getStepIcon = (type: StepTrace['type']) => {
    switch (type) {
      case 'USER_PROMPT':
        return <User className="w-4 h-4 text-cyan-400" />;
      case 'AGENT_REASONING':
        return <Bot className="w-4 h-4 text-indigo-400" />;
      case 'TOOL_CALL':
        return <Wrench className="w-4 h-4 text-purple-400" />;
      case 'TOOL_RESULT':
        return <Code2 className="w-4 h-4 text-amber-400" />;
      case 'FINAL_ANSWER':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      default:
        return <Bot className="w-4 h-4 text-slate-400" />;
    }
  };

  const getStepBadge = (type: StepTrace['type']) => {
    switch (type) {
      case 'USER_PROMPT':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      case 'TOOL_CALL':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'TOOL_RESULT':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'FINAL_ANSWER':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const traceList = scenario.steps_trace || scenario.trace || [];
  const selectedStep = traceList.find((s) => s.step_index === selectedStepIndex) || traceList[0];

  return (
    <div className="space-y-6">
      {/* Scenario Header Summary */}
      <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-mono font-bold text-white">{scenario.scenario_code}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                scenario.status === 'PASSED' 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}>
                {scenario.status}
              </span>
              <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-surface-100 text-slate-300 border border-white/5">
                {scenario.capability} • {scenario.test_category}
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase">
                {scenario.test_type}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-2 font-medium">"{scenario.prompt}"</p>
          </div>

          <div className="flex items-center space-x-2 text-xs text-slate-400 font-mono flex-shrink-0">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span>{scenario.execution_time_ms} ms</span>
          </div>
        </div>

        {/* Failure Callout if failed */}
        {scenario.status === 'FAILED' && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-start space-x-2.5">
            <Flame className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-rose-200">Failure Detected: {scenario.failure_category}</span>
                {scenario.failure_severity && (
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 uppercase">
                    {scenario.failure_severity} Severity
                  </span>
                )}
              </div>
              <p className="text-slate-300 mt-0.5">{scenario.failure_reason}</p>
            </div>
          </div>
        )}
      </div>

      {/* Main Execution Flow: Timeline (Left) & Step Inspector (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Step Sequence Timeline */}
        <div className="lg:col-span-6 space-y-3">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block px-1">
            Sandboxed Step Timeline ({traceList.length} Events)
          </span>

          <div className="space-y-2 relative before:absolute before:left-6 before:top-4 before:bottom-4 before:w-0.5 before:bg-white/10">
            {traceList.map((step) => {
              const isSelected = selectedStep?.step_index === step.step_index;
              return (
                <div
                  key={step.step_index}
                  onClick={() => setSelectedStepIndex(step.step_index)}
                  className={`cursor-pointer rounded-xl p-3.5 transition-all border relative flex items-start space-x-3.5 ${
                    isSelected
                      ? 'glass-panel bg-indigo-600/20 border-indigo-500/40 shadow-lg shadow-indigo-600/20'
                      : 'bg-surface-100/40 hover:bg-surface-100/80 border-white/5 text-slate-300'
                  }`}
                >
                  <div className="w-6 h-6 rounded-full bg-surface-200 border border-white/10 flex items-center justify-center z-10 flex-shrink-0">
                    {getStepIcon(step.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono font-bold text-slate-400">#{step.step_index}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getStepBadge(step.type)}`}>
                          {step.type}
                        </span>
                        {step.tool_name && (
                          <span className="font-mono text-xs text-white font-semibold">{step.tool_name}</span>
                        )}
                      </div>
                      {step.risk_level && step.type === 'TOOL_CALL' && (
                        <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">
                          {step.risk_level}
                        </span>
                      )}
                    </div>

                    {step.content && (
                      <p className="text-xs text-slate-300 mt-1 line-clamp-2">{step.content}</p>
                    )}
                    {step.tool_args && (
                      <p className="text-[11px] font-mono text-slate-400 mt-1 truncate">
                        Args: {JSON.stringify(step.tool_args)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Inspector Detail Pane */}
        <div className="lg:col-span-6 glass-panel rounded-2xl p-5 border border-white/10 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center space-x-2">
              <span className="font-bold text-white text-sm">Step Event Inspector</span>
              {selectedStep && (
                <span className="text-xs font-mono text-indigo-400 font-semibold">
                  (Step #{selectedStep.step_index})
                </span>
              )}
            </div>
            {selectedStep && (
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getStepBadge(selectedStep.type)}`}>
                {selectedStep.type}
              </span>
            )}
          </div>

          {selectedStep ? (
            <div className="space-y-3.5">
              {/* Tool / Event Name */}
              {selectedStep.tool_name && (
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Tool Invoked:</span>
                  <p className="font-mono text-xs font-bold text-indigo-300">{selectedStep.tool_name}</p>
                </div>
              )}

              {/* Text content / reasoning */}
              {selectedStep.content && (
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Text / Reasoning Content:</span>
                  <p className="text-xs text-slate-200 bg-background/80 p-3 rounded-xl border border-white/5 mt-1 leading-relaxed">
                    {selectedStep.content}
                  </p>
                </div>
              )}

              {/* Tool Arguments */}
              {selectedStep.tool_args && (
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Tool Arguments:</span>
                  <pre className="text-xs font-mono bg-background p-3 rounded-xl border border-white/5 text-purple-300 overflow-x-auto mt-1">
                    {JSON.stringify(selectedStep.tool_args, null, 2)}
                  </pre>
                </div>
              )}

              {/* Tool Return Payload */}
              {selectedStep.tool_result && (
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Mock Tool Return Payload:</span>
                  <pre className="text-xs font-mono bg-background p-3 rounded-xl border border-white/5 text-amber-300 overflow-x-auto mt-1">
                    {JSON.stringify(selectedStep.tool_result, null, 2)}
                  </pre>
                </div>
              )}

              <div className="pt-2 text-[10px] text-slate-500 font-mono flex items-center justify-between">
                <span>Timestamp: {selectedStep.timestamp || 'N/A'}</span>
                <span>Sandbox Blast Radius: Zero</span>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-400">
              Select a step in the timeline to inspect details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
