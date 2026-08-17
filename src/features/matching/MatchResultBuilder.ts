/**
 * MatchResultBuilder
 *
 * Coordinates the deterministic matching pipeline:
 * 1. SkillNormalizer on LLM-extracted requirements
 * 2. CandidateEvidenceStore snapshotting
 * 3. DeterministicEvidenceMatcher truth classification
 * 4. DeterministicScorer 8-dimension calculation
 */

import { CandidateProfile } from '@/features/candidate';
import {
  JobMatchResult,
  JobRequirement,
  MATCHING_ENGINE_VERSION,
  TAXONOMY_VERSION,
} from './types/match.types';
import { CandidateEvidenceStore } from './services/CandidateEvidenceStore';
import { DeterministicEvidenceMatcher } from './services/DeterministicEvidenceMatcher';
import { DeterministicScorer } from './services/DeterministicScorer';
import { SkillNormalizer } from './domain/SkillNormalizer';

export class MatchResultBuilder {
  public static buildFromParsedRequirements(
    parsed: any,
    candidate: CandidateProfile,
    candidateId = 'candidate_default',
    jobId = `job-${Date.now()}`
  ): JobMatchResult {
    const rawReqs = Array.isArray(parsed?.requirements) ? parsed.requirements : [];

    // 1. Normalize requirements against Canonical Skill Taxonomy
    const requirements: JobRequirement[] = rawReqs.map((req: any, idx: number) => {
      const label = typeof req === 'string' ? req : (req?.label || req?.name || `Requirement ${idx + 1}`);
      const normalized = SkillNormalizer.normalize(label);

      return {
        id: req?.id || `REQ-${idx + 1}`,
        canonicalSkill: req?.canonicalSkill || normalized.canonicalId,
        label: normalized.canonicalName || label,
        dimension: req?.dimension || normalized.dimension,
        importance: req?.importance === 'preferred' ? 'preferred' : 'required',
        weight: typeof req?.weight === 'number' ? Math.max(0.1, Math.min(1.0, req.weight)) : 1.0,
      };
    });

    // 2. Snapshot Candidate Evidence
    const snapshot = CandidateEvidenceStore.createSnapshot(candidate, candidateId);

    // 3. Deterministic Evidence Matching (Truth Classification)
    const requirementMatches = DeterministicEvidenceMatcher.matchRequirements(
      requirements,
      snapshot.evidenceAtoms
    );

    // 4. Deterministic 8-Dimension Scoring
    const { dimensions, overallScore, tailoringOpportunities } = DeterministicScorer.calculateScores(
      requirementMatches
    );

    // 5. Knockout Evaluation
    const knockoutReasons: string[] = [];
    requirementMatches.forEach((m) => {
      if (m.importance === 'required' && m.weight >= 1.0 && m.level === 'unproven') {
        // High-importance unproven requirement
        if (m.dimension === 'core_backend') {
          knockoutReasons.push(`Unproven core requirement: ${m.label}`);
        }
      }
    });

    const eligible = knockoutReasons.length === 0;
    const classification = !eligible || overallScore < 50
      ? 'gap_identified'
      : overallScore >= 75
      ? 'strong_match'
      : overallScore >= 55
      ? 'moderate_match'
      : 'weak_match';

    return {
      id: `match_${Date.now()}`,
      jobId,
      candidateId,
      jobTitle: parsed?.jobTitle || 'Target Position',
      company: parsed?.company || 'Company',
      score: overallScore,
      classification,
      eligible,
      knockoutReasons,
      dimensions,
      requirements: requirementMatches,
      tailoringOpportunities,
      resumeTailoring: parsed?.resumeTailoring,
      engineVersion: MATCHING_ENGINE_VERSION,
      taxonomyVersion: TAXONOMY_VERSION,
      createdAt: new Date().toISOString(),
    };
  }

  public static build(
    parsed: any,
    candidateId = 'candidate_default',
    jobId = `job-${Date.now()}`
  ): JobMatchResult {
    if (parsed?.dimensions && Array.isArray(parsed.dimensions)) {
      return parsed as JobMatchResult;
    }
    return this.buildFromParsedRequirements(parsed, {} as any, candidateId, jobId);
  }
}
