import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface Props {
  completed: number;
  total: number;
}

export const DoneProgressIndicator: React.FC<Props> = ({ completed, total }) => {
  if (total === 0) return null;

  const percentage = Math.min(100, Math.round((completed / total) * 100));
  const isComplete = completed >= total && total > 0;

  return (
    <div className="flex items-center gap-3 bg-surface border border-border px-4 py-2.5 rounded-card shadow-card animate-slide-right">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-text-primary">
        <CheckCircle2 className={`w-4 h-4 ${isComplete ? 'text-success-text' : 'text-primary'}`} />
        <span>Done today: {completed} of {total}</span>
      </div>
      <div className="w-24 sm:w-32 bg-surface-subtle h-2.5 rounded-full overflow-hidden border border-border/60">
        <div
          className={`h-full transition-all duration-500 ease-out rounded-full animate-shimmer ${
            isComplete ? 'bg-success' : 'bg-gradient-to-r from-primary via-info to-primary'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-xs font-mono font-bold text-primary tabular-nums">
        {percentage}%
      </span>
    </div>
  );
};
