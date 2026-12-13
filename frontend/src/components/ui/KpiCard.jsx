import { Card } from './Card';

export function KpiCard({ label, value, subtext, icon: Icon, badge }) {
  return (
    <Card className="p-4 hover:border-zinc-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            {label}
          </p>
          <p className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-white tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      {(subtext || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-800/70 pt-2 text-xs">
          <span className="truncate text-zinc-400">{subtext}</span>
          {badge}
        </div>
      )}
    </Card>
  );
}
