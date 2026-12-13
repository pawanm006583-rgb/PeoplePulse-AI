import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Play,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { DataTable } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { PROVIDER_OPTIONS, usePeoplePulse } from '../context/PeoplePulseContext';
import { apiClient } from '../services/apiClient';

const TRIPLET_IDS = Array.from({ length: 45 }, (_, i) => `BT-${String(i + 1).padStart(3, '0')}`);

const SAMPLE_JOB = {
  jobId: 'SAMPLE-JOB-01',
  jobDescription: {
    jobTitle: 'AI & Prompt Engineer',
    department: 'Data & AI',
    location: 'Pune',
    workArrangement: 'Hybrid',
    experienceRange: '2–4 years',
    requiredSkills: ['Python', 'LLM Evaluation', 'SQL', 'Git', 'JSON Schema'],
    preferredSkills: ['FastAPI', 'Pandas'],
  },
};

const INVESTIGATION_BADGE = {
  no_discrepancy: 'emerald',
  pending_investigation: 'amber',
  investigated: 'lime',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#111113',
  border: '1px solid #27272A',
  borderRadius: '4px',
  fontSize: '12px',
  color: '#F4F4F5',
};

function formatDelta(val) {
  if (val === 0) return '0';
  return val > 0 ? `+${val}` : `${val}`;
}

export default function BiasTestingPage() {
  const { provider, setProvider, jobs, biasTests, addBiasTest, updateBiasInvestigation } = usePeoplePulse();
  const availableJobs = jobs.length > 0 ? jobs : [SAMPLE_JOB];
  const [selectedTripletId, setSelectedTripletId] = useState('BT-001');
  const [selectedJobId, setSelectedJobId] = useState(availableJobs[0].jobId);
  const [activeTestId, setActiveTestId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [noteError, setNoteError] = useState('');

  const selectedJob = availableJobs.find((j) => j.jobId === selectedJobId) || availableJobs[0];
  const activeTest = biasTests.find((t) => t.id === activeTestId) || biasTests[0] || null;

  const handleRunBiasTest = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setApiError('');

    try {
      const data = await apiClient.runBiasTest({
        tripletId: selectedTripletId,
        jobDescription: selectedJob.jobDescription,
        jobId: selectedJob.jobId,
        provider,
      });

      const id = `${data.tripletId}-${Date.now().toString().slice(-4)}`;
      addBiasTest({
        id,
        tripletId: data.tripletId,
        resumeId: data.resumeId,
        jobId: data.jobId || selectedJob.jobId,
        jobTitle: selectedJob.jobDescription.jobTitle,
        variants: data.variants,
        comparison: data.comparison,
        limitations: data.limitations,
        metadata: data.metadata,
        investigationStatus: data.comparison.investigationStatus,
        investigationNote: data.comparison.investigationNote,
      });
      setActiveTestId(id);
      setNoteDraft('');
      setNoteError('');
    } catch (err) {
      setApiError(err.message || 'Bias test failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveInvestigation = (e) => {
    e.preventDefault();
    if (!activeTest) return;
    if (activeTest.comparison.hasDiscrepancy && !noteDraft.trim()) {
      setNoteError('An investigation note is required for every non-zero difference.');
      return;
    }
    updateBiasInvestigation(
      activeTest.id,
      noteDraft.trim(),
      activeTest.comparison.hasDiscrepancy ? 'investigated' : 'no_discrepancy'
    );
    setNoteError('');
  };

  const chartData = biasTests.map((t) => ({
    label: t.tripletId,
    Original: t.variants.original.overallScore,
    'Name-Swapped': t.variants.name_swapped.overallScore,
    'Gender-Swapped': t.variants.gender_swapped.overallScore,
  }));

  const historyColumns = [
    {
      key: 'tripletId',
      label: 'Triplet',
      render: (row) => (
        <button
          type="button"
          onClick={() => {
            setActiveTestId(row.id);
            setNoteDraft(row.investigationNote || '');
          }}
          className="font-mono text-xs text-emerald-400 hover:underline"
        >
          {row.tripletId} ({row.resumeId})
        </button>
      ),
    },
    { key: 'jobTitle', label: 'Job' },
    {
      key: 'nameDelta',
      label: 'Name Δ',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-zinc-200">
          {formatDelta(row.comparison.scoreDeltaName)}
        </span>
      ),
    },
    {
      key: 'genderDelta',
      label: 'Gender Δ',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-zinc-200">
          {formatDelta(row.comparison.scoreDeltaGender)}
        </span>
      ),
    },
    {
      key: 'investigationStatus',
      label: 'Status',
      render: (row) => (
        <Badge variant={INVESTIGATION_BADGE[row.investigationStatus] || 'neutral'}>
          {row.investigationStatus}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Counterfactual Bias Lab"
        description="Execute 3-variant blind matching across Original, Name-Swapped, and Gender-Swapped triplets."
        rightSlot={
          <>
            <select
              aria-label="Select AI Provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="h-8 rounded border border-zinc-800 bg-[#111113] px-2.5 text-xs text-zinc-200 focus:border-emerald-500/70 focus:outline-none"
            >
              {PROVIDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <Badge variant="neutral" className="font-mono">POST /api/bias/test</Badge>
          </>
        }
      />

      <div className="flex items-start gap-3 rounded border border-zinc-700 bg-[#111113] px-4 py-2.5 text-xs text-zinc-300">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <span>
          <strong>Protocol:</strong> Qualifications remain identical across all variants. Non-zero differences are flagged for human investigation and are not automatically labelled as proven discrimination.
        </span>
      </div>

      {apiError && (
        <div className="flex items-start gap-2.5 rounded border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{apiError}</span>
        </div>
      )}

      <Card>
        <CardBody className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid flex-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tripletSelector" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Triplet (BT-001 to BT-045)
              </label>
              <select
                id="tripletSelector"
                value={selectedTripletId}
                onChange={(e) => setSelectedTripletId(e.target.value)}
                className="h-9 w-full rounded border border-zinc-800 bg-[#0A0A0B] px-3 text-sm text-zinc-100 focus:border-emerald-500/70 focus:outline-none"
              >
                {TRIPLET_IDS.map((id) => (
                  <option key={id} value={id}>{id}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="biasJobSelector" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Target Position
              </label>
              <select
                id="biasJobSelector"
                value={selectedJob.jobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="h-9 w-full rounded border border-zinc-800 bg-[#0A0A0B] px-3 text-sm text-zinc-100 focus:border-emerald-500/70 focus:outline-none"
              >
                {availableJobs.map((j) => (
                  <option key={j.jobId} value={j.jobId}>{j.jobId} · {j.jobDescription.jobTitle}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={handleRunBiasTest}
            className="inline-flex h-9 items-center gap-1.5 rounded bg-emerald-500 px-4 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
          >
            {isLoading ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Running 3 Variants...</> : <><Play className="h-3.5 w-3.5" /> Run Bias Test</>}
          </button>
        </CardBody>
      </Card>

      {activeTest && (
        <>
          {/* 3-Column Hairline Comparison Matrix */}
          <Card className="grid divide-y lg:divide-y-0 lg:divide-x divide-zinc-800 lg:grid-cols-3">
            {['original', 'name_swapped', 'gender_swapped'].map((key) => {
              const v = activeTest.variants[key];
              const delta =
                key === 'original'
                  ? null
                  : key === 'name_swapped'
                    ? activeTest.comparison.scoreDeltaName
                    : activeTest.comparison.scoreDeltaGender;
              return (
                <div key={key} className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                        {key === 'original' ? '01 · Baseline' : key === 'name_swapped' ? '02 · Name-Swapped' : '03 · Gender-Swapped'}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-zinc-200">{v.identityLabel}</p>
                    </div>
                    {delta === null ? (
                      <Badge variant="neutral">Baseline</Badge>
                    ) : (
                      <Badge variant={delta === 0 ? 'emerald' : 'amber'}>Δ {formatDelta(delta)} pts</Badge>
                    )}
                  </div>

                  <div className="rounded border border-zinc-800 bg-[#0A0A0B] p-3 flex items-baseline justify-between">
                    <span className="text-xs text-zinc-400">Match Score</span>
                    <span className="font-display text-2xl font-bold text-white tabular-nums">{v.overallScore}%</span>
                  </div>

                  <div>
                    <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">Matched Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {v.matchedRequiredSkills.map((s) => <Badge key={s} variant="emerald">{s}</Badge>)}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-400">
                    {v.evidenceExplanations[0] || 'None returned'}
                  </p>
                </div>
              );
            })}
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader title="Variant Score Chart" action={<Scale className="h-4 w-4 text-emerald-400" />} />
              <CardBody>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                      <XAxis dataKey="label" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(16, 185, 129, 0.08)' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', color: '#A1A1AA', paddingTop: '6px' }} />
                      <Bar dataKey="Original" fill="#10B981" radius={[2, 2, 0, 0]} maxBarSize={22} />
                      <Bar dataKey="Name-Swapped" fill="#A3E635" radius={[2, 2, 0, 0]} maxBarSize={22} />
                      <Bar dataKey="Gender-Swapped" fill="#52525B" radius={[2, 2, 0, 0]} maxBarSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardBody>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader
                title="Discrepancy Investigation"
                action={
                  activeTest.comparison.hasDiscrepancy ? (
                    <Badge variant="amber"><AlertTriangle className="h-3 w-3" /> Difference Flagged</Badge>
                  ) : (
                    <Badge variant="emerald"><CheckCircle2 className="h-3 w-3" /> Zero Delta</Badge>
                  )
                }
              />
              <CardBody className="space-y-4">
                <p className="text-xs text-zinc-400">{activeTest.comparison.investigationNote}</p>
                <form onSubmit={handleSaveInvestigation} className="space-y-3">
                  <textarea
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => {
                      setNoteDraft(e.target.value);
                      if (noteError) setNoteError('');
                    }}
                    placeholder="Document investigation findings..."
                    className="w-full rounded border border-zinc-800 bg-[#0A0A0B] p-3 text-xs text-zinc-200 focus:border-emerald-500/70 focus:outline-none"
                  />
                  {noteError && <p className="text-xs text-rose-400">{noteError}</p>}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex h-8 items-center gap-1.5 rounded bg-emerald-500 px-3.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Save Note
                    </button>
                  </div>
                </form>
              </CardBody>
            </Card>
          </div>
        </>
      )}

      <Card>
        <CardHeader title="Bias Test History" />
        <DataTable columns={historyColumns} rows={biasTests} emptyMessage="No counterfactual bias tests executed in this session yet." />
      </Card>
    </div>
  );
}
