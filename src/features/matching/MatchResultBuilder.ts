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
  RequirementMatch,
  EvidenceLevel,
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

  /**
   * buildFromLLMMatches
   *
   * Accepts pre-evaluated RequirementMatch[] from LLM #2 (Semantic Evidence Evaluator).
   * Skips the DeterministicEvidenceMatcher entirely — the LLM already assigned evidence
   * levels with semantic inference. Only the scorer and knockout logic run here.
   */
  public static buildFromLLMMatches(
    parsed: any,
    llmMatches: RequirementMatch[],
    candidateId = 'candidate_default',
    jobId = `job-${Date.now()}`
  ): JobMatchResult {
    // 4. Deterministic 8-Dimension Scoring (unchanged — LLM gives levels, code calculates scores)
    const { dimensions, overallScore, tailoringOpportunities } = DeterministicScorer.calculateScores(llmMatches);

    // 5. Knockout Evaluation — only knock out if GENUINELY unproven in core_backend
    const knockoutReasons: string[] = [];
    llmMatches.forEach((m) => {
      if (m.importance === 'required' && m.weight >= 1.0 && m.level === 'unproven') {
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
      requirements: llmMatches,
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

  /**
   * Incrementally updates a specific requirement's evidence level and deterministically
   * recalculates dimension scores, overall match percentage, and knockout eligibility.
   */
  public static updateRequirementEvidence(
    currentMatch: JobMatchResult,
    requirementIdOrLabel: string,
    newLevel: EvidenceLevel,
    reasoning?: string
  ): JobMatchResult {
    const updatedReqs: RequirementMatch[] = (currentMatch.requirements || []).map((req) => {
      const matchById = req.requirementId && req.requirementId === requirementIdOrLabel;
      const matchByLabel = req.label && req.label.toLowerCase() === requirementIdOrLabel.toLowerCase();
      const matchBySkill = req.canonicalSkill && req.canonicalSkill.toLowerCase() === requirementIdOrLabel.toLowerCase();

      if (matchById || matchByLabel || matchBySkill) {
        return {
          ...req,
          level: newLevel,
          reasoning: reasoning || `User claimed and verified this competency in their profile. Evidence level upgraded to ${newLevel}.`,
        };
      }
      return req;
    });

    const { dimensions, overallScore, tailoringOpportunities } = DeterministicScorer.calculateScores(updatedReqs);

    const knockoutReasons: string[] = [];
    updatedReqs.forEach((m) => {
      if (m.importance === 'required' && m.weight >= 1.0 && m.level === 'unproven') {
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
      ...currentMatch,
      score: overallScore,
      classification,
      eligible,
      knockoutReasons,
      dimensions,
      requirements: updatedReqs,
      tailoringOpportunities,
      createdAt: new Date().toISOString(),
    };
  }
}

