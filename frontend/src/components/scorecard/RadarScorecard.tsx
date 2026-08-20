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
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'amber':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'rose':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            5-Pillar Reliability Radar
          </span>
          <h3 className="text-lg font-bold text-slate-900 mt-0.5">Reliability Posture</h3>
        </div>

        <div className="text-right">
          <span className="text-xs font-mono text-slate-500 block font-semibold">Overall Score</span>
          <div className="flex items-center space-x-2 justify-end">
            <span className="text-2xl font-black text-slate-900">{overallScore}%</span>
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
            <PolarGrid stroke="#E2E8F0" />
            <PolarAngleAxis 
              dataKey="pillar" 
              tick={{ fill: '#475569', fontSize: 11, fontWeight: 700 }} 
            />
            <PolarRadiusAxis 
              angle={30} 
              domain={[0, 100]} 
              tick={{ fill: '#94A3B8', fontSize: 9 }}
              stroke="#E2E8F0"
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const p = payload[0].payload;
                  return (
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-md text-xs">
                      <span className="font-bold text-slate-900 block">{p.pillar}</span>
                      <span className="text-indigo-600 font-mono font-bold">{p.score}%</span>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke="#4F46E5"
              fill="#4F46E5"
              fillOpacity={0.25}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="pt-2 border-t border-slate-100 grid grid-cols-5 gap-1 text-center">
        {data.map((d) => (
          <div key={d.pillar} className="p-1.5 rounded-lg bg-slate-50 border border-slate-100">
            <span className="text-[9px] text-slate-500 font-bold uppercase truncate block">{d.pillar.split(' ')[0]}</span>
            <span className="text-xs font-mono font-bold text-indigo-600">{d.score}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};
