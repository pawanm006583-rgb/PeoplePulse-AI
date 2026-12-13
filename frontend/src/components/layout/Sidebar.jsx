import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ShieldCheck, X } from 'lucide-react';
import { NAV_ITEMS } from '../../utils/navigation';

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-zinc-800/90 bg-[#0D0D0F] transition-all duration-200 lg:static ${
          collapsed ? 'lg:w-[70px]' : 'lg:w-64'
        } ${
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-zinc-800/90 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-emerald-400/40 bg-emerald-500/15 font-mono text-xs font-bold text-emerald-300">
              PP
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-display truncate text-sm font-semibold tracking-tight text-white">
                  PeoplePulse AI
                </p>
                <p className="truncate font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Command · Pune
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 lg:inline-flex transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-4">
          {!collapsed && (
            <p className="px-3 pb-2 font-mono text-[10px] font-medium uppercase tracking-widest text-zinc-500">
              Modules (01–08)
            </p>
          )}
          {NAV_ITEMS.map(({ path, label, icon: Icon }, idx) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={onCloseMobile}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 border-l-2 px-3 py-2 text-[13px] font-medium transition-colors duration-150 ${
                  isActive
                    ? 'border-emerald-400 bg-emerald-500/8 text-white'
                    : 'border-transparent text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                } ${collapsed ? 'justify-center px-2 border-l-0 rounded' : 'rounded-r'}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-emerald-400'
                        : 'text-zinc-500 group-hover:text-zinc-300'
                    }`}
                  />
                  {!collapsed && (
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                      <span className="truncate">{label}</span>
                      <span
                        className={`font-mono text-[10px] ${
                          isActive ? 'text-emerald-400' : 'text-zinc-600'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-zinc-800/90 p-3">
          <div
            className={`flex items-center gap-2.5 rounded border border-zinc-800 bg-[#111113] px-3 py-2 ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-zinc-200">
                  HITL Enforced
                </p>
                <p className="truncate text-[10px] text-zinc-500">
                  Human recruiter sign-off
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
