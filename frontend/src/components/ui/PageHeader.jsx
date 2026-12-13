export function PageHeader({ title, description, rightSlot }) {
  return (
    <div className="flex flex-col gap-3 border-b border-zinc-800/90 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-zinc-400 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {rightSlot && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {rightSlot}
        </div>
      )}
    </div>
  );
}
