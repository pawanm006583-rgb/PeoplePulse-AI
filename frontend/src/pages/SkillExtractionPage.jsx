import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Briefcase,
  Check,
  Code2,
  Copy,
  FolderGit2,
  GraduationCap,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { PROVIDER_OPTIONS, usePeoplePulse } from '../context/PeoplePulseContext';
import { apiClient } from '../services/apiClient';

const VERDICT_BADGE = {
  supported: 'emerald',
  unsupported: 'rose',
  contradicted: 'rose',
  unverifiable: 'amber',
};

const INSPECTOR_TABS = [
  { id: 'quotes', label: 'Evidence Quotes' },
  { id: 'grounding', label: 'Grounding Audit' },
  { id: 'source', label: 'Source Text' },
  { id: 'json', label: 'Raw JSON' },
];

export default function SkillExtractionPage() {
  const {
    provider,
    setProvider,
    resumes,
    groundingsByResumeId,
    saveGrounding,
  } = usePeoplePulse();

  const [selectedResumeId, setSelectedResumeId] = useState(resumes[0]?.resumeId || '');
  const [activeTab, setActiveTab] = useState('quotes');
  const [activeQuote, setActiveQuote] = useState(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  const candidate = resumes.find((r) => r.resumeId === selectedResumeId) || resumes[0] || null;
  const grounding = candidate ? groundingsByResumeId[candidate.resumeId] || null : null;

  const handleVerifyGrounding = async () => {
    if (!candidate || isVerifying) return;
    setIsVerifying(true);
    setVerifyError('');
    try {
      const data = await apiClient.verifyGrounding({
        resumeId: candidate.resumeId,
        resumeText: candidate.resumeText,
        extractedData: candidate.extraction,
        provider,
      });
      saveGrounding(candidate.resumeId, data);
      setActiveTab('grounding');
    } catch (err) {
      setVerifyError(err.message || 'Grounding verification failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCopyJson = async () => {
    if (!candidate) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(candidate.extraction, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setCopiedJson(false);
    }
  };

  const renderHighlightedResume = () => {
    if (!candidate) return '';
    const text = candidate.resumeText;
    if (!activeQuote || !text.includes(activeQuote)) return text;
    const idx = text.indexOf(activeQuote);
    return (
      <>
        {text.slice(0, idx)}
        <mark className="rounded bg-emerald-500/30 px-1 py-0.5 text-emerald-100 ring-1 ring-emerald-400/50">
          {text.slice(idx, idx + activeQuote.length)}
        </mark>
        {text.slice(idx + activeQuote.length)}
      </>
    );
  };

  if (!candidate) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Evidence & Skill Workbench"
          description="Inspect structured extractions and run independent grounding verification."
          rightSlot={<Badge variant="neutral" className="font-mono">POST /api/resumes/verify-grounding</Badge>}
        />
        <Card>
          <CardBody className="py-14 text-center space-y-2">
            <p className="font-display text-sm font-medium text-zinc-200">No Extracted Resumes in Session</p>
            <p className="text-xs text-zinc-400">
              Stage a .txt resume or paste text in <strong>Resume Screening</strong> and run extraction first.
            </p>
          </CardBody>
        </Card>
      </div>
    );
  }

  const { extraction, metadata } = candidate;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Evidence & Skill Workbench"
        description="Inspect schema-validated profile data alongside verbatim evidence and grounding audits."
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
            <Badge variant="emerald" className="font-mono">{metadata.provider} / {metadata.model}</Badge>
          </>
        }
      />

      {/* Action Toolbar */}
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 min-w-0 flex-1">
            <select
              aria-label="Select Extracted Resume"
              value={candidate.resumeId}
              onChange={(e) => {
                setSelectedResumeId(e.target.value);
                setActiveQuote(null);
                setVerifyError('');
              }}
              className="h-9 w-full sm:w-auto sm:min-w-[260px] rounded border border-zinc-800 bg-[#0A0A0B] px-3 text-sm text-zinc-100 focus:border-emerald-500/70 focus:outline-none"
            >
              {resumes.map((r) => (
                <option key={r.resumeId} value={r.resumeId}>{r.resumeId} · {r.filename}</option>
              ))}
            </select>

            <button
              type="button"
              disabled={isVerifying}
              onClick={handleVerifyGrounding}
              className="inline-flex h-9 items-center gap-1.5 rounded bg-emerald-500 px-3.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
            >
              {isVerifying ? (
                <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying...</>
              ) : (
                <><ShieldCheck className="h-3.5 w-3.5" /> Verify Grounding</>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="emerald">Schema: {metadata.schemaValidated ? 'Valid' : 'Unchecked'}</Badge>
            <Badge variant={grounding ? 'lime' : 'amber'}>
              Grounding: {grounding ? grounding.verification.overallStatus : 'Not Verified'}
            </Badge>
          </div>
        </CardBody>
      </Card>

      {verifyError && (
        <div className="flex items-start gap-2.5 rounded border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{verifyError}</span>
        </div>
      )}

      {/* 6 / 6 Workbench Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 6 Cols: Structured Profile */}
        <div className="space-y-5 lg:col-span-6">
          <Card>
            <CardHeader title="Profile Summary" subtitle={`${candidate.resumeId} · ${candidate.filename}`} />
            <CardBody className="space-y-3">
              <p className="text-sm leading-relaxed text-zinc-300">{extraction.profileSummary}</p>
              {extraction.missingFields?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                  <span className="font-medium">Missing:</span>
                  {extraction.missingFields.map((f) => <Badge key={f} variant="amber">{f}</Badge>)}
                </div>
              )}
              {extraction.uncertainties?.length > 0 && (
                <div className="rounded border border-zinc-700 bg-[#0A0A0B] px-3 py-2 text-xs text-zinc-300">
                  <strong>Uncertainties:</strong> {extraction.uncertainties.join('; ')}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Skills" action={<Code2 className="h-4 w-4 text-emerald-400" />} />
            <CardBody>
              <div className="flex flex-wrap gap-1.5">
                {(extraction.skills || []).map((skill) => (
                  <Badge key={skill} variant="emerald">{skill}</Badge>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Experience & Education" action={<Briefcase className="h-4 w-4 text-zinc-400" />} />
            <CardBody className="space-y-4">
              {(extraction.workExperience || []).map((exp, idx) => (
                <div key={idx} className="rounded border border-zinc-800 bg-[#0A0A0B] p-3.5">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{exp.role || 'Role N/A'}</p>
                    <span className="font-mono text-xs text-zinc-400">{exp.duration || 'N/A'}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-emerald-400">{exp.company || 'Company N/A'}</p>
                  {exp.highlights?.length > 0 && (
                    <ul className="mt-2 list-disc pl-4 text-xs text-zinc-300 space-y-1">
                      {exp.highlights.map((h, i) => <li key={i}>{h}</li>)}
                    </ul>
                  )}
                </div>
              ))}

              <div className="border-t border-zinc-800 pt-3 space-y-2">
                {(extraction.education || []).map((edu, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-2 rounded border border-zinc-800 bg-[#0A0A0B] p-3">
                    <div className="flex items-start gap-2">
                      <GraduationCap className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-white">{edu.degree || 'Degree N/A'}</p>
                        <p className="text-[11px] text-zinc-400">{edu.institution || 'Institution N/A'}</p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-zinc-400">{edu.graduationYear || 'null'}</span>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader title="Projects" action={<FolderGit2 className="h-4 w-4 text-zinc-400" />} />
              <CardBody>
                {extraction.projects?.length === 0 ? (
                  <p className="text-xs text-amber-300">No projects stated.</p>
                ) : (
                  <div className="space-y-2">
                    {extraction.projects.map((p, i) => (
                      <div key={i} className="rounded border border-zinc-800 bg-[#0A0A0B] p-3">
                        <p className="text-xs font-semibold text-white">{p.name}</p>
                        {p.description && <p className="mt-1 text-[11px] text-zinc-400">{p.description}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Certifications" action={<Award className="h-4 w-4 text-zinc-400" />} />
              <CardBody>
                {extraction.certifications?.length === 0 ? (
                  <p className="text-xs text-amber-300">No certifications stated.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {extraction.certifications.map((c, i) => (
                      <li key={i} className="rounded border border-zinc-800 bg-[#0A0A0B] px-3 py-2 text-xs text-zinc-200">{c}</li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>
          </div>
        </div>

        {/* Right 6 Cols: Tabbed Evidence & Grounding Inspector */}
        <Card className="lg:col-span-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-[#0D0D0F] px-4 py-2.5">
            <div className="flex flex-wrap gap-1">
              {INSPECTOR_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {activeTab === 'json' && (
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex h-7 items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 text-[11px] text-zinc-200 hover:bg-zinc-800"
              >
                {copiedJson ? <><Check className="h-3 w-3 text-emerald-400" /> Copied</> : <><Copy className="h-3 w-3" /> Copy</>}
              </button>
            )}
          </div>

          <CardBody className="flex-1">
            {activeTab === 'quotes' && (
              <div className="space-y-2.5">
                <p className="text-xs text-zinc-400">Click any quote to highlight it in Source Text:</p>
                {(extraction.evidenceQuotes || []).map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveQuote(item.quote);
                      setActiveTab('source');
                    }}
                    className="w-full rounded border border-zinc-800 bg-[#0A0A0B] p-3 text-left hover:border-emerald-500/40 transition-colors"
                  >
                    <Badge variant="neutral" className="mb-1.5 font-mono">{item.field}</Badge>
                    <p className="text-xs italic text-zinc-300">“{item.quote}”</p>
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'grounding' && (
              !grounding ? (
                <div className="py-12 text-center text-xs text-zinc-400">
                  Click <strong>Verify Grounding</strong> above to audit extracted claims against source text.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded border border-zinc-800 bg-[#0A0A0B] p-3 text-xs">
                    <span className="text-emerald-400">Supported: {grounding.verification.verifiedClaimsCount}</span>
                    <span className="text-amber-300">Flagged: {grounding.verification.flaggedClaimsCount}</span>
                  </div>
                  <div className="space-y-2 max-h-[420px] overflow-y-auto">
                    {grounding.verification.findings.map((f, idx) => (
                      <div key={idx} className="rounded border border-zinc-800 bg-[#0A0A0B] p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-zinc-400">{f.field}</span>
                          <Badge variant={VERDICT_BADGE[f.verdict] || 'neutral'}>{f.verdict}</Badge>
                        </div>
                        <p className="text-zinc-200">{f.claimedValue}</p>
                        {f.evidenceReference && <p className="text-[11px] italic text-zinc-400">Ref: “{f.evidenceReference}”</p>}
                        {f.correction && <p className="text-[11px] text-amber-300">Correction: {f.correction}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}

            {activeTab === 'source' && (
              <pre className="max-h-[480px] overflow-y-auto whitespace-pre-wrap rounded border border-zinc-800 bg-[#0A0A0B] p-4 font-mono text-xs leading-relaxed text-zinc-300">
                {renderHighlightedResume()}
              </pre>
            )}

            {activeTab === 'json' && (
              <pre className="max-h-[480px] overflow-auto rounded border border-zinc-800 bg-[#0A0A0B] p-4 font-mono text-xs leading-relaxed text-emerald-200">
                {JSON.stringify(extraction, null, 2)}
              </pre>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
