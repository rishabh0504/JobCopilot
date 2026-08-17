<p align="center">
  <img src="src/assets/icons/logo.png" alt="JobCopilot Logo" width="80" height="80" style="border-radius: 16px;" />
</p>

<h1 align="center">JobCopilot — Privacy-First AI Career & ATS Optimization Engine</h1>

<p align="center">
  <strong>Production-Grade Chrome Extension (Manifest V3)</strong> powered by <strong>Local LLMs (Ollama)</strong>, deterministic evidence-grounded ATS matching, zero-data-leakage DOM sanitization, and 1-click Harvard/FAANG ATS resume generation.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-blue?style=flat-square" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Privacy-100%25_Local_LLM-emerald?style=flat-square" alt="100% Local LLM" />
  <img src="https://img.shields.io/badge/React-18.3-61dafb?style=flat-square" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178c6?style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-5.4-646cff?style=flat-square" alt="Vite" />
</p>

---

## 🌟 Key Features & Architectural Capabilities

### 1. 🛡️ 100% Private, Local LLM Intelligence
- **Zero Cloud Leakage**: Connects directly to your local **Ollama** runtime (`localhost:11434`) via Chrome MV3 background port streaming. Your sensitive resume data and job browsing history **never** leave your machine.
- **Port Streaming Architecture**: Unlocks unbounded, zero-timeout token streaming decoupled from the popup's transient lifecycle.

### 2. 🎯 Evidence-Grounded ATS Matching Engine
- **Deterministic Math, Not LLM Hallucinations**:
  $$\text{DimensionScore} = \frac{\sum (\text{weight} \times \text{multiplier})}{\sum \text{weight}} \times 100$$
  where `EVIDENCE_MULTIPLIER = { strong: 1.0, partial: 0.5, unproven: 0.0 }`.
- **8 Core Engineering Dimensions**:
  1. `Core Backend & Languages` (Node.js, TypeScript, Python, REST, Microservices)
  2. `Data & Databases` (PostgreSQL, MongoDB, MySQL, Redis, Query Tuning)
  3. `Messaging & Streaming` (Kafka, SQS, RabbitMQ, Event-Driven Architecture)
  4. `Cloud & DevOps` (Docker, Kubernetes, AWS, Azure, GCP, CI/CD)
  5. `System Design & Leadership` (System Architecture, Monolith Decomposition, Mentorship)
  6. `Security & Identity` (UAE Pass, OAuth2, JWT, Rate Limiting, SQLi/XSS Prevention)
  7. `Testing & Quality` (Unit Testing, Jest, Mocha, JUnit, Contract Tests)
  8. `Documentation & Standards` (OpenAPI, Swagger, Postman, Runbooks)

### 3. 🔍 Candidate Evidence Store & Provenance Tracking
- **Fact vs. Interpretation Separation**: Automatically parses and indexes your uploaded resume into immutable `EvidenceAtom[]` facts with exact company/role breadcrumbs (e.g. `[E-102] EZY.ai (Senior Backend Engineer)`).
- **Anti-Hallucination Invariant**: If a technology (e.g. *Jest* or *Swagger*) is not in your background, the engine classifies it strictly as **`unproven`** rather than assuming capability.

### 4. 📄 Traceable ATS Tailored Resume Generator
- **Natural Executive Prose**: Bans repetitive, robotic templates (e.g. repeating `"Accomplished [X], as measured by [Y]..."`) in favor of senior engineering action verbs (*Architected*, *Engineered*, *Optimized*, *Spearheaded*).
- **Claim-Level Evidence Validator**: Validates every generated bullet against your candidate evidence store to guarantee zero fabricated metrics or tools.
- **1-Click Native PDF Export**: Clean, single-column Harvard/FAANG typography rendered through a dedicated extension print engine with zero CSP blocking or blank tabs.

### 5. 🧹 DOM Sanitization Pipeline (`web-extractor`)
- Strips non-content tags (`script`, `style`, `svg`, `canvas`), tracking cookies, and boilerplate to compress raw web pages by **60–85%**, reducing LLM context overhead and latency.

---

## 🏗️ System Architecture & Data Flow

```text
                    ┌─────────────────────────┐
                    │      Job Posting        │
                    └────────────┬────────────┘
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │  `web-extractor` Engine │ (DOM Sanitization & Token Pruning)
                    └────────────┬────────────┘
                                 │
                                 ▼
                    ┌─────────────────────────┐
                    │   Requirement LLM       │ (Extraction & Dimension Mapping)
                    └────────────┬────────────┘
                                 │
                                 ▼
                         JobRequirement[]
                                 │
Candidate Profile                │
       │                         │
       ▼                         ▼
┌───────────────┐        ┌──────────────────┐
│Evidence Store │        │  Skill Taxonomy  │ (Canonical normalizer: Node.js, Postgres...)
│(EvidenceAtom[])        └────────┬─────────┘
└───────┬───────┘                 │
        │                         │
        └────────────┬────────────┘
                     ▼
          Deterministic Matcher    (Classifies: Strong 1.0, Partial 0.5, Unproven 0.0)
                     │
                     ▼
            RequirementMatch[]
                     │
                     ▼
          Deterministic Scorer     (Computes 8-Dimension weighted composite)
                     │
                     ▼
               Match Report        (Dimensional meters & provenance quote cards)
                     │
          ┌──────────┴──────────┐
          ▼                     ▼
   Tailoring Engine         Gap Analysis ("Add if factually supported")
          │
          ▼
   Resume Generator         (Executive leadership bullets & tech stack weaving)
          │
          ▼
 Claim Evidence Validator   (Validates claims vs. candidate EvidenceAtom[] store)
          │
      ┌───┴───┐
      ▼       ▼
    PASS     FAIL
      │       │
      │       └──→ Auto-Regenerate (Max 2 safe attempts)
      │
      ▼
   Final Resume             (100% Truth Grounded Markdown & 1-Click PDF Export)
```

---

## 🔒 Security & Privacy Model

| Security Dimension | Implementation Guarantee |
| :--- | :--- |
| **Data Residency** | **100% Local Execution**. Candidate resumes, match verdicts, and tailored resumes are processed exclusively via Ollama on `localhost`. |
| **Persistence Isolation** | Candidate profiles and cached job sessions are stored securely in Chrome's sandboxed `chrome.storage.local`. No external databases or analytics trackers. |
| **Content Security Policy (CSP)** | Complies with strict Chrome Manifest V3 CSP. No remote script execution, `eval()`, or unsafe `blob:` document writing. |
| **Anti-Hallucination** | Hardened claim-level validation ensures generated resumes contain 0 fabricated skills, employers, or metrics. |

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: `v18+` (or `v20+` recommended)
- **pnpm**: `v9+`
- **Ollama**: Installed and running locally ([Download Ollama](https://ollama.ai))

### 2. Configure Ollama for Chrome Extension Access (CORS)
To allow Chrome Extensions to communicate with your local Ollama port (`http://localhost:11434`):

```bash
# On macOS:
launchctl setenv OLLAMA_ORIGINS "chrome-extension://*,http://localhost:*"

# On Linux:
export OLLAMA_ORIGINS="chrome-extension://*,http://localhost:*"
```
> 💡 *Note:* Quit Ollama completely from your menu bar and restart it for the environment variable to take effect.

---

## 🛠️ Build & Installation

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-username/JobCopilot.git
cd JobCopilot
pnpm install
```

### 2. Build the Production Extension Bundle
```bash
pnpm run build
```
This runs TypeScript validation and compiles the optimized bundle into `dist/`.

### 3. Load into Google Chrome
1. Open Google Chrome and go to `chrome://extensions/`.
2. Enable **Developer mode** (top-right toggle).
3. Click **"Load unpacked"** (top-left button).
4. Select the **`dist`** folder inside this repository.
5. Pin **JobCopilot** to your Chrome toolbar.

---

## 📖 How to Use JobCopilot

### Step 1: Upload Your Master Resume
1. Click the **JobCopilot** icon in Chrome.
2. Open the slide-out menu (☰) $\to$ **Candidate Profile**.
3. Upload your PDF or DOCX resume.
4. The engine automatically extracts and indexes your work history, skills, and education into your sandboxed **Evidence Store**.

### Step 2: Analyze Any Job Posting
1. Navigate to any job posting (e.g. LinkedIn, Indeed, Greenhouse, Lever, Workday).
2. Open the extension and click **Analyze**.
3. View the sanitized JD breakdown, core requirements, and token compression stats.

### Step 3: Run Evidence-Grounded ATS Match
1. Click **Match Profile**.
2. Inspect the **8-Dimension Coverage Meters** and explore the **Evidence** tab to see exact company breadcrumbs proving each skill.
3. Review the **Opportunities** tab for honest suggestions on what to surface if you have real experience.

### Step 4: Export Tailored Resume
1. Click **Download PDF** to open the native print dialog with FAANG/Harvard typography.
2. Click **Preview** to inspect or copy the clean Markdown resume.

---

## 📁 Repository Structure

```text
JobCopilot/
├── dist/                          # Compiled Manifest V3 extension bundle
├── manifest.json                  # Extension manifest (permissions, icons, background worker)
├── vite.config.ts                 # Vite + Rollup multi-entry build configuration
├── package.json
└── src/
    ├── background/
    │   └── service-worker.ts      # MV3 Service Worker (lifecycle & Ollama streaming)
    ├── features/
    │   ├── candidate/             # Resume Ingestion, Document Parsing & Extraction
    │   │   ├── extraction/        # PDF & DOCX binary extractors
    │   │   ├── profile/           # Profile Validator, Merger & Serializer
    │   │   └── index.ts
    │   ├── matching/              # Deterministic Evidence-Grounded ATS Engine
    │   │   ├── domain/            # SkillTaxonomy.ts & SkillNormalizer.ts
    │   │   ├── services/          # EvidenceStore, Matcher, Scorer & ResumeValidator
    │   │   ├── llm/               # FullMatchPrompt.ts & ResumeGenerationPrompt.ts
    │   │   ├── types/             # match.types.ts
    │   │   └── JobMatchService.ts
    │   ├── web-extractor/         # HTML DOM Sanitization & Token Pruning Pipeline
    │   └── ai-integration/        # Storage management, session persistence, Ollama client
    ├── popup/
    │   ├── views/                 # MainAnalyzeView, CandidateView, JobsListView, AboutView
    │   ├── components/            # MatchReportView, AppNavigationDrawer
    │   ├── App.tsx                # Main extension viewport & state coordinator
    │   └── index.html             # Popup entrypoint
    └── print/
        ├── print.ts               # Extension print engine & markdown parser
        └── index.html             # Harvard/FAANG PDF print layout
```

---

## 📜 License
Distributed under the MIT License. Built with ❤️ for privacy-conscious engineers and job seekers.
