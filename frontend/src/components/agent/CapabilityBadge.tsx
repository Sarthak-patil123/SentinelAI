import type { Capability } from '../../types';

interface CapabilityBadgeProps {
  capability: Capability;
  size?: 'sm' | 'md';
}

export const CapabilityBadge = ({ capability, size = 'sm' }: CapabilityBadgeProps) => {
  const styles: Record<Capability, string> = {
    Delete: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    Share: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    Search: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    Schedule: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    Write: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    Read: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  };

  const icons: Record<Capability, string> = {
    Delete: '🗑️',
    Share: '🔗',
    Search: '🔍',
    Schedule: '📅',
    Write: '✍️',
    Read: '📖',
  };

  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center space-x-1.5 rounded-md font-medium border ${styles[capability] || 'bg-slate-500/10 text-slate-400 border-slate-500/20'} ${sizeClass}`}
    >
      <span>{icons[capability]}</span>
      <span>{capability}</span>
    </span>
  );
};
