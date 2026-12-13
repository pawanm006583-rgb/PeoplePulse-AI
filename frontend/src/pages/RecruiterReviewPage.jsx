import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { DataTable } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { PROVIDER_OPTIONS, usePeoplePulse } from '../context/PeoplePulseContext';
import { apiClient } from '../services/apiClient';

const DECISION_OPTIONS = ['Shortlisted', 'Hold', 'Rejected'];
const DECISION_BADGE = {
  Shortlisted: 'emerald',
  Hold: 'lime',
  Rejected: 'rose',
};

export default function RecruiterReviewPage() {
  const {
    provider,
    setProvider,
    matches,
    summariesByMatchKey,
    saveRecruiterSummary,
    reviewHistory,
    submitReviewDecision,
  } = usePeoplePulse();

  const pendingQueue = matches.filter((m) => m.reviewStatus === 'Pending Review');
  const [selectedMatchKey, setSelectedMatchKey] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [decision, setDecision] = useState('');
  const [rationale, setRationale] = useState('');
  const [formError, setFormError] = useState('');
  const [awaitingConfirm, setAwaitingConfirm] = useState(false);
  const [lastSubmittedMsg, setLastSubmittedMsg] = useState('');

  const activeItem =
    pendingQueue.find((m) => `${m.jobId}::${m.resumeId}` === selectedMatchKey) || pendingQueue[0] || null;

  const activeKey = activeItem ? `${activeItem.jobId}::${activeItem.resumeId}` : '';
  const activeSummary = activeKey ? summariesByMatchKey[activeKey] || null : null;

  const handleGenerateSummary = async () => {
    if (!activeItem || isSummarizing) return;
    setIsSummarizing(true);
    setSummaryError('');
    try {
      const data = await apiClient.summarizeRecruiter({
        candidateProfile: activeItem.candidateProfile,
        matchResult: activeItem.match,
        resumeId: activeItem.resumeId,
        jobId: activeItem.jobId,
        provider,
      });
      saveRecruiterSummary(activeKey, data);
    } catch (err) {
      setSummaryError(err.message || 'Failed to generate recruiter summary.');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleRequestConfirmation = (e) => {
    e.preventDefault();
    if (!activeItem) return;
    if (!decision) {
      setFormError('Select a human decision (Shortlisted, Hold, or Rejected).');
      return;
    }
    if (!rationale.trim()) {
      setFormError('Decision rationale is mandatory.');
      return;
    }
    setFormError('');
    setAwaitingConfirm(true);
  };

  const handleConfirmDecision = () => {
    if (!activeItem || !decision || !rationale.trim()) return;
    submitReviewDecision(activeKey, {
      id: `REV-${Date.now().toString().slice(-4)}`,
      resumeId: activeItem.resumeId,
      jobId: activeItem.jobId,
      jobTitle: activeItem.jobTitle,
      score: activeItem.match.overallScore,
      decision,
      rationale: rationale.trim(),
      decidedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    setLastSubmittedMsg(`Human decision "${decision}" recorded for ${activeItem.resumeId}.`);
    setDecision('');
    setRationale('');
    setAwaitingConfirm(false);
  };

  const historyColumns = [
    {
      key: 'resumeId',
      label: 'Resume ID',
      render: (row) => <span className="font-mono text-xs text-emerald-400">{row.resumeId}</span>,
    },
    { key: 'jobTitle', label: 'Position' },
    {
      key: 'score',
      label: 'Blind Match',
      align: 'right',
      render: (row) => <span className="font-mono text-xs text-zinc-200 tabular-nums">{row.score}%</span>,
    },
    {
      key: 'decision',
      label: 'Human Decision',
      render: (row) => <Badge variant={DECISION_BADGE[row.decision] || 'neutral'}>{row.decision}</Badge>,
    },
    { key: 'rationale', label: 'Rationale' },
    { key: 'decidedAt', label: 'Time' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruiter Decision Desk"
        description="Generate evidence-based recruiter summaries and record mandatory human hiring decisions."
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
            <Badge variant="neutral" className="font-mono">POST /api/recruiter/summarize</Badge>
          </>
        }
      />

      <div className="flex items-start gap-3 rounded border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-100">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <span>
          <strong>HITL Governance:</strong> AI never auto-approves or rejects candidates. Recruiters must provide a written rationale and explicitly confirm every decision.
        </span>
      </div>

      {lastSubmittedMsg && (
        <div className="flex items-center gap-2 rounded border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{lastSubmittedMsg}</span>
        </div>
      )}

      {summaryError && (
        <div className="flex items-start gap-2.5 rounded border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{summaryError}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 4-Col Queue */}
        <Card className="lg:col-span-4 h-fit">
          <CardHeader
            title="Pending Queue"
            subtitle={`${pendingQueue.length} candidate(s) awaiting sign-off`}
            action={<Clock className="h-4 w-4 text-amber-400" />}
          />
          <CardBody className="space-y-2">
            {pendingQueue.length === 0 ? (
              <div className="rounded border border-dashed border-zinc-800 bg-[#0A0A0B] p-6 text-center text-xs text-zinc-500">
                No pending matches. Run blind matching in Employee Matching first.
              </div>
            ) : (
              pendingQueue.map((item) => {
                const key = `${item.jobId}::${item.resumeId}`;
                const isSelected = activeKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedMatchKey(key);
                      setDecision('');
                      setRationale('');
                      setAwaitingConfirm(false);
                    }}
                    className={`w-full rounded border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-emerald-500/60 bg-emerald-500/10'
                        : 'border-zinc-800 bg-[#0A0A0B] hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-emerald-400">{item.resumeId}</span>
                      <Badge variant="lime">{item.match.overallScore}%</Badge>
                    </div>
                    <p className="mt-1 text-xs font-medium text-zinc-200">{item.jobTitle}</p>
                  </button>
                );
              })
            )}
          </CardBody>
        </Card>

        {/* Right 8-Col Decision Dossier */}
        <div className="space-y-5 lg:col-span-8">
          {!activeItem ? (
            <Card>
              <CardBody className="py-14 text-center text-xs text-zinc-500">
                Select a pending candidate to generate an evidence-based summary and submit your decision.
              </CardBody>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader
                  title={`${activeItem.resumeId} · ${activeItem.jobTitle}`}
                  subtitle={`Blind Match Score: ${activeItem.match.overallScore}%`}
                  action={
                    <button
                      type="button"
                      disabled={isSummarizing}
                      onClick={handleGenerateSummary}
                      className="inline-flex h-8 items-center gap-1.5 rounded bg-emerald-500 px-3 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {isSummarizing ? (
                        <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Summarizing...</>
                      ) : (
                        <><Sparkles className="h-3.5 w-3.5" /> Generate Summary</>
                      )}
                    </button>
                  }
                />
                <CardBody className="space-y-4">
                  {!activeSummary ? (
                    <p className="text-xs text-zinc-400">
                      Click <strong>Generate Summary</strong> to produce an evidence-backed briefing via <code>POST /api/recruiter/summarize</code>.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <p className="rounded border border-zinc-800 bg-[#0A0A0B] p-4 text-sm leading-relaxed text-zinc-200">
                        {activeSummary.summary.executiveSummary}
                      </p>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded border border-zinc-800 bg-[#0A0A0B] p-3.5 space-y-2">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">Strengths</p>
                          {activeSummary.summary.strengths.map((s, idx) => (
                            <div key={idx} className="text-xs space-y-0.5">
                              <p className="font-medium text-zinc-200">{s.point}</p>
                              <p className="text-zinc-400">{s.evidence}</p>
                            </div>
                          ))}
                        </div>

                        <div className="rounded border border-zinc-800 bg-[#0A0A0B] p-3.5 space-y-2">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-amber-300">Gaps &amp; Uncertainties</p>
                          <ul className="list-disc pl-4 text-xs text-zinc-300 space-y-1">
                            {activeSummary.summary.gaps.map((g, idx) => <li key={idx}>{g}</li>)}
                            {activeSummary.summary.uncertainties.map((u, idx) => (
                              <li key={`u-${idx}`} className="text-amber-200">{u}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {activeSummary.summary.followUpQuestions?.length > 0 && (
                        <div className="rounded border border-zinc-800 bg-[#0A0A0B] p-3.5">
                          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                            Suggested Interview Follow-Ups
                          </p>
                          <ul className="list-disc pl-4 text-xs text-zinc-300 space-y-1">
                            {activeSummary.summary.followUpQuestions.map((q, idx) => <li key={idx}>{q}</li>)}
                          </ul>
                        </div>
                      )}

                      <p className="text-[11px] text-zinc-500">{activeSummary.summary.humanOversightNotice}</p>
                    </div>
                  )}
                </CardBody>
              </Card>

              <Card>
                <CardHeader title="Final Human Decision" action={<UserCheck className="h-4 w-4 text-emerald-400" />} />
                <CardBody>
                  <form onSubmit={handleRequestConfirmation} className="space-y-4">
                    <div className="grid grid-cols-3 gap-2.5">
                      {DECISION_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setDecision(opt);
                            setAwaitingConfirm(false);
                            setFormError('');
                          }}
                          className={`h-10 rounded border text-xs font-semibold transition-colors ${
                            decision === opt
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                              : 'border-zinc-800 bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={3}
                      value={rationale}
                      onChange={(e) => {
                        setRationale(e.target.value);
                        setAwaitingConfirm(false);
                        setFormError('');
                      }}
                      placeholder="Mandatory human decision rationale..."
                      className="w-full rounded border border-zinc-800 bg-[#0A0A0B] p-3 text-sm text-zinc-200 focus:border-emerald-500/70 focus:outline-none"
                    />

                    {formError && <p className="text-xs text-rose-400">{formError}</p>}

                    {!awaitingConfirm ? (
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="h-9 rounded bg-emerald-500 px-4 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                        >
                          Review &amp; Submit Decision
                        </button>
                      </div>
                    ) : (
                      <div className="rounded border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
                        <div className="flex items-start gap-2 text-xs text-amber-100">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                          <span>
                            Confirm recording <strong>{decision}</strong> for <span className="font-mono">{activeItem.resumeId}</span>.
                          </span>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAwaitingConfirm(false)}
                            className="h-8 rounded border border-zinc-700 bg-zinc-900 px-3 text-xs text-zinc-200"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleConfirmDecision}
                            className="h-8 rounded bg-emerald-500 px-3.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                          >
                            Confirm Decision
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                </CardBody>
              </Card>
            </>
          )}
        </div>
      </div>

      <Card>
        <CardHeader title="Decision Audit Log" />
        <DataTable columns={historyColumns} rows={reviewHistory} emptyMessage="No human decisions recorded in this session yet." />
      </Card>
    </div>
  );
}
