import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  GraduationCap,
  Briefcase,
  Loader2,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { DataTable } from '../components/ui/DataTable';
import { PageHeader } from '../components/ui/PageHeader';
import { PROVIDER_OPTIONS, usePeoplePulse } from '../context/PeoplePulseContext';
import { apiClient } from '../services/apiClient';

const SAMPLE_JOB = {
  jobId: 'SAMPLE-JOB-01',
  jobDescription: {
    jobTitle: 'AI & Prompt Engineer',
    department: 'Data & AI',
    location: 'Pune',
    workArrangement: 'Hybrid',
    experienceRange: '2–4 years',
    requiredSkills: ['Python', 'LLM Evaluation', 'SQL', 'Git', 'JSON Schema'],
    preferredSkills: ['FastAPI', 'Pandas', 'Docker'],
    qualifications: ['B.Tech / M.Tech / M.Sc. in Computer Science or Data Science'],
    experienceRequirements: '2–4 years of applied AI and data pipeline experience.',
  },
};

const REVIEW_BADGE_MAP = {
  'Pending Review': 'amber',
  Shortlisted: 'emerald',
  Hold: 'lime',
  Rejected: 'rose',
};

export default function MatchingPage() {
  const { provider, setProvider, jobs, resumes, matches, addMatch } = usePeoplePulse();
  const availableJobs = jobs.length > 0 ? jobs : [SAMPLE_JOB];
  const [selectedJobId, setSelectedJobId] = useState(availableJobs[0].jobId);
  const [selectedResumeId, setSelectedResumeId] = useState(resumes[0]?.resumeId || '');
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const selectedJob = availableJobs.find((j) => j.jobId === selectedJobId) || availableJobs[0];
  const selectedResume = resumes.find((r) => r.resumeId === selectedResumeId) || resumes[0] || null;
  const activeMatch =
    matches.find((m) => m.jobId === selectedJob.jobId && m.resumeId === (selectedResume?.resumeId || '')) ||
    null;

  const handleRunMatching = async () => {
    if (!selectedResume || isLoading) return;
    setIsLoading(true);
    setApiError('');

    try {
      const blindProfile = {
        education: selectedResume.extraction.education,
        skills: selectedResume.extraction.skills,
        workExperience: selectedResume.extraction.workExperience,
        projects: selectedResume.extraction.projects,
        certifications: selectedResume.extraction.certifications,
      };

      const data = await apiClient.runMatching({
        candidateProfile: blindProfile,
        jobDescription: selectedJob.jobDescription,
        resumeId: selectedResume.resumeId,
        jobId: selectedJob.jobId,
        provider,
      });

      addMatch({
        resumeId: selectedResume.resumeId,
        jobId: selectedJob.jobId,
        jobTitle: selectedJob.jobDescription.jobTitle,
        candidateProfile: blindProfile,
        match: data.match,
        metadata: data.metadata,
        reviewStatus: 'Pending Review',
      });
    } catch (err) {
      setApiError(err.message || 'Candidate matching failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const comparisonColumns = [
    {
      key: 'resumeId',
      label: 'Resume ID',
      render: (row) => (
        <button
          type="button"
          onClick={() => {
            setSelectedJobId(row.jobId);
            setSelectedResumeId(row.resumeId);
          }}
          className="font-mono text-xs text-emerald-400 hover:underline"
        >
          {row.resumeId}
        </button>
      ),
    },
    { key: 'jobTitle', label: 'Position' },
    {
      key: 'overallScore',
      label: 'Blind Score',
      align: 'right',
      render: (row) => (
        <span className="font-mono font-semibold text-white tabular-nums">{row.match.overallScore}%</span>
      ),
    },
    {
      key: 'provider',
      label: 'Model',
      render: (row) => (
        <span className="font-mono text-xs text-zinc-400">
          {row.metadata.provider} / {row.metadata.model}
        </span>
      ),
    },
    {
      key: 'reviewStatus',
      label: 'HITL Status',
      render: (row) => (
        <Badge variant={REVIEW_BADGE_MAP[row.reviewStatus] || 'neutral'}>{row.reviewStatus}</Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blind Matching Workspace"
        description="Compare anonymized candidate qualifications against job requirements without identity attributes."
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
            <Badge variant="emerald">
              <EyeOff className="h-3 w-3" /> Blind Mode
            </Badge>
          </>
        }
      />

      <div className="flex items-start gap-3 rounded border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-100">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <span>
          <strong>HITL Notice:</strong> Name, photo, and gender are stripped prior to scoring. AI provides advisory evidence only; recruiters make final hiring decisions.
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
              <label htmlFor="jobSelector" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Target Position {jobs.length === 0 && '(Sample JD)'}
              </label>
              <select
                id="jobSelector"
                value={selectedJob.jobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="h-9 w-full rounded border border-zinc-800 bg-[#0A0A0B] px-3 text-sm text-zinc-100 focus:border-emerald-500/70 focus:outline-none"
              >
                {availableJobs.map((job) => (
                  <option key={job.jobId} value={job.jobId}>{job.jobId} · {job.jobDescription.jobTitle}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="candidateMatchSelector" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Anonymized Candidate
              </label>
              <select
                id="candidateMatchSelector"
                value={selectedResume?.resumeId || ''}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                disabled={resumes.length === 0}
                className="h-9 w-full rounded border border-zinc-800 bg-[#0A0A0B] px-3 text-sm text-zinc-100 focus:border-emerald-500/70 focus:outline-none disabled:opacity-50"
              >
                {resumes.length === 0 ? (
                  <option value="">No extracted resumes — screen a resume first</option>
                ) : (
                  resumes.map((r) => (
                    <option key={r.resumeId} value={r.resumeId}>{r.resumeId} · {r.filename}</option>
                  ))
                )}
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={!selectedResume || isLoading}
            onClick={handleRunMatching}
            className="inline-flex h-9 items-center gap-1.5 rounded bg-emerald-500 px-4 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-40 transition-colors"
          >
            {isLoading ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Matching...</> : <><Play className="h-3.5 w-3.5" /> Run Blind Matching</>}
          </button>
        </CardBody>
      </Card>

      {!activeMatch ? (
        <Card>
          <CardBody className="py-12 text-center text-xs text-zinc-400">
            {resumes.length === 0
              ? 'Extract a resume in Resume Screening first, then run blind matching here.'
              : 'Select a job and candidate above and click Run Blind Matching.'}
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left 4-Col Score Hero */}
          <Card className="lg:col-span-4 flex flex-col justify-between">
            <CardHeader
              title={activeMatch.resumeId}
              subtitle={`${activeMatch.metadata.provider} / ${activeMatch.metadata.model}`}
              action={<Badge variant={REVIEW_BADGE_MAP[activeMatch.reviewStatus]}>{activeMatch.reviewStatus}</Badge>}
            />
            <CardBody className="space-y-5">
              <div className="rounded border border-zinc-800 bg-[#0A0A0B] p-5 text-center">
                <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                  Blind Fit Score
                </p>
                <p className="mt-2 font-display text-4xl font-bold text-emerald-400 tabular-nums">
                  {activeMatch.match.overallScore}%
                </p>
                <div className="mt-3 h-2 w-full rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${activeMatch.match.overallScore}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded border border-zinc-800 bg-[#0A0A0B] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-200">
                      <GraduationCap className="h-3.5 w-3.5 text-emerald-400" /> Education
                    </span>
                    <Badge variant="neutral">{activeMatch.match.educationEvaluation.status}</Badge>
                  </div>
                  <p className="text-xs text-zinc-400">{activeMatch.match.educationEvaluation.rationale}</p>
                </div>

                <div className="rounded border border-zinc-800 bg-[#0A0A0B] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-200">
                      <Briefcase className="h-3.5 w-3.5 text-lime-400" /> Experience
                    </span>
                    <Badge variant="neutral">{activeMatch.match.experienceEvaluation.status}</Badge>
                  </div>
                  <p className="text-xs text-zinc-400">{activeMatch.match.experienceEvaluation.rationale}</p>
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Right 8-Col Qualification Matrix */}
          <Card className="lg:col-span-8">
            <CardHeader title="Qualification Matrix & Evidence" subtitle={selectedJob.jobDescription.jobTitle} />
            <CardBody className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded border border-zinc-800 bg-[#0A0A0B] p-4">
                  <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Matched Required ({activeMatch.match.requiredSkillsEvaluation.matched.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeMatch.match.requiredSkillsEvaluation.matched.map((s) => (
                      <Badge key={s} variant="emerald">{s}</Badge>
                    ))}
                  </div>
                </div>

                <div className="rounded border border-zinc-800 bg-[#0A0A0B] p-4">
                  <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Missing Required ({activeMatch.match.requiredSkillsEvaluation.missing.length})</span>
                  </div>
                  {activeMatch.match.requiredSkillsEvaluation.missing.length === 0 ? (
                    <p className="text-xs text-zinc-500">All required skills matched.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {activeMatch.match.requiredSkillsEvaluation.missing.map((s) => (
                        <Badge key={s} variant="rose">{s}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  Evidence Explanations
                </p>
                {activeMatch.match.evidenceExplanations.map((pt, i) => (
                  <div key={i} className="rounded border border-zinc-800 bg-[#0A0A0B] p-3 text-xs text-zinc-300">
                    {pt}
                  </div>
                ))}
              </div>

              {activeMatch.match.uncertainties?.length > 0 && (
                <div className="rounded border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <strong>Uncertainties:</strong> {activeMatch.match.uncertainties.join('; ')}
                </div>
              )}
              <p className="text-[11px] text-zinc-500">{activeMatch.match.aiDecisionNotice}</p>
            </CardBody>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader title="Session Match Comparison Table" />
        <DataTable columns={comparisonColumns} rows={matches} emptyMessage="No blind matches run in this session yet." />
      </Card>
    </div>
  );
}
