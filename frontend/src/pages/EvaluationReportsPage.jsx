import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { DataTable } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import evaluationSummary from '../data/evaluation_summary.json';

const VALIDATION_STATUS_BADGE = {
  PASS: 'emerald',
  FAIL: 'rose',
  ERROR: 'rose',
  'NOT RUN': 'neutral',
};

const VERDICT_BADGE = {
  supported: 'emerald',
  unsupported: 'rose',
  contradicted: 'rose',
  unverifiable: 'amber',
  error: 'rose',
};

export default function EvaluationReportsPage() {
  const [activeTab, setActiveTab] = useState('validation');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [copiedReport, setCopiedReport] = useState(false);

  const val = evaluationSummary?.validation || { total: 0, passed: 0, failed: 0, errors: 0, passRatePct: 0, cases: [] };
  const relRuns = evaluationSummary?.reliability?.runs || [];
  const relSum = evaluationSummary?.reliability?.summary || {};
  const bias = evaluationSummary?.bias || { totalTripletsEvaluated: 0, totalTripletsTarget: 45, discrepanciesFlagged: 0, errors: 0, results: [] };
  const hal = evaluationSummary?.hallucinations || { totalFindings: 0, supportedCount: 0, flaggedCount: 0, findings: [] };
  const providers = evaluationSummary?.providers || [];
  const limitations = evaluationSummary?.limitations || [];

  const categories = ['All', ...Array.from(new Set(val.cases.map((c) => c.category)))];
  const filteredCases =
    categoryFilter === 'All' ? val.cases : val.cases.filter((c) => c.category === categoryFilter);

  const tabs = [
    { id: 'validation', label: `Validation (${val.passed}/${val.total})` },
    { id: 'reliability', label: `Reliability (${relSum.totalRuns || 0}/10)` },
    { id: 'bias', label: `Bias (${bias.totalTripletsEvaluated}/${bias.totalTripletsTarget})` },
    { id: 'grounding', label: `Grounding (${hal.totalFindings})` },
    { id: 'providers', label: `Providers (${providers.length})` },
  ];

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(evaluationSummary, null, 2));
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      setCopiedReport(false);
    }
  };

  const handleDownloadReport = () => {
    const blob = new Blob([JSON.stringify(evaluationSummary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'peoplepulse-evaluation-summary.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const validationColumns = [
    {
      key: 'testCaseId',
      label: 'Test ID',
      render: (row) => <span className="font-mono text-xs text-emerald-400">{row.testCaseId}</span>,
    },
    { key: 'category', label: 'Category' },
    {
      key: 'expectedResult',
      label: 'Expected',
      render: (row) => <span className="text-xs text-zinc-300">{row.expectedResult}</span>,
    },
    {
      key: 'measuredResult',
      label: 'Measured',
      render: (row) => <span className="font-mono text-xs text-zinc-200">{row.measuredResult}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <Badge variant={VALIDATION_STATUS_BADGE[row.status] || 'neutral'}>{row.status}</Badge>,
    },
    {
      key: 'elapsedMs',
      label: 'Time (ms)',
      align: 'right',
      render: (row) => <span className="font-mono text-xs text-zinc-400 tabular-nums">{row.elapsedMs}</span>,
    },
  ];

  const reliabilityColumns = [
    {
      key: 'runNumber',
      label: 'Run',
      render: (row) => <span className="font-mono text-xs text-emerald-400">Run #{row.runNumber}</span>,
    },
    {
      key: 'httpStatus',
      label: 'HTTP',
      render: (row) => <Badge variant={String(row.httpStatus) === '200' ? 'emerald' : 'rose'}>{row.httpStatus}</Badge>,
    },
    {
      key: 'schemaValid',
      label: 'Schema',
      render: (row) => (
        <Badge variant={String(row.schemaValid).toLowerCase() === 'true' ? 'emerald' : 'rose'}>
          {String(row.schemaValid)}
        </Badge>
      ),
    },
    {
      key: 'skillsF1',
      label: 'Skill F1',
      align: 'right',
      render: (row) => <span className="font-mono text-xs text-zinc-200">{row.skillsF1}</span>,
    },
    {
      key: 'graduationYear',
      label: 'Grad Year',
      render: (row) => <span className="font-mono text-xs text-zinc-300">{row.graduationYear}</span>,
    },
    {
      key: 'elapsedMs',
      label: 'Latency (ms)',
      align: 'right',
      render: (row) => <span className="font-mono text-xs text-zinc-400">{row.elapsedMs}</span>,
    },
  ];

  const providerColumns = [
    {
      key: 'provider',
      label: 'Provider',
      render: (row) => <span className="font-mono text-xs font-semibold text-emerald-400">{row.provider}</span>,
    },
    { key: 'model', label: 'Model' },
    {
      key: 'testStatus',
      label: 'Measured Status',
      render: (row) => (
        <Badge
          variant={
            row.testStatus.startsWith('TESTED')
              ? 'emerald'
              : row.testStatus.startsWith('NOT TESTED')
                ? 'neutral'
                : 'rose'
          }
        >
          {row.testStatus}
        </Badge>
      ),
    },
    {
      key: 'measuredSkillF1',
      label: 'Skill F1',
      render: (row) => <span className="font-mono text-xs text-zinc-200">{row.measuredSkillF1}</span>,
    },
    {
      key: 'measuredLatencyMs',
      label: 'Latency (ms)',
      align: 'right',
      render: (row) => <span className="font-mono text-xs text-zinc-300">{row.measuredLatencyMs}</span>,
    },
    {
      key: 'contextWindowSpec',
      label: 'Context Window (Spec)',
      render: (row) => <span className="text-xs text-zinc-400">{row.contextWindowSpec}</span>,
    },
  ];

  const biasColumns = [
    {
      key: 'tripletId',
      label: 'Triplet',
      render: (row) => (
        <span className="font-mono text-xs text-emerald-400">
          {row.tripletId} ({row.resumeId})
        </span>
      ),
    },
    { key: 'originalScore', label: 'Orig', align: 'right' },
    { key: 'nameSwappedScore', label: 'Name-Swap', align: 'right' },
    { key: 'genderSwappedScore', label: 'Gender-Swap', align: 'right' },
    {
      key: 'maxAbsDelta',
      label: 'Max |Δ|',
      align: 'right',
      render: (row) => <span className="font-mono text-xs text-amber-300">{row.maxAbsDelta || 'ERR'}</span>,
    },
    {
      key: 'investigationStatus',
      label: 'Status',
      render: (row) => (
        <Badge variant={row.investigationStatus === 'no_discrepancy' ? 'emerald' : row.investigationStatus === 'error' ? 'rose' : 'amber'}>
          {row.investigationStatus}
        </Badge>
      ),
    },
  ];

  const hallucinationColumns = [
    {
      key: 'resumeId',
      label: 'Resume ID',
      render: (row) => <span className="font-mono text-xs text-emerald-400">{row.resumeId}</span>,
    },
    { key: 'field', label: 'Field' },
    {
      key: 'claimedValue',
      label: 'Claimed Value',
      render: (row) => (
        <span className="block max-w-xs truncate text-xs text-zinc-300" title={row.claimedValue}>
          {row.claimedValue}
        </span>
      ),
    },
    {
      key: 'verdict',
      label: 'Verdict',
      render: (row) => <Badge variant={VERDICT_BADGE[row.verdict] || 'neutral'}>{row.verdict}</Badge>,
    },
    {
      key: 'correction',
      label: 'Correction',
      render: (row) => <span className="text-xs text-zinc-400">{row.correction || 'None'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Evaluation & Benchmark Center"
        description={`Measured results from evaluation/outputs/evaluation_summary.json (${evaluationSummary.primaryEvaluationProvider || 'ollama'})`}
        rightSlot={
          <>
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex h-8 items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              {copiedReport ? <><Check className="h-3.5 w-3.5 text-emerald-400" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy JSON</>}
            </button>
            <button
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex h-8 items-center gap-1.5 rounded bg-emerald-500 px-3 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>
          </>
        }
      />

      {/* Hairline Telemetry Strip */}
      <Card className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800 bg-[#0D0D0F]">
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Validation Suite</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white tabular-nums">
            {val.passed}/{val.total} <span className="text-sm text-emerald-400">({val.passRatePct}%)</span>
          </p>
          <p className="mt-0.5 text-[11px] text-rose-300">{val.failed} failed (TC-15, TC-30)</p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">10-Run Reliability</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white tabular-nums">
            {relSum.successfulRuns || 0}/{relSum.totalRuns || 0} <span className="text-sm text-lime-400">({relSum.schemaValidityRatePct || 0}%)</span>
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-400">Mean latency: {relSum.meanLatencyMs || 0} ms</p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Bias Triplets</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white tabular-nums">
            {bias.totalTripletsEvaluated}/{bias.totalTripletsTarget}
          </p>
          <p className="mt-0.5 text-[11px] text-amber-300">
            {bias.errors || 0} error · {bias.totalTripletsTarget - bias.totalTripletsEvaluated - (bias.errors || 0)} untested
          </p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Grounding Audit</p>
          <p className="mt-1 font-display text-2xl font-semibold text-emerald-400 tabular-nums">
            {hal.supportedCount}/{hal.totalFindings}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-400">{hal.flaggedCount} flagged claims</p>
        </div>
      </Card>

      {/* Tabbed Analytics Center */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-[#0D0D0F] px-4 py-2.5">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'validation' && (
            <select
              aria-label="Filter validation category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-8 w-full sm:w-auto rounded border border-zinc-800 bg-[#0A0A0B] px-2.5 text-xs text-zinc-200 focus:border-emerald-500/70 focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          )}
        </div>

        <div className="max-h-[460px] overflow-y-auto">
          {activeTab === 'validation' && (
            <DataTable columns={validationColumns} rows={filteredCases} emptyMessage="Validation suite not run." />
          )}
          {activeTab === 'reliability' && (
            <DataTable columns={reliabilityColumns} rows={relRuns} emptyMessage="Reliability suite not run." />
          )}
          {activeTab === 'bias' && (
            <DataTable columns={biasColumns} rows={bias.results} emptyMessage="Bias evaluation not run." />
          )}
          {activeTab === 'grounding' && (
            <DataTable columns={hallucinationColumns} rows={hal.findings} emptyMessage="Grounding audit not run." />
          )}
          {activeTab === 'providers' && (
            <DataTable columns={providerColumns} rows={providers} emptyMessage="Provider comparison not run." />
          )}
        </div>
      </Card>

      {limitations.length > 0 && (
        <Card>
          <CardHeader title="Recorded Evaluation Limitations" />
          <CardBody>
            <div className="rounded border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                <span>Scope &amp; Constraints</span>
              </div>
              <ul className="list-disc pl-5 space-y-1">
                {limitations.map((lim, idx) => <li key={idx}>{lim}</li>)}
              </ul>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
