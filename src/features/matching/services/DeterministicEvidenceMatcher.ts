/**
 * DeterministicEvidenceMatcher
 *
 * @deprecated Primary evidence evaluation now performed by LLM #2
 * (CANDIDATE_EVIDENCE_EVALUATION_PROMPT in FullMatchPrompt.ts) which applies
 * semantic inference rules (Java → multithreading, Node.js → async, etc.).
 *
 * This class is retained as a FALLBACK ONLY \u2014 used when LLM #2 fails or
 * returns invalid output. It uses regex word-boundary matching which cannot
 * handle synonym resolution or skill inference, so it will produce lower
 * match scores than the LLM path for senior engineers.
 *
 * CLASSIFICATION RULES:
 * - strong (1.0): Explicit proof found in experience or project atoms.
 * - partial (0.5): Found in skills matrix or profile, but no experience proof.
 * - unproven (0.0): Nowhere in candidate evidence store.
 */

import {
  JobRequirement,
  EvidenceAtom,
  RequirementMatch,
  EvidenceLevel,
} from '../types/match.types';
import { SKILL_TAXONOMY, CanonicalSkillDefinition } from '../domain/SkillTaxonomy';

export class DeterministicEvidenceMatcher {
  private static taxonomyLookup: Map<string, CanonicalSkillDefinition> = new Map();

  static {
    for (const def of SKILL_TAXONOMY) {
      this.taxonomyLookup.set(def.id, def);
    }
  }

  public static matchRequirements(
    requirements: JobRequirement[],
    evidenceAtoms: EvidenceAtom[]
  ): RequirementMatch[] {
    return requirements.map((req) => this.evaluateSingleRequirement(req, evidenceAtoms));
  }

  private static evaluateSingleRequirement(
    req: JobRequirement,
    evidenceAtoms: EvidenceAtom[]
  ): RequirementMatch {
    const canonicalDef = this.taxonomyLookup.get(req.canonicalSkill);
    const searchTerms: string[] = [req.canonicalSkill, req.label.toLowerCase()];

    if (canonicalDef) {
      canonicalDef.aliases.forEach((a) => searchTerms.push(a.toLowerCase()));
    }

    // Filter evidence atoms that match any alias of this requirement
    const matchingAtoms = evidenceAtoms.filter((atom) => {
      const atomText = atom.text.toLowerCase();
      return searchTerms.some((term) => {
        // Regex word boundary match to avoid false positive substring matches
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'i');
        return regex.test(atomText);
      });
    });

    if (matchingAtoms.length === 0) {
      return {
        requirementId: req.id,
        canonicalSkill: req.canonicalSkill,
        label: req.label,
        dimension: req.dimension,
        importance: req.importance,
        weight: req.weight,
        level: 'unproven',
        evidenceIds: [],
        evidenceAtoms: [],
        matchConfidence: 1.0,
        reasoning: `No explicit evidence found in candidate profile or experience.`,
      };
    }

    // Determine evidence level
    const hasExperience = matchingAtoms.some(
      (a) => a.sourceType === 'experience' || a.sourceType === 'project'
    );
    const level: EvidenceLevel = hasExperience ? 'strong' : 'partial';

    const companies = Array.from(
      new Set(matchingAtoms.map((a) => a.company).filter(Boolean))
    );

    let reasoning = '';
    if (level === 'strong') {
      reasoning = `Demonstrated across ${companies.length > 0 ? companies.join(', ') : 'professional experience'}.`;
    } else {
      reasoning = `Surfaced in candidate technical skills matrix (unproven in work history).`;
    }

    return {
      requirementId: req.id,
      canonicalSkill: req.canonicalSkill,
      label: req.label,
      dimension: req.dimension,
      importance: req.importance,
      weight: req.weight,
      level,
      evidenceIds: matchingAtoms.map((a) => a.id),
      evidenceAtoms: matchingAtoms,
      matchConfidence: 1.0,
      reasoning,
    };
  }
}
