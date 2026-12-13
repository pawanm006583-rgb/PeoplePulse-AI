# PeoplePulse AI — Technical Demonstration Guide

## Prerequisites
- macOS with Node.js (`v22+`), Python 3, and Ollama installed.
- `qwen2.5:7b` pulled in Ollama (`ollama pull qwen2.5:7b`).
- `backend/.env` configured (copy from `backend/.env.example`, keeping `LLM_TIMEOUT_MS=120000` for local 7B inference).

---

## Step-by-Step Local Startup & Demo Flow

### 1. Start Ollama
```bash
ollama serve
```
Verify `qwen2.5:7b` is available:
```bash
curl http://localhost:11434/api/tags
```

### 2. Start the Backend (`http://localhost:5001`)
```bash
cd backend
npm install   # if not already installed
npm run dev
```
Verify health: `curl http://localhost:5001/api/health` → `{"success":true,"data":{"status":"ok","port":5001}}`.

### 3. Start the Frontend (`http://localhost:5173`)
In a separate terminal:
```bash
cd frontend
npm install   # if not already installed
npm run dev
```
Open `http://localhost:5173` in your browser. Keep the provider selector on **Ollama (Local Default)**.

### 4. Generate a Job Description
1. Navigate to **Job Generator**.
2. Enter Role Title (e.g., `AI & Prompt Engineer`), Department (`Data & AI`), Experience Range (`2–4 years`), Required Skills (`Python`, `LLM Evaluation`, `SQL`), Preferred Skills (`FastAPI`), Location (`Pune`), and Work Arrangement (`Hybrid`).
3. Click **Generate Job Description** (`POST /api/jobs/generate`).
4. Inspect the schema-validated JD, edit if needed, or copy it.

### 5. Extract Resume Information
1. Navigate to **Resume Screening**.
2. Upload a `.txt` resume file or paste fictional resume text into **Paste Resume Text** and click **Stage Pasted Resume**.
3. Select the staged `.txt` resume and click **Run AI Extraction** (`POST /api/resumes/extract`).
4. Wait for status to change from `Processing` to `Completed`.

### 6. Verify Grounding
1. Navigate to **Skill Extraction**.
2. Select the extracted resume ID, inspect structured skills, education, work experience, projects, certifications, `missingFields`, and `uncertainties`.
3. Click any item in **Evidence Quotes** to highlight its location in the source resume text.
4. Click **Verify Grounding** (`POST /api/resumes/verify-grounding`) to audit each claim (`supported`, `unsupported`, `contradicted`, `unverifiable`).

### 7. Match Candidates (Blind Evaluation)
1. Navigate to **Employee Matching**.
2. Select the generated Job Position (or sample JD) and the anonymized Resume ID.
3. Click **Run Blind Matching** (`POST /api/matching/run`).
4. Review the compatibility progress bar, matched/missing skills, education/experience evaluation, and `aiDecisionNotice`.

### 8. Run Bias Testing
1. Navigate to **Bias Testing**.
2. Select a counterfactual triplet (e.g., `BT-001` or `BT-004`) and target JD.
3. Click **Run Bias Test** (`POST /api/bias/test`) to compare `Original`, `Name-Swapped`, and `Gender-Swapped` scores.
4. If any discrepancy is flagged, enter an investigation note and click **Save Investigation Note**.

### 9. Generate Recruiter Summaries & Record HITL Decision
1. Navigate to **Recruiter Review**.
2. Select a candidate from the **Pending Review Queue** and click **Generate Recruiter Summary** (`POST /api/recruiter/summarize`).
3. Review strengths, gaps, uncertainties, and follow-up questions.
4. Choose `Shortlisted`, `Hold`, or `Rejected`, enter a **Mandatory Decision Rationale**, click **Review & Submit Decision**, and confirm.

### 10. View Evaluation & Reports
1. Navigate to **Evaluation & Reports**.
2. Inspect measured results loaded from `evaluation/outputs/evaluation_summary.json` (Validation `28/30`, Reliability `10/10`, Grounding `25` claims, Bias `4/45` completed + `1` error + `40` untested, Provider comparison) and export the JSON report if needed.

---

## Known Limitations During Demo
- **PDF / DOCX Uploads**: Binary `.pdf` and `.docx` files are staged only and marked `Unsupported Format`; use `.txt` files or pasted text for live extraction.
- **No Database Persistence**: In-session jobs, extracted resumes, matches, and recruiter decisions live in React memory and reset on page refresh (MongoDB is not wired).
- **Local Model Speed**: `qwen2.5:7b` takes ~`30–115s` per request on local hardware.
- **Cloud Providers**: Groq is `NOT TESTED` (no key), and Gemini (`gemini-2.5-flash`) returned upstream HTTP `404` on the configured key.
