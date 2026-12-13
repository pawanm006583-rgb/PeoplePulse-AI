import { createContext, useContext, useState } from 'react';

const PeoplePulseContext = createContext(null);

export const DEFAULT_PROVIDER = 'ollama';

export const PROVIDER_OPTIONS = [
  { value: 'ollama', label: 'Ollama (Local Default)' },
  { value: 'primary', label: 'Primary (Env Configured)' },
  { value: 'secondary', label: 'Secondary (Env Configured)' },
  { value: 'gemini', label: 'Gemini' },
  { value: 'groq', label: 'Groq' },
];

export function PeoplePulseProvider({ children }) {
  const [provider, setProvider] = useState(DEFAULT_PROVIDER);
  const [jobs, setJobs] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [groundingsByResumeId, setGroundingsByResumeId] = useState({});
  const [matches, setMatches] = useState([]);
  const [biasTests, setBiasTests] = useState([]);
  const [summariesByMatchKey, setSummariesByMatchKey] = useState({});
  const [reviewHistory, setReviewHistory] = useState([]);

  const addJob = (jobRecord) => {
    setJobs((prev) => [jobRecord, ...prev]);
  };

  const upsertResume = (resumeRecord) => {
    setResumes((prev) => {
      const idx = prev.findIndex((r) => r.resumeId === resumeRecord.resumeId);
      if (idx === -1) return [resumeRecord, ...prev];
      const next = [...prev];
      next[idx] = { ...next[idx], ...resumeRecord };
      return next;
    });
  };

  const saveGrounding = (resumeId, groundingResult) => {
    setGroundingsByResumeId((prev) => ({
      ...prev,
      [resumeId]: groundingResult,
    }));
  };

  const addMatch = (matchRecord) => {
    setMatches((prev) => {
      const filtered = prev.filter(
        (m) => !(m.resumeId === matchRecord.resumeId && m.jobId === matchRecord.jobId)
      );
      return [matchRecord, ...filtered];
    });
  };

  const addBiasTest = (biasRecord) => {
    setBiasTests((prev) => [biasRecord, ...prev]);
  };

  const updateBiasInvestigation = (testId, investigationNote, investigationStatus) => {
    setBiasTests((prev) =>
      prev.map((t) =>
        t.id === testId
          ? { ...t, investigationNote, investigationStatus }
          : t
      )
    );
  };

  const saveRecruiterSummary = (matchKey, summaryResult) => {
    setSummariesByMatchKey((prev) => ({
      ...prev,
      [matchKey]: summaryResult,
    }));
  };

  const submitReviewDecision = (matchKey, decisionRecord) => {
    setReviewHistory((prev) => [decisionRecord, ...prev]);
    setMatches((prev) =>
      prev.map((m) =>
        `${m.jobId}::${m.resumeId}` === matchKey
          ? { ...m, reviewStatus: decisionRecord.decision }
          : m
      )
    );
  };

  return (
    <PeoplePulseContext.Provider
      value={{
        provider,
        setProvider,
        jobs,
        addJob,
        resumes,
        upsertResume,
        groundingsByResumeId,
        saveGrounding,
        matches,
        addMatch,
        biasTests,
        addBiasTest,
        updateBiasInvestigation,
        summariesByMatchKey,
        saveRecruiterSummary,
        reviewHistory,
        submitReviewDecision,
      }}
    >
      {children}
    </PeoplePulseContext.Provider>
  );
}

export function usePeoplePulse() {
  const ctx = useContext(PeoplePulseContext);
  if (!ctx) {
    throw new Error('usePeoplePulse must be used within PeoplePulseProvider');
  }
  return ctx;
}
