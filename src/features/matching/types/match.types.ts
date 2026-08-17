/**
 * Evidence-Grounded ATS Match & Resume Types
 * 
 * CORE ARCHITECTURAL INVARIANT:
 * "LLM = interpretation + language. Deterministic engine = evidence + scoring + truth."
 * "Never use the generated resume as the source of truth for matching."
 */

export const MATCHING_ENGINE_VERSION = '1.0.0';
export const TAXONOMY_VERSION = '2026.08';

export const EVIDENCE_MULTIPLIER = {
  strong: 1.0,   // Explicit experience / project evidence
  partial: 0.5,  // Explicitly present in skills matrix / profile, but no experience proof
  unproven: 0.0, // Nowhere in candidate evidence
} as const;

export type EvidenceLevel = keyof typeof EVIDENCE_MULTIPLIER;

export type MatchDimension =
  | 'core_backend'
  | 'data'
  | 'messaging'
  | 'cloud_devops'
  | 'architecture'
  | 'security'
  | 'testing'
  | 'documentation';

export type ClaimSupport = 'supported' | 'unsupported' | 'ambiguous';

export interface EvidenceAtom {
  id: string; // e.g. "E-101"
  sourceType: 'experience' | 'skills' | 'project' | 'education';
  sourceId: string;
  company?: string;
  role?: string;
  text: string;
  extractionConfidence: number;
}

export interface CandidateProfileSnapshot {
  id: string;
  candidateId: string;
  version: string;
  createdAt: string;
  evidenceAtoms: EvidenceAtom[];
}

export interface JobRequirement {
  id: string; // e.g. "REQ-1"
  canonicalSkill: string;
  label: string;
  dimension: MatchDimension;
  importance: 'required' | 'preferred';
  weight: number; // 0.1 - 1.0
}

export interface RequirementMatch {
  requirementId: string;
  canonicalSkill: string;
  label: string;
  dimension: MatchDimension;
  importance: 'required' | 'preferred';
  weight: number;
  level: EvidenceLevel;
  evidenceIds: string[];
  evidenceAtoms: EvidenceAtom[];
  matchConfidence: number;
  reasoning: string;
}

export interface DimensionScore {
  dimension: MatchDimension;
  label: string;
  score: number; // 0 - 100 (weightedEvidenceCoverage * 100)
  weightedEvidenceCoverage: number; // 0 - 1.0
  requirementCoverage: {
    demonstrated: number; // count of strong + partial
    total: number;
  };
  weight: number;
  requirements: RequirementMatch[];
}

export interface TailoringOpportunity {
  id: string;
  category: string;
  requirement: string;
  impact: 'high' | 'medium' | 'low';
  currentEvidence: string;
  actionableGuidance: string; // "Surface OpenAPI/Swagger if you have real experience."
}

export interface ResumeValidationClaim {
  text: string;
  type: 'technology' | 'action' | 'metric' | 'responsibility';
  support: ClaimSupport;
  evidenceIds: string[];
  reason?: string;
}

export interface ResumeValidationResult {
  valid: boolean;
  claims: ResumeValidationClaim[];
  unsupportedClaims: Array<{ text: string; reason: string }>;
  supportedClaims: Array<{ text: string; evidenceIds: string[] }>;
  ambiguousClaims: Array<{ text: string; reason: string }>;
  warnings: string[];
  regenerationRequired: boolean;
}

export interface TailoredExperienceItem {
  company: string;
  role: string;
  dates?: string;
  location?: string;
  bullets: string[];
  technologies?: string[];
}

export interface TailoredProjectItem {
  name: string;
  role?: string;
  description: string;
  bullets: string[];
  technologies?: string[];
}

export interface TailoredEducationItem {
  degree: string;
  institution: string;
  dates?: string;
  location?: string;
}

export interface ResumeTailoring {
  targetJobTitle: string;
  targetCompany?: string;
  summary: string;
  categorizedSkills: {
    languagesFrameworks: string[];
    cloudDevOpsData: string[];
    aiMlSystems: string[];
    architecturePractices: string[];
  };
  highlightedKeywords: string[];
  experience: TailoredExperienceItem[];
  projects?: TailoredProjectItem[];
  education: TailoredEducationItem[];
  certifications?: string[];
}

export interface JobMatchResult {
  id: string;
  jobId: string;
  candidateId: string;
  jobTitle: string;
  company: string;
  score: number; // 0 - 100 overall weighted deterministic score
  classification: 'strong_match' | 'moderate_match' | 'weak_match' | 'gap_identified';
  eligible: boolean;
  knockoutReasons: string[];
  dimensions: DimensionScore[];
  requirements: RequirementMatch[];
  tailoringOpportunities: TailoringOpportunity[];
  resumeTailoring?: ResumeTailoring;
  tailoredResumeMarkdown?: string;
  tailoredResumeFileName?: string;
  engineVersion: string;
  taxonomyVersion: string;
  createdAt: string;
}
