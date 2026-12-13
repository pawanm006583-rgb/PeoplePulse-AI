import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Edit3,
  Eye,
  FileText,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { SkillTagInput } from '../components/ui/SkillTagInput';
import { PROVIDER_OPTIONS, usePeoplePulse } from '../context/PeoplePulseContext';
import { apiClient } from '../services/apiClient';

const DRAFT_STORAGE_KEY = 'peoplepulse_jd_draft_v1';

const DEPARTMENTS = [
  'Engineering',
  'Data & AI',
  'Product Management',
  'Quality Assurance',
  'People Operations',
  'Design & UX',
];

const EXPERIENCE_RANGES = [
  '0–2 years (Entry Level)',
  '2–4 years (Mid Level)',
  '3–6 years (Senior)',
  '5–8 years (Lead)',
  '8+ years (Principal / Staff)',
];

const WORK_ARRANGEMENTS = ['Hybrid', 'On-site', 'Remote'];

const INITIAL_FORM = {
  jobTitle: '',
  department: 'Engineering',
  experienceRange: '2–4 years (Mid Level)',
  requiredSkills: [],
  preferredSkills: [],
  location: 'Pune',
  workArrangement: 'Hybrid',
};

function formatPlainTextJD(preview) {
  return [
    `${preview.jobTitle}`,
    `Department: ${preview.department} | Location: ${preview.location} (${preview.workArrangement})`,
    '',
    'JOB OVERVIEW',
    preview.jobOverview,
    '',
    'RESPONSIBILITIES',
    ...(preview.responsibilities || []).map((item) => `- ${item}`),
    '',
    'REQUIRED SKILLS',
    (preview.requiredSkills || []).join(', '),
    '',
    'PREFERRED SKILLS',
    (preview.preferredSkills || []).join(', '),
    '',
    'QUALIFICATIONS',
    ...(preview.qualifications || []).map((item) => `- ${item}`),
    '',
    'EXPERIENCE REQUIREMENTS',
    preview.experienceRequirements,
  ].join('\n');
}

export default function JobGeneratorPage() {
  const { provider, setProvider, addJob, jobs } = usePeoplePulse();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [preview, setPreview] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.form) setForm({ ...INITIAL_FORM, ...parsed.form });
        if (parsed?.preview) setPreview(parsed.preview);
        if (parsed?.savedAt) setDraftStatus(`Draft restored (${parsed.savedAt})`);
      }
    } catch {
      // Ignore malformed localStorage data
    }
  }, []);

  const validate = () => {
    const nextErrors = {};
    if (!form.jobTitle.trim()) nextErrors.jobTitle = 'Job title is required.';
    if (!form.department) nextErrors.department = 'Select a department.';
    if (!form.experienceRange) nextErrors.experienceRange = 'Select an experience range.';
    if (form.requiredSkills.length === 0) nextErrors.requiredSkills = 'Add at least one required skill.';
    if (!form.location.trim()) nextErrors.location = 'Location is required.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!validate() || isLoading) return;

    setIsLoading(true);
    setApiError('');
    setDraftStatus('');

    try {
      const data = await apiClient.generateJob({
        jobTitle: form.jobTitle.trim(),
        department: form.department,
        experienceRange: form.experienceRange,
        requiredSkills: form.requiredSkills,
        preferredSkills: form.preferredSkills,
        location: form.location.trim() || 'Pune',
        workArrangement: form.workArrangement,
        provider,
      });

      setPreview(data.jobDescription);
      setMetadata(data.metadata);
      setIsEditing(false);

      const jobId = `JOB-${String(jobs.length + 1).padStart(2, '0')}`;
      addJob({
        jobId,
        jobDescription: data.jobDescription,
        metadata: data.metadata,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      setApiError(err.message || 'Failed to generate job description.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveDraft = () => {
    const savedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ form, preview, savedAt }));
    setDraftStatus(`Draft saved locally at ${savedAt}`);
  };

  const handleClear = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setPreview(null);
    setMetadata(null);
    setApiError('');
    setIsEditing(false);
    setCopied(false);
    setDraftStatus('');
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  };

  const handleCopy = async () => {
    if (!preview) return;
    try {
      await navigator.clipboard.writeText(formatPlainTextJD(preview));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Description Studio"
        description="Configure role parameters and draft schema-validated, bias-neutral job descriptions."
        rightSlot={
          <>
            <select
              aria-label="Select AI Provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="h-8 rounded border border-zinc-800 bg-[#111113] px-2.5 text-xs text-zinc-200 focus:border-emerald-500/70 focus:outline-none"
            >
              {PROVIDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <Badge variant="neutral" className="font-mono">
              POST /api/jobs/generate
            </Badge>
          </>
        }
      />

      {apiError && (
        <div className="flex items-start gap-2.5 rounded border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Document-Editor Layout: 4-col Config Drawer + 8-col Document Sheet */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 h-fit">
          <CardHeader title="Role Specification" subtitle="Fields marked * are required" />
          <CardBody>
            <form onSubmit={handleGenerate} className="space-y-4" noValidate>
              <div>
                <label htmlFor="jobTitle" className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Job Title <span className="text-rose-400">*</span>
                </label>
                <input
                  id="jobTitle"
                  type="text"
                  value={form.jobTitle}
                  onChange={(e) => updateField('jobTitle', e.target.value)}
                  placeholder="e.g., Senior Backend Engineer"
                  className={`h-9 w-full rounded border bg-[#0A0A0B] px-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 ${
                    errors.jobTitle ? 'border-rose-500/70' : 'border-zinc-800 focus:border-emerald-500/70'
                  }`}
                />
                {errors.jobTitle && <p className="mt-1 text-xs text-rose-400">{errors.jobTitle}</p>}
              </div>

              <div>
                <label htmlFor="department" className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Department <span className="text-rose-400">*</span>
                </label>
                <select
                  id="department"
                  value={form.department}
                  onChange={(e) => updateField('department', e.target.value)}
                  className="h-9 w-full rounded border border-zinc-800 bg-[#0A0A0B] px-3 text-sm text-zinc-100 focus:border-emerald-500/70 focus:outline-none"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="experienceRange" className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Experience Range <span className="text-rose-400">*</span>
                </label>
                <select
                  id="experienceRange"
                  value={form.experienceRange}
                  onChange={(e) => updateField('experienceRange', e.target.value)}
                  className="h-9 w-full rounded border border-zinc-800 bg-[#0A0A0B] px-3 text-sm text-zinc-100 focus:border-emerald-500/70 focus:outline-none"
                >
                  {EXPERIENCE_RANGES.map((range) => (
                    <option key={range} value={range}>{range}</option>
                  ))}
                </select>
              </div>

              <SkillTagInput
                label="Required Skills"
                skills={form.requiredSkills}
                onChange={(skills) => updateField('requiredSkills', skills)}
                placeholder="Node.js, MongoDB..."
                required
                error={errors.requiredSkills}
              />

              <SkillTagInput
                label="Preferred Skills"
                skills={form.preferredSkills}
                onChange={(skills) => updateField('preferredSkills', skills)}
                placeholder="Docker, Redis..."
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="location" className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Location <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="location"
                    type="text"
                    value={form.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    className={`h-9 w-full rounded border bg-[#0A0A0B] px-3 text-sm text-zinc-100 focus:outline-none ${
                      errors.location ? 'border-rose-500/70' : 'border-zinc-800 focus:border-emerald-500/70'
                    }`}
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-zinc-300">Arrangement</span>
                  <div className="grid grid-cols-3 gap-1">
                    {WORK_ARRANGEMENTS.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateField('workArrangement', mode)}
                        className={`h-9 rounded border text-[11px] font-medium transition-colors ${
                          form.workArrangement === mode
                            ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                            : 'border-zinc-800 bg-[#0A0A0B] text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-zinc-800">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded bg-emerald-500 px-4 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Generating Document...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Generate Job Description
                    </>
                  )}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-zinc-800 bg-[#0A0A0B] px-3 text-xs font-medium text-zinc-400 hover:text-zinc-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </div>
              </div>

              {draftStatus && <p className="text-xs text-emerald-400">{draftStatus}</p>}
            </form>
          </CardBody>
        </Card>

        <Card className="lg:col-span-8 flex flex-col">
          <CardHeader
            title="Document Editor"
            subtitle={preview ? `${preview.department} · ${preview.location} · ${preview.workArrangement}` : 'Generated job description appears here'}
            action={
              preview && (
                <>
                  {metadata ? (
                    <Badge variant="emerald">{metadata.provider} / {metadata.model}</Badge>
                  ) : (
                    <Badge variant="neutral">Saved Draft</Badge>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsEditing((p) => !p)}
                    className="inline-flex h-8 items-center gap-1.5 rounded border border-zinc-700 bg-zinc-900 px-2.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                  >
                    {isEditing ? <><Eye className="h-3.5 w-3.5" /> Preview</> : <><Edit3 className="h-3.5 w-3.5" /> Edit</>}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex h-8 items-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                  >
                    {copied ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
                  </button>
                </>
              )
            }
          />

          <CardBody className="flex-1 p-6 sm:p-8">
            {!preview ? (
              <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded border border-dashed border-zinc-800 bg-[#0A0A0B] p-8 text-center">
                <FileText className="h-8 w-8 text-zinc-600 mb-3" />
                <p className="font-display text-sm font-medium text-zinc-300">Blank Job Document</p>
                <p className="mt-1 max-w-sm text-xs text-zinc-500">
                  Complete the role specification on the left to generate a structured JD.
                </p>
              </div>
            ) : (
              <article className="mx-auto max-w-3xl space-y-6">
                {metadata?.requiresRecruiterApproval && (
                  <div className="rounded border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
                    Schema validated ({metadata.promptVersion}). Recruiter review &amp; approval required before publishing.
                  </div>
                )}

                <header className="border-b border-zinc-800 pb-4">
                  <h2 className="font-display text-2xl font-semibold text-white">{preview.jobTitle}</h2>
                  <p className="mt-1 font-mono text-xs text-zinc-400">
                    PeoplePulse · {preview.department} · {preview.location} · {preview.workArrangement} · {preview.experienceRange}
                  </p>
                </header>

                <section>
                  <h3 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    01 · Job Overview
                  </h3>
                  {isEditing ? (
                    <textarea
                      rows={3}
                      value={preview.jobOverview}
                      onChange={(e) => setPreview((p) => ({ ...p, jobOverview: e.target.value }))}
                      className="w-full rounded border border-zinc-700 bg-[#0A0A0B] p-3 text-sm text-zinc-200 focus:border-emerald-500/70 focus:outline-none"
                    />
                  ) : (
                    <p className="text-sm leading-relaxed text-zinc-300">{preview.jobOverview}</p>
                  )}
                </section>

                <section>
                  <h3 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    02 · Responsibilities
                  </h3>
                  {isEditing ? (
                    <textarea
                      rows={4}
                      value={(preview.responsibilities || []).join('\n')}
                      onChange={(e) =>
                        setPreview((p) => ({
                          ...p,
                          responsibilities: e.target.value.split('\n').filter((l) => l.trim() !== ''),
                        }))
                      }
                      className="w-full rounded border border-zinc-700 bg-[#0A0A0B] p-3 text-sm text-zinc-200 focus:border-emerald-500/70 focus:outline-none"
                    />
                  ) : (
                    <ul className="list-disc space-y-1.5 pl-5 text-sm text-zinc-300">
                      {(preview.responsibilities || []).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  )}
                </section>

                <div className="grid gap-6 border-y border-zinc-800/80 py-5 sm:grid-cols-2">
                  <section>
                    <h3 className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Required Skills
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(preview.requiredSkills || []).map((skill) => (
                        <Badge key={skill} variant="emerald">{skill}</Badge>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h3 className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Preferred Skills
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(preview.preferredSkills || []).map((skill) => (
                        <Badge key={skill} variant="neutral">{skill}</Badge>
                      ))}
                    </div>
                  </section>
                </div>

                <section>
                  <h3 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    03 · Qualifications &amp; Experience
                  </h3>
                  {isEditing ? (
                    <textarea
                      rows={3}
                      value={(preview.qualifications || []).join('\n')}
                      onChange={(e) =>
                        setPreview((p) => ({
                          ...p,
                          qualifications: e.target.value.split('\n').filter((l) => l.trim() !== ''),
                        }))
                      }
                      className="w-full rounded border border-zinc-700 bg-[#0A0A0B] p-3 text-sm text-zinc-200 focus:border-emerald-500/70 focus:outline-none"
                    />
                  ) : (
                    <ul className="list-disc space-y-1.5 pl-5 text-sm text-zinc-300">
                      {(preview.qualifications || []).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-sm text-zinc-300">{preview.experienceRequirements}</p>
                </section>
              </article>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
