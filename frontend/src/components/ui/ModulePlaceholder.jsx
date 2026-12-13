import { Badge } from './Badge';
import { Card, CardBody, CardHeader } from './Card';
import { PageHeader } from './PageHeader';

export function ModulePlaceholder({
  title,
  description,
  icon: Icon,
  phaseLabel = 'Module Shell Ready',
  plannedCapabilities = [],
}) {
  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        rightSlot={<Badge variant="indigo">{phaseLabel}</Badge>}
      />

      <Card>
        <CardHeader
          title="Module Workspace"
          subtitle="Frontend route and layout shell initialized. Backend & AI integration will connect in upcoming phases."
        />
        <CardBody>
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            {Icon && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
                <Icon className="h-5 w-5" />
              </div>
            )}
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-200">
                {title} is wired into the PeoplePulse AI navigation shell.
              </p>
              <p className="text-xs text-slate-400">
                No backend API calls or LLM prompts are executed in this phase.
              </p>
            </div>
          </div>

          {plannedCapabilities.length > 0 && (
            <div className="mt-6 border-t border-slate-800/80 pt-5">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-400">
                Planned Capabilities
              </p>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {plannedCapabilities.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 rounded-lg border border-slate-800/80 bg-[#0B0F17] px-3.5 py-2.5 text-xs text-slate-300"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
