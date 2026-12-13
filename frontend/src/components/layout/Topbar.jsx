import { Menu, Terminal } from 'lucide-react';
import { usePeoplePulse } from '../../context/PeoplePulseContext';
import { Badge } from '../ui/Badge';

export function Topbar({ pageTitle, onOpenMobile }) {
  const { provider } = usePeoplePulse();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-zinc-800/90 bg-[#0A0A0B]/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded border border-zinc-800 bg-[#111113] p-1.5 text-zinc-300 hover:bg-zinc-800 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <span className="hidden sm:inline font-mono text-zinc-500">
            PEOPLEPULSE
          </span>
          <span className="hidden sm:inline text-zinc-700">/</span>
          <span className="truncate font-display text-sm font-semibold text-zinc-100">
            {pageTitle}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Badge variant="emerald" className="font-mono">
          <Terminal className="h-3 w-3" />
          {provider}
        </Badge>

        <div className="flex items-center gap-2 rounded border border-zinc-800 bg-[#111113] px-2.5 py-1">
          <span className="h-2 w-2 rounded-full bg-lime-400" />
          <span className="text-xs font-medium text-zinc-200">
            Priya Deshmukh
          </span>
          <span className="hidden md:inline font-mono text-[10px] text-zinc-500">
            · Lead Recruiter
          </span>
        </div>
      </div>
    </header>
  );
}
