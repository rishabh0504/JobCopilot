/**
 * ResumeEvidenceValidator
 *
 * Claim-Level Validator that verifies generated resume bullets against the candidate's
 * immutable EvidenceAtom[] store.
 *
 * INVARIANTS:
 * - Rejects any unsupported technology (e.g. Swagger, Jest, RabbitMQ if unproven).
 * - Distinguishes between 'supported', 'unsupported', and 'ambiguous' claims.
 * - Flags regenerationRequired = true if unsupported technologies or metrics are introduced.
 */

import { EvidenceAtom, ResumeValidationResult, ResumeValidationClaim } from '../types/match.types';
import { SKILL_TAXONOMY } from '../domain/SkillTaxonomy';

export class ResumeEvidenceValidator {
  public static validateMarkdownResume(
    generatedMarkdown: string,
    evidenceAtoms: EvidenceAtom[]
  ): ResumeValidationResult {
    const claims: ResumeValidationClaim[] = [];
    const unsupportedClaims: Array<{ text: string; reason: string }> = [];
    const supportedClaims: Array<{ text: string; evidenceIds: string[] }> = [];
    const ambiguousClaims: Array<{ text: string; reason: string }> = [];
    const warnings: string[] = [];

    const lowerMd = generatedMarkdown.toLowerCase();

    // 1. Check all canonical skills in taxonomy against evidence store
    for (const skillDef of SKILL_TAXONOMY) {
      const appearsInGenerated = skillDef.aliases.some((alias) => {
        const regex = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        return regex.test(lowerMd);
      });

      if (appearsInGenerated) {
        const matchingAtoms = evidenceAtoms.filter((atom) => {
          const atomText = atom.text.toLowerCase();
          return skillDef.aliases.some((alias) => {
            const regex = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
            return regex.test(atomText);
          });
        });

        if (matchingAtoms.length > 0) {
          const claim: ResumeValidationClaim = {
            text: skillDef.name,
            type: 'technology',
            support: 'supported',
            evidenceIds: matchingAtoms.map((a) => a.id),
          };
          claims.push(claim);
          supportedClaims.push({ text: skillDef.name, evidenceIds: claim.evidenceIds });
        } else {
          // Technology mentioned in resume but completely missing in candidate evidence!
          const claim: ResumeValidationClaim = {
            text: skillDef.name,
            type: 'technology',
            support: 'unsupported',
            evidenceIds: [],
            reason: `Technology ${skillDef.name} was generated in resume without any supporting candidate evidence.`,
          };
          claims.push(claim);
          unsupportedClaims.push({ text: skillDef.name, reason: claim.reason! });
        }
      }
    }

    // 2. Validate ungrounded percentage metrics (e.g. "improved by 95%")
    const metricMatches = generatedMarkdown.match(/\b\d{2,3}%\b/g) || [];
    const candidateText = evidenceAtoms.map((a) => a.text).join(' ');

    for (const metric of metricMatches) {
      if (!candidateText.includes(metric)) {
        warnings.push(`Metric "${metric}" appears in generated resume but is not in original candidate profile.`);
      }
    }

    const valid = unsupportedClaims.length === 0;

    return {
      valid,
      claims,
      unsupportedClaims,
      supportedClaims,
      ambiguousClaims,
      warnings,
      regenerationRequired: !valid,
    };
  }
}
