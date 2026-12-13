import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Loader2,
  Play,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { PROVIDER_OPTIONS, usePeoplePulse } from '../context/PeoplePulseContext';
import { apiClient } from '../services/apiClient';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.txt'];
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const STATUS_BADGE_MAP = {
  Uploaded: 'neutral',
  Processing: 'lime',
  Completed: 'emerald',
  Failed: 'rose',
  'Unsupported Format': 'amber',
};

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileExtension(name) {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

function isSupportedFile(file) {
  const ext = getFileExtension(file.name);
  if (ALLOWED_EXTENSIONS.includes(ext)) return true;
  return ALLOWED_MIME_TYPES.has(file.type);
}

export default function ResumeScreeningPage() {
  const { provider, setProvider, upsertResume } = usePeoplePulse();
  const [files, setFiles] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [validationErrors, setValidationErrors] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });
  const [pasteText, setPasteText] = useState('');

  const idCounterRef = useRef(1);
  const fileInputRef = useRef(null);
  const filesRef = useRef(files);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    return () => {
      for (const item of filesRef.current) {
        if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
      }
    };
  }, []);

  const handleIncomingFiles = async (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const nextErrors = [];
    const accepted = [];

    for (const file of incoming) {
      if (!isSupportedFile(file)) {
        nextErrors.push(`"${file.name}" rejected: only PDF, DOCX, and TXT files are supported.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        nextErrors.push(`"${file.name}" rejected: exceeds 2 MB limit (${formatBytes(file.size)}).`);
        continue;
      }
      if (file.size === 0) {
        nextErrors.push(`"${file.name}" rejected: file is empty.`);
        continue;
      }

      const ext = getFileExtension(file.name);
      const isText = ext === '.txt' || file.type === 'text/plain';
      let textContent = null;
      if (isText) {
        try {
          textContent = await file.text();
        } catch {
          textContent = null;
        }
      }

      const candidateId = `RES-UP-${String(idCounterRef.current).padStart(3, '0')}`;
      idCounterRef.current += 1;
      const objectUrl = URL.createObjectURL(file);

      accepted.push({
        id: `${candidateId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        candidateId,
        name: file.name,
        size: file.size,
        extension: ext || '.file',
        isText,
        textContent,
        objectUrl,
        status: isText ? 'Uploaded' : 'Unsupported Format',
        errorMessage: isText
          ? null
          : 'Binary PDF/DOCX text extraction is not implemented; upload .txt or paste resume text.',
      });
    }

    setValidationErrors(nextErrors);
    if (accepted.length > 0) setFiles((prev) => [...prev, ...accepted]);
  };

  const handleAddPastedResume = () => {
    if (!pasteText.trim()) return;
    const candidateId = `RES-TXT-${String(idCounterRef.current).padStart(3, '0')}`;
    idCounterRef.current += 1;

    setFiles((prev) => [
      ...prev,
      {
        id: `${candidateId}-${Date.now()}`,
        candidateId,
        name: `${candidateId}.txt (Pasted)`,
        size: new Blob([pasteText]).size,
        extension: '.txt',
        isText: true,
        textContent: pasteText.trim(),
        objectUrl: null,
        status: 'Uploaded',
        errorMessage: null,
      },
    ]);
    setPasteText('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleIncomingFiles(e.dataTransfer.files);
  };

  const handleRemoveFile = (id) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.objectUrl) URL.revokeObjectURL(target.objectUrl);
      return prev.filter((f) => f.id !== id);
    });
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (previewItem?.id === id) setPreviewItem(null);
  };

  const toggleSelectAll = () => {
    if (files.length === 0) return;
    if (selectedIds.size === files.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(files.map((f) => f.id)));
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRunScreening = async () => {
    const targets = files.filter((f) => selectedIds.has(f.id));
    if (targets.length === 0 || isBatchRunning) return;

    setIsBatchRunning(true);
    setBatchProgress({ current: 0, total: targets.length });

    for (let i = 0; i < targets.length; i += 1) {
      const item = targets[i];

      if (!item.isText || !item.textContent?.trim()) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === item.id
              ? { ...f, status: 'Failed', errorMessage: 'Cannot extract: binary PDF/DOCX parsing is not implemented.' }
              : f
          )
        );
        setBatchProgress({ current: i + 1, total: targets.length });
        continue;
      }

      setFiles((prev) =>
        prev.map((f) => (f.id === item.id ? { ...f, status: 'Processing', errorMessage: null } : f))
      );

      try {
        const result = await apiClient.extractResume({
          resumeId: item.candidateId,
          resumeText: item.textContent,
          provider,
        });

        setFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, status: 'Completed', errorMessage: null } : f))
        );

        upsertResume({
          resumeId: item.candidateId,
          filename: item.name,
          resumeText: item.textContent,
          extraction: result.extraction,
          metadata: result.metadata,
        });
      } catch (err) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === item.id ? { ...f, status: 'Failed', errorMessage: err.message || 'Extraction failed.' } : f
          )
        );
      }

      setBatchProgress({ current: i + 1, total: targets.length });
    }

    setIsBatchRunning(false);
  };

  const uploadedCount = files.length;
  const processedCount = files.filter((f) => f.status === 'Completed').length;
  const pendingCount = files.filter((f) => f.status === 'Uploaded' || f.status === 'Processing').length;
  const allSelected = files.length > 0 && selectedIds.size === files.length;
  const progressPct =
    batchProgress.total > 0 ? Math.round((batchProgress.current / batchProgress.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resume Processing Workspace"
        description="Stage .txt resumes or paste candidate text to run structured JSON extraction."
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
            <Badge variant="neutral" className="font-mono">POST /api/resumes/extract</Badge>
          </>
        }
      />

      {/* Compact Telemetry Strip */}
      <Card className="grid grid-cols-3 divide-x divide-zinc-800 bg-[#0D0D0F]">
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Staged</p>
          <p className="mt-1 font-display text-2xl font-semibold text-white tabular-nums">{uploadedCount}</p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Extracted</p>
          <p className="mt-1 font-display text-2xl font-semibold text-emerald-400 tabular-nums">{processedCount}</p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Pending</p>
          <p className="mt-1 font-display text-2xl font-semibold text-amber-300 tabular-nums">{pendingCount}</p>
        </div>
      </Card>

      {/* Intake Split */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="File Dropzone"
            subtitle=".txt extracted live · .pdf/.docx staged only (binary parser not implemented)"
            action={<Badge variant="neutral">Max 2 MB</Badge>}
          />
          <CardBody>
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded border border-dashed px-6 py-10 text-center transition-colors ${
                isDragging ? 'border-emerald-400 bg-emerald-500/10' : 'border-zinc-700 bg-[#0A0A0B] hover:border-zinc-500'
              }`}
            >
              <UploadCloud className="mb-3 h-7 w-7 text-emerald-400" />
              <p className="text-sm font-medium text-zinc-200">Drop resume files here, or click to browse</p>
              <p className="mt-1 text-xs text-zinc-500">Supports .txt, .pdf, .docx up to 2 MB</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={(e) => {
                  handleIncomingFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {validationErrors.length > 0 && (
              <div className="mt-4 space-y-1 rounded border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                <div className="flex items-center gap-2 font-semibold text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Validation Warnings</span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5">
                  {validationErrors.map((err, idx) => <li key={idx}>{err}</li>)}
                </ul>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Quick Paste" subtitle="Stage plain-text resumes directly" />
          <CardBody className="space-y-3">
            <textarea
              rows={6}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste fictional resume text here..."
              className="w-full rounded border border-zinc-800 bg-[#0A0A0B] p-3 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-emerald-500/70 focus:outline-none"
            />
            <button
              type="button"
              disabled={!pasteText.trim()}
              onClick={handleAddPastedResume}
              className="inline-flex h-9 w-full items-center justify-center rounded border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 disabled:opacity-40 transition-colors"
            >
              Stage Pasted Resume
            </button>
          </CardBody>
        </Card>
      </div>

      {/* Processing Queue Table */}
      <Card>
        <CardHeader
          title="Ingestion Queue"
          subtitle="Select .txt resumes and run extraction"
          action={
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-zinc-400">{selectedIds.size} selected</span>
              <button
                type="button"
                disabled={selectedIds.size === 0 || isBatchRunning}
                onClick={handleRunScreening}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-emerald-500 px-3.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-40 transition-colors"
              >
                {isBatchRunning ? (
                  <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Extracting...</>
                ) : (
                  <><Play className="h-3.5 w-3.5" /> Run AI Extraction</>
                )}
              </button>
            </div>
          }
        />

        {(isBatchRunning || batchProgress.total > 0) && (
          <div className="border-b border-zinc-800 bg-[#0D0D0F] px-5 py-2.5">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-zinc-300">
              <span>PROGRESS ({batchProgress.current} / {batchProgress.total})</span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-800">
              <div className="h-full rounded-full bg-emerald-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-[#0D0D0F] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all resumes"
                    className="h-4 w-4 rounded border-zinc-700 bg-[#0A0A0B] accent-emerald-500"
                  />
                </th>
                <th className="px-4 py-3">Resume ID</th>
                <th className="px-4 py-3">Filename</th>
                <th className="px-4 py-3 text-right">Size</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {files.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-zinc-500">
                    No resumes staged yet. Upload a .txt file or paste resume text above.
                  </td>
                </tr>
              ) : (
                files.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-900/70 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(item.id)}
                        onChange={() => toggleSelectOne(item.id)}
                        aria-label={`Select ${item.name}`}
                        className="h-4 w-4 rounded border-zinc-700 bg-[#0A0A0B] accent-emerald-500"
                      />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-emerald-400">
                      {item.candidateId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-zinc-200">{item.name}</p>
                      {item.errorMessage && <p className="mt-0.5 text-xs text-rose-300">{item.errorMessage}</p>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-zinc-400 tabular-nums">
                      {formatBytes(item.size)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge variant={STATUS_BADGE_MAP[item.status] || 'neutral'}>{item.status}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-800"
                        >
                          <Eye className="h-3.5 w-3.5" /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(item.id)}
                          className="inline-flex items-center rounded border border-zinc-800 bg-[#0A0A0B] p-1.5 text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {previewItem && (
        <Card>
          <CardHeader
            title={`Source Preview · ${previewItem.candidateId}`}
            subtitle={`${previewItem.name} (${formatBytes(previewItem.size)})`}
            action={
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            }
          />
          <CardBody>
            {previewItem.isText && previewItem.textContent !== null ? (
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded border border-zinc-800 bg-[#0A0A0B] p-4 font-mono text-xs leading-relaxed text-zinc-300">
                {previewItem.textContent}
              </pre>
            ) : (
              <div className="rounded border border-amber-500/30 bg-amber-500/10 p-6 text-center text-xs text-amber-200">
                Binary <code>{previewItem.extension}</code> parsing is not implemented. Upload a <code>.txt</code> file or paste text.
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
