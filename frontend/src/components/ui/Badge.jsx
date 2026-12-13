const VARIANT_CLASSES = {
  neutral: 'border-zinc-700/80 bg-zinc-800/60 text-zinc-300',
  indigo: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
  emerald: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
  lime: 'border-lime-500/35 bg-lime-500/10 text-lime-300',
  blue: 'border-zinc-600/80 bg-zinc-800/80 text-zinc-200',
  amber: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
};

export function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium tracking-wide ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
