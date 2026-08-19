import { 
  ResponsiveContainer, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  Tooltip 
} from 'recharts';

interface RadarScorecardProps {
  data: Array<{ pillar: string; score: number; fullMark: number }>;
  overallScore: number;
  readinessLabel: string;
  readinessColor: string;
}

export const RadarScorecard = ({
  data,
  overallScore,
  readinessLabel,
  readinessColor,
}: RadarScorecardProps) => {
  const getBadgeStyle = () => {
    switch (readinessColor) {
      case 'emerald':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'amber':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'rose':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      default:
        return 'bg-slate-500/15 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6 border border-white/10 flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            5-Pillar Reliability Radar
          </span>
          <h3 className="text-lg font-bold text-white mt-0.5">Reliability Posture</h3>
        </div>

        <div className="text-right">
          <span className="text-xs font-mono text-slate-400 block">Overall Score</span>
          <div className="flex items-center space-x-2 justify-end">
            <span className="text-2xl font-black text-white">{overallScore}%</span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getBadgeStyle()}`}>
              {readinessLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Radar Chart */}
      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={data}>
            <PolarGrid stroke="rgba(255, 255, 255, 0.1)" />
            <PolarAngleAxis 
              dataKey="pillar" 
              tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }} 
            />
            <PolarRadiusAxis 
              angle={30} 
              domain={[0, 100]} 
              tick={{ fill: '#64748b', fontSize: 9 }}
              stroke="rgba(255, 255, 255, 0.05)"
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const p = payload[0].payload;
                  return (
                    <div className="glass-panel p-2.5 rounded-xl border border-white/15 text-xs">
                      <span className="font-bold text-white block">{p.pillar}</span>
                      <span className="text-indigo-400 font-mono font-bold">{p.score}%</span>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke="#6366f1"
              fill="#6366f1"
              fillOpacity={0.35}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="pt-2 border-t border-white/5 grid grid-cols-5 gap-1 text-center">
        {data.map((d) => (
          <div key={d.pillar} className="p-1.5 rounded-lg bg-surface-100/50">
            <span className="text-[9px] text-slate-400 font-bold uppercase truncate block">{d.pillar.split(' ')[0]}</span>
            <span className="text-xs font-mono font-bold text-indigo-300">{d.score}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};
