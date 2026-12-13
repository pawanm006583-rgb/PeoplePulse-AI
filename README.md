
<div align="center">

<img src="https://capsule-render.vercel.app/api?type=venom&height=250&color=0:09090f,50:312e81,100:7c3aed&text=PeoplePulse%20AI&fontSize=65&fontColor=ffffff&animation=fadeIn&stroke=8b5cf6&strokeWidth=1" width="100%"/>

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=21&duration=2500&pause=800&color=A78BFA&center=true&vCenter=true&width=750&lines=Intelligent+Recruitment+Assistant;AI-Powered+Resume+Screening;Smart+Job+Description+Generation;Candidate+Matching+%26+Bias+Testing;Human-in-the-Loop+AI" />

<br/>

**An AI-powered recruitment assistant designed to make hiring workflows smarter, more transparent, and more responsible.**

<br/>

<img src="https://img.shields.io/badge/Domain-HR%20%26%20Recruitment-8B5CF6?style=for-the-badge"/>
<img src="https://img.shields.io/badge/AI-LLM%20Powered-06B6D4?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Status-Working%20Prototype-10B981?style=for-the-badge"/>

<br/><br/>

<a href="#features"><img src="https://img.shields.io/badge/Explore-Features-7C3AED?style=for-the-badge"/></a>
<a href="#architecture"><img src="https://img.shields.io/badge/View-Architecture-0891B2?style=for-the-badge"/></a>
<a href="#installation"><img src="https://img.shields.io/badge/Get-Started-059669?style=for-the-badge"/></a>

</div>

---

<a id="overview"></a>

## ✨ What is PeoplePulse AI?

PeoplePulse AI is an intelligent recruitment assistance platform that uses Large Language Models (LLMs) to simplify recruitment workflows.

It helps recruiters:

- Generate professional job descriptions.
- Extract candidate information from resumes.
- Identify and verify candidate skills.
- Match candidates with job requirements.
- Test AI-generated results for potential bias.
- Generate evidence-based recruiter summaries.

> **Our philosophy:** AI should support better hiring decisions, not make them without humans.

---

## 🎯 The Problem vs Our Solution

<table>
<tr>
<td width="50%" valign="top">

### 🔴 The Problem

- Manual resume screening.
- Time-consuming recruitment.
- Inconsistent candidate evaluation.
- Difficulty comparing qualifications.
- Potential bias in automated screening.
- Lack of transparent AI recommendations.

</td>
<td width="50%" valign="top">

### 🟢 Our Solution

- AI-assisted resume extraction.
- Automated job description generation.
- Structured candidate information.
- Qualification-based matching.
- Counterfactual bias testing.
- Human-controlled final decisions.

</td>
</tr>
</table>

---

<a id="features"></a>

## 🚀 Key Features

<details open>
<summary><b>01 — AI Job Description Generator</b></summary>
<br/>

Generate structured job descriptions based on role, experience, education, responsibilities, and required skills.

</details>

<details>
<summary><b>02 — Intelligent Resume Screening</b></summary>
<br/>

Extract candidate information, including:

- Education
- Skills
- Work experience
- Projects
- Certifications

Information is organized into structured JSON.

</details>

<details>
<summary><b>03 — Skill Extraction & Grounding</b></summary>
<br/>

Identify candidate skills and verify whether extracted claims are supported by the original resume.

</details>

<details>
<summary><b>04 — Candidate Matching Engine</b></summary>
<br/>

Compare candidate qualifications with job requirements and provide structured matching information.

</details>

<details>
<summary><b>05 — AI Bias Testing</b></summary>
<br/>

Test whether changing names or gender-related information influences AI-generated results.

**Testing process:**

1. Select an original resume.
2. Create a name-swapped copy.
3. Create a gender-swapped copy.
4. Run all versions through the same workflow.
5. Compare extracted information and matching scores.
6. Flag unexpected differences for human investigation.

</details>

<details>
<summary><b>06 — Recruiter Review Assistant</b></summary>
<br/>

Generate evidence-based summaries to help recruiters understand candidate qualifications and matching results.

</details>

<details>
<summary><b>07 — Evaluation & Reports</b></summary>
<br/>

Inspect validation, reliability, grounding, and bias-testing results.

</details>

---

## 🖥️ Application Modules

| Module | Description |
|---|---|
| Dashboard | Recruitment overview |
| JD Generator | Generate job descriptions |
| Resume Screening | Extract resume information |
| Skill Extraction | Identify candidate skills |
| Matching | Compare candidate qualifications |
| Bias Testing | Investigate potential AI bias |
| Recruiter Review | Review evidence and summaries |
| Evaluation & Reports | Inspect testing results |

---

<a id="architecture"></a>

## 🏗️ System Architecture

![PeoplePulse AI System Architecture](peoplepulse_diagram_fix/system-architecture.svg)

## 🔄 Recruitment Workflow

![PeoplePulse AI Recruitment Workflow](peoplepulse_diagram_fix/recruitment-workflow.svg)


---

## ⚡ Technology Stack

<div align="center">

### Frontend

<img src="https://skillicons.dev/icons?i=react,vite,tailwind,html,css&theme=dark" />

### Backend

<img src="https://skillicons.dev/icons?i=nodejs,express,js&theme=dark" />

### AI & Development

<img src="https://skillicons.dev/icons?i=python,git,github,vscode&theme=dark" />

</div>

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express |
| Local LLM | Ollama, Qwen2.5 7B |
| Cloud AI adapters | Gemini, Groq |
| Data | JSON, CSV |
| Evaluation | Python |

---

## 📊 Dataset

The project uses fictional, synthetically generated recruitment data.

<div align="center">

| Dataset | Records |
|:---:|:---:|
| 👥 Employee Profiles | **300** |
| 📄 Fictional Resumes | **45** |
| ⚖️ Bias Test Triplets | **45** |
| 🔄 Bias Variants | **135** |
| 🧪 Validation Cases | **30** |

</div>

---

## 📈 Evaluation Results

<div align="center">

<img src="https://img.shields.io/badge/Validation-93.3%25-10B981?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Schema%20Validity-100%25-06B6D4?style=for-the-badge"/>
<img src="https://img.shields.io/badge/Grounding%20Sample-25%2F25-8B5CF6?style=for-the-badge"/>

</div>

### Validation Testing

| Metric | Result |
|---|---:|
| Total cases | 30 |
| Passed | 28 |
| Failed | 2 |
| Errors | 0 |
| Pass rate | 93.3% |

### Reliability Testing

| Metric | Result |
|---|---:|
| Successful runs | 10/10 |
| Schema validity | 100% |
| Mean Skill F1 | 1.00 |
| Mean Jaccard Similarity | 1.00 |
| Mean latency | ~95.5 seconds |

### Grounding Verification

| Metric | Result |
|---|---:|
| Resumes audited | 5 |
| Claims audited | 25 |
| Supported claims | 25 |
| Unsupported claims | 0 |

### Bias Testing

- Initial batch: 5 triplets.
- 4 completed successfully.
- 1 encountered an error.
- 40 triplets remained untested.
- Unexpected differences were flagged for investigation.

> Results are based on limited experiments. They do not establish that the AI is completely fair, accurate, or hallucination-free.

---

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone https://github.com/pawanm006583-rgb/PeoplePulse-AI.git
cd PeoplePulse-AI
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Configure Environment

Create a `.env` file inside `backend/` using `.env.example` as a reference.

```env
PORT=5001
LLM_PROVIDER=ollama
LLM_MODEL=qwen2.5:7b
```

### 4. Start Ollama

```bash
ollama serve
```

In another terminal:

```bash
ollama pull qwen2.5:7b
```

### 5. Start Backend

```bash
cd backend
npm run dev
```

### 6. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

*Use the scripts and environment variables defined in your actual project configuration.*

---

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/resumes/extract` | Resume extraction |
| POST | `/api/resumes/verify-grounding` | Claim verification |
| POST | `/api/jobs/generate` | Job description generation |
| POST | `/api/matching/run` | Candidate matching |
| POST | `/api/recruiter/summarize` | Recruiter summary |
| POST | `/api/bias/test` | Bias testing |

---

## 🛡️ Responsible AI

PeoplePulse AI is designed around responsible AI principles.

- **Fairness:** Investigate potential identity-related differences.
- **Transparency:** Provide structured outputs and supporting evidence.
- **Privacy:** Use synthetic recruitment data.
- **Human Oversight:** Keep hiring decisions with recruiters.
- **Accountability:** Document testing failures and limitations.

### Known Limitations

- PDF/DOCX resume parsing is not implemented.
- Persistent database storage is not implemented.
- Local inference has relatively high latency.
- Gemini live testing was unsuccessful during evaluation.
- Groq benchmarking was not completed.
- Not all bias test triplets have been evaluated.
- Two validation cases failed.

---

## 🔮 Future Enhancements

- [ ] PDF and DOCX resume parsing.
- [ ] Persistent database integration.
- [ ] Improved prompt-injection protection.
- [ ] Expanded counterfactual bias testing.
- [ ] More LLM provider benchmarking.
- [ ] Faster inference.
- [ ] Advanced recruiter analytics.
- [ ] Improved evidence visualization.

---

## 📂 Project Documentation

Explore the following project directories:

```text
docs/
├── technical_documentation.md
├── responsible_ai_review.md
├── diagrams.md
└── demo_guide.md

prompts/
├── v1/
└── schemas/

datasets/
├── employees/
├── resumes/
├── bias_variants/
└── validation/
```

---

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&height=150&color=0:7c3aed,50:312e81,100:09090f&section=footer"/>

### 💜 PeoplePulse AI

**Building smarter and more responsible recruitment with AI.**

*AI assists. Humans decide.*

<img src="https://img.shields.io/badge/Made%20with-AI%20%26%20Innovation-8B5CF6?style=for-the-badge"/>

</div>
