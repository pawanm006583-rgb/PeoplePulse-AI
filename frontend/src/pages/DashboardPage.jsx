import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  Clock,
  FileSearch,
  Scale,
} from 'lucide-react';
import { DashboardCharts } from '../components/charts/DashboardCharts';
import { Badge } from '../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { usePeoplePulse } from '../context/PeoplePulseContext';
import evaluationSummary from '../data/evaluation_summary.json';
import { apiClient } from '../services/apiClient';

export default function DashboardPage() {
  const { jobs, resumes, matches, biasTests, reviewHistory } = usePeoplePulse();
  const [health, setHealth] = useState({ status: 'checking', port: null });

  useEffect(() => {
    let active = true;
    apiClient
      .getHealth()
      .then((data) => {
        if (active) setHealth({ status: 'online', port: data.port });
      })
      .catch(() => {
        if (active) setHealth({ status: 'offline', port: null });
      });
    return () => {
      active = false;
    };
  }, []);

  const pendingReviews = matches.filter(
    (m) => m.reviewStatus === 'Pending Review'
  ).length;

  const val = evaluationSummary?.validation || { passed: 0, total: 0, passRatePct: 0 };
  const rel = evaluationSummary?.reliability?.summary || {};
  const hal = evaluationSummary?.hallucinations || { supportedCount: 0, totalFindings: 0 };
  const biasEval = evaluationSummary?.bias || { totalTripletsEvaluated: 0, totalTripletsTarget: 45 };

  const timelineEvents = [
    ...reviewHistory.map((r) => ({
      id: r.id,
      type: 'HITL Decision',
      title: `${r.resumeId} marked ${r.decision}`,
      detail: r.jobTitle,
      time: r.decidedAt,
      badge: r.decision === 'Rejected' ? 'rose' : 'emerald',
    })),
    ...matches.map((m) => ({
      id: `m-${m.jobId}-${m.resumeId}`,
      type: 'Blind Match',
      title: `${m.resumeId} scored ${m.match.overallScore}%`,
      detail: `${m.jobTitle} · ${m.metadata.provider}`,
      time: m.reviewStatus,
      badge: 'lime',
    })),
    ...biasTests.map((b) => ({
      id: b.id,
      type: 'Bias Audit',
      title: `${b.tripletId} (${b.resumeId})`,
      detail: `Max Δ ${b.comparison.maxAbsDelta} pts · ${b.investigationStatus}`,
      time: b.jobTitle,
      badge: b.comparison.hasDiscrepancy ? 'amber' : 'emerald',
    })),
  ].slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Top Asymmetric Command Strip (8 cols) + Evaluation Health Rail (4 cols) */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8 flex flex-col justify-between">
          <div className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Badge
                  variant={
                    health.status === 'online'
                      ? 'emerald'
                      : health.status === 'offline'
                        ? 'rose'
                        : 'neutral'
                  }
                >
                  <Activity className="h-3 w-3" />
                  {health.status === 'online'
                    ? `API Online :${health.port}`
                    : health.status === 'offline'
                      ? 'API Offline'
                      : 'Checking API...'}
                </Badge>
                <Badge variant="neutral" className="font-mono">
                  In-Memory Session
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/job-generator"
                  className="inline-flex h-8 items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 hover:border-emerald-500/50 hover:text-white transition-colors"
                >
                  <Briefcase className="h-3.5 w-3.5 text-emerald-400" />
                  Draft JD
                </Link>
                <Link
                  to="/resume-screening"
                  className="inline-flex h-8 items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 hover:border-emerald-500/50 hover:text-white transition-colors"
                >
                  <FileSearch className="h-3.5 w-3.5 text-emerald-400" />
                  Screen Resume
                </Link>
                <Link
                  to="/bias-testing"
                  className="inline-flex h-8 items-center gap-1.5 rounded bg-emerald-500 px-3 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors"
                >
                  <Scale className="h-3.5 w-3.5" />
                  Bias Audit
                </Link>
              </div>
            </div>

            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Recruitment Command Center
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-zinc-400 leading-relaxed">
                Schema-validated resume extraction, blind qualification matching,
                counterfactual bias testing, and human-governed hiring decisions
                for PeoplePulse Pune.
              </p>
            </div>
          </div>

          {/* Hairline-divided Live Session Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800 border-t border-zinc-800 bg-[#0D0D0F]">
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Jobs Generated
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-white tabular-nums">
                {jobs.length}
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Resumes Extracted
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-white tabular-nums">
                {resumes.length}
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Blind Matches
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-emerald-400 tabular-nums">
                {matches.length}
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Pending HITL
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-lime-400 tabular-nums">
                {pendingReviews}
              </p>
            </div>
          </div>
        </Card>

        {/* Right 4-Col Evaluation & Dataset Health Rail */}
        <Card className="lg:col-span-4 flex flex-col justify-between">
          <CardHeader
            title="Evaluation Health"
            subtitle={`Measured · ${evaluationSummary.primaryEvaluationProvider || 'ollama'}`}
            action={
              <Link
                to="/evaluation-reports"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                Reports <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <CardBody className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Validation Suite</span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {val.passed}/{val.total} ({val.passRatePct}%)
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${val.passRatePct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">10-Run Schema Validity</span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {rel.successfulRuns || 0}/{rel.totalRuns || 0} ({rel.schemaValidityRatePct || 0}%)
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-lime-400"
                  style={{ width: `${rel.schemaValidityRatePct || 0}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Bias Triplets Audited</span>
                <span className="font-mono text-amber-300 tabular-nums">
                  {biasEval.totalTripletsEvaluated}/{biasEval.totalTripletsTarget}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{
                    width: `${Math.round(
                      (biasEval.totalTripletsEvaluated /
                        (biasEval.totalTripletsTarget || 45)) *
                        100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-zinc-800 pt-3 text-center">
              <div className="rounded bg-[#0A0A0B] p-2">
                <p className="font-mono text-xs font-semibold text-white">300</p>
                <p className="text-[10px] text-zinc-500">Employees</p>
              </div>
              <div className="rounded bg-[#0A0A0B] p-2">
                <p className="font-mono text-xs font-semibold text-white">45</p>
                <p className="text-[10px] text-zinc-500">Resumes</p>
              </div>
              <div className="rounded bg-[#0A0A0B] p-2">
                <p className="font-mono text-xs font-semibold text-emerald-400">
                  {hal.supportedCount}/{hal.totalFindings}
                </p>
                <p className="text-[10px] text-zinc-500">Grounded</p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Bottom Asymmetric Row: Analytics (7 cols) + Activity Timeline (5 cols) */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <DashboardCharts />
        </div>

        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader
            title="Recruitment Activity Timeline"
            subtitle="Live session events across matching, bias & HITL"
            action={<Clock className="h-4 w-4 text-zinc-500" />}
          />
          <CardBody className="flex-1">
            {timelineEvents.length === 0 ? (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded border border-dashed border-zinc-800 bg-[#0A0A0B] p-6 text-center">
                <p className="text-xs font-medium text-zinc-300">
                  No Live Session Events Yet
                </p>
                <p className="mt-1 max-w-xs text-[11px] text-zinc-500">
                  Run blind matching, bias testing, or a recruiter review to see
                  live timeline events here.
                </p>
              </div>
            ) : (
              <ol className="relative space-y-4 border-l border-zinc-800 pl-4 ml-1.5">
                {timelineEvents.map((ev) => (
                  <li key={ev.id} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border border-zinc-900 bg-emerald-400" />
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={ev.badge}>{ev.type}</Badge>
                      <span className="font-mono text-[10px] text-zinc-500">
                        {ev.time}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-zinc-100">
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-zinc-400">{ev.detail}</p>
                  </li>
                ))}
              </ol>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
