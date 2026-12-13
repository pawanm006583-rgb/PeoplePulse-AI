export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-md border border-zinc-800/90 bg-[#111113] transition-colors duration-150 ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 px-5 py-3.5 ${className}`}
    >
      <div className="min-w-0">
        <h2 className="font-display text-sm font-semibold tracking-tight text-zinc-100">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-zinc-400 leading-snug">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardBody({ children, className = '' }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
