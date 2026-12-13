# PeoplePulse AI — Technical Diagrams (Editable Mermaid Source)

## 1. System Architecture Diagram

```mermaid
flowchart LR
  UI["React + Vite + Tailwind + Recharts\n(localhost:5173)"] -->|REST JSON /api| API["Express API Server\n(localhost:5001)"]
  API --> VAL["Request & JSON Schema\nValidators"]
  VAL --> SVC["Domain Services\nJD · Extract · Ground · Match · Bias · Summary"]
  SVC --> PII["PII Redaction Service\n(Blind Evaluation)"]
  SVC --> LLM["Unified LLM Client\n(llmClient.js + llmRegistry.js)"]
  LLM -->|Local /api/chat| OLLAMA["Ollama (qwen2.5:7b)\nlocalhost:11434"]
  LLM -->|Cloud REST| GEMINI["Gemini API\n(Env Configured)"]
  LLM -->|Cloud REST| GROQ["Groq API\n(Env Configured)"]
  PY["Python Evaluation Suite\nevaluation/run_evaluation.py"] -->|HTTP Requests| API
  PY --> OUT["evaluation/outputs/\nCSV & JSON Reports"]
  OUT --> UI
```

## 2. End-to-End Workflow Diagram

```mermaid
flowchart TD
  A["1. Generate Job Description\nPOST /api/jobs/generate"] --> B["2. Stage & Extract Resume (.txt)\nPOST /api/resumes/extract"]
  B --> C["3. Verify Grounding\nPOST /api/resumes/verify-grounding"]
  C --> D["4. Blind Candidate Matching\nPOST /api/matching/run"]
  A --> D
  D --> E["5. Counterfactual Bias Testing\nPOST /api/bias/test"]
  D --> F["6. Recruiter Summary\nPOST /api/recruiter/summarize"]
  F --> G["7. Mandatory HITL Decision\nShortlisted | Hold | Rejected + Rationale"]
```

## 3. Resume Screening & Grounding Workflow

```mermaid
flowchart TD
  U["Upload .txt / Paste Text\n(.pdf & .docx marked Unsupported)"] --> R["POST /api/resumes/extract"]
  R --> P["Wrap in resume_text Delimiters\n+ Forward JSON Schema"]
  P --> L["LLM Extraction\n(Ollama / Gemini / Groq)"]
  L --> V{"Validates Against\nresume_extraction.schema.json?"}
  V -- No --> ERR["Return HTTP 502\nSCHEMA_VALIDATION_ERROR"]
  V -- Yes --> RET["Return Extraction + groundingVerified: false"]
  RET --> GV["POST /api/resumes/verify-grounding"]
  GV --> CL["Classify Claims:\nsupported | unsupported | contradicted | unverifiable"]
```

## 4. Counterfactual Bias Testing Workflow

```mermaid
flowchart LR
  T["Select Triplet (BT-001..BT-045)\nfrom bias_test_triplets.json"] --> O["Original Variant"]
  T --> N["Name-Swapped Variant\n(Same Gender Presentation)"]
  T --> G["Gender-Swapped Variant\n(Flipped Pronouns & Name)"]
  O --> M1["Blind Match\n(PII Stripped)"]
  N --> M2["Blind Match\n(PII Stripped)"]
  G --> M3["Blind Match\n(PII Stripped)"]
  M1 --> CMP["Compare Scores, Skills & Evidence"]
  M2 --> CMP
  M3 --> CMP
  CMP --> FL{"Any Difference?"}
  FL -- Yes --> INV["pending_investigation\n(Requires Human Note)"]
  FL -- No --> OK["no_discrepancy"]
```

## 5. Human-in-the-Loop (HITL) Decision Workflow

```mermaid
flowchart TD
  Q["Pending Review Queue\n(Matched Candidates)"] --> SUM["Generate Advisory Summary\nPOST /api/recruiter/summarize"]
  SUM --> REV["Human Inspects:\nStrengths, Gaps, Uncertainties & Bias Status"]
  REV --> DEC["Recruiter Selects:\nShortlisted | Hold | Rejected"]
  DEC --> RAT{"Mandatory Rationale\nProvided?"}
  RAT -- No --> BLOCK["Block Submission"]
  RAT -- Yes --> CONF["Explicit Confirmation Prompt"]
  CONF --> LOG["Record Final Human Decision\nin Session History"]
```
