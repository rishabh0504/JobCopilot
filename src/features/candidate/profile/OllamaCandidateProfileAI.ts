import type { NormalizedDocument } from "../normalization/normalization.types";
import type { CandidateProfileAI } from "./CandidateProfileExtractor";

export const CANDIDATE_PROFILE_EXTRACTION_SYSTEM_PROMPT = `
You are a precise Technical Resume Analyst.
Your task is to extract canonical, structured candidate profile JSON from the provided plain text and sections of a candidate's resume.

Strict Rules:
1. ONLY report information explicitly stated in the document.
2. Extract the candidate's identity (name, email, phone, location, links like linkedin/github/portfolio).
3. Extract all distinct work experience entries (company, title, start date, end date, location, responsibilities list, technologies list, domains list, achievements list).
4. Extract all technical skills (categorized as frontend, backend, database, cloud, devops, messaging, ai, tool, other with level and yearsOfExperience if stated).
5. Extract education, certifications, projects, domains, and achievements.
6. Return valid JSON adhering to the following schema without markdown formatting or code blocks:

{
  "identity": {
    "name": "Candidate Full Name",
    "email": "user@example.com",
    "phone": "+123456789",
    "location": "City, Country",
    "links": [
      { "type": "linkedin", "url": "https://linkedin.com/in/..." },
      { "type": "github", "url": "https://github.com/..." }
    ]
  },
  "summary": "Brief executive summary",
  "experience": [
    {
      "id": "exp_1",
      "company": "Company Name",
      "title": "Job Title",
      "startDate": "YYYY-MM",
      "endDate": "YYYY-MM or Present",
      "location": "Location",
      "responsibilities": ["..."],
      "technologies": ["TypeScript", "Node.js", "React"],
      "domains": ["FinTech", "Banking"],
      "achievements": ["Improved throughput by 40%"],
      "evidenceIds": []
    }
  ],
  "skills": [
    {
      "id": "skill_1",
      "name": "TypeScript",
      "canonicalName": "typescript",
      "category": "backend",
      "yearsOfExperience": 8,
      "evidenceIds": []
    }
  ],
  "education": [
    {
      "id": "edu_1",
      "institution": "University",
      "degree": "B.Tech",
      "fieldOfStudy": "Computer Science",
      "evidenceIds": []
    }
  ],
  "certifications": [],
  "projects": [],
  "domains": [
    { "id": "dom_1", "name": "FinTech", "years": 5, "evidenceIds": [] }
  ],
  "achievements": [],
  "languages": [
    { "name": "English", "proficiency": "fluent" }
  ]
}
`;

export class OllamaCandidateProfileAI implements CandidateProfileAI {
  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
  ) {}

  async extractCandidateProfile(document: NormalizedDocument): Promise<unknown> {
    const userPrompt = `Document Plain Text:\n${document.plainText.slice(0, 15000)}`;

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: CANDIDATE_PROFILE_EXTRACTION_SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        stream: false,
        format: "json",
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama failed with status ${response.status}`);
    }

    const data = await response.json();
    const content = data.message?.content || "{}";

    try {
      return JSON.parse(content);
    } catch {
      // If Ollama wrapped in markdown blocks
      const clean = content.replace(/```json\n?|\n?```/g, "").trim();
      return JSON.parse(clean);
    }
  }
}
