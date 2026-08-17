import { CandidateProfile } from '@/features/candidate';
import { CandidateProfileSerializer } from '@/features/candidate/profile/CandidateProfileSerializer';
import {
  REQUIREMENT_EXTRACTION_PROMPT,
  CANDIDATE_EVIDENCE_EVALUATION_PROMPT,
  buildEvaluationPayload,
} from './llm/FullMatchPrompt';
import { MatchResultBuilder } from './MatchResultBuilder';
import { JobMatchResult, JobRequirement, EvidenceLevel } from './types/match.types';

export class JobMatchService {
  public static async executeMatch(
    jobText: string,
    profile: CandidateProfile,
    // LLM #1 streamer — carries matchUrl in the port payload so the service worker
    // persists the requirement JSON and updates match_status storage.
    reqStreamer: (messages: { role: string; content: string }[]) => Promise<string>,
    // LLM #2 streamer — NO matchUrl. Pure semantic evaluation, no side effects in
    // the service worker. Falls back to reqStreamer if not provided.
    evalStreamer?: (messages: { role: string; content: string }[]) => Promise<string>,
    _sourceUrl?: string
  ): Promise<JobMatchResult> {
    // =========================================================================
    // LLM #1 — Requirement Extraction
    // Extracts structured JobRequirement[] from raw JD text.
    // =========================================================================
    const jdUserPrompt = `
=== RAW JOB DESCRIPTION ===
${jobText.trim()}

Extract all technical requirements and categorize into the 8 dimensions. Return valid JSON only.
`;

    const reqResponseText = await reqStreamer([
      { role: 'system', content: REQUIREMENT_EXTRACTION_PROMPT },
      { role: 'user', content: jdUserPrompt },
    ]);

    // Parse extracted requirements
    const cleanedReq = reqResponseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    let parsed: any;
    try {
      parsed = JSON.parse(cleanedReq);
    } catch (err) {
      throw new Error(
        `Failed to parse extracted requirements: ${err instanceof Error ? err.message : 'Invalid JSON response'}`
      );
    }

    const rawReqs: JobRequirement[] = Array.isArray(parsed?.requirements)
      ? parsed.requirements
      : [];

    const candidateId = profile.candidateId || (profile as any).id || 'candidate_default';

    // =========================================================================
    // LLM #2 — Semantic Evidence Evaluation
    // The LLM evaluates each requirement against the candidate's actual profile,
    // applying skill inference rules (Java → multithreading, Node.js → async, etc.)
    // Falls back to DeterministicEvidenceMatcher if this call fails.
    // =========================================================================
    try {
      const candidateProfileText = CandidateProfileSerializer.serialize(profile);
      const evalPayload = buildEvaluationPayload(rawReqs, candidateProfileText);

      const evalResponseText = await (evalStreamer ?? reqStreamer)([
        { role: 'system', content: CANDIDATE_EVIDENCE_EVALUATION_PROMPT },
        { role: 'user', content: evalPayload },
      ]);

      const cleanedEval = evalResponseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      let evalParsed: any;
      try {
        evalParsed = JSON.parse(cleanedEval);
      } catch {
        // Extract JSON object if wrapped in extra text
        const jsonMatch = cleanedEval.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          evalParsed = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('LLM #2 returned non-JSON output');
        }
      }

      if (Array.isArray(evalParsed?.matches) && evalParsed.matches.length > 0) {
        // Normalise evidence_level field name to the internal EvidenceLevel type
        const normalisedMatches = evalParsed.matches.map((m: any) => ({
          ...m,
          level: (m.evidence_level || m.level || 'unproven') as EvidenceLevel,
        }));

        return MatchResultBuilder.buildFromLLMMatches(parsed, normalisedMatches, candidateId);
      }

      // Fall through to deterministic fallback if matches array is empty
      console.warn('[JobMatchService] LLM #2 returned empty matches — falling back to deterministic matcher.');
    } catch (llm2Error) {
      console.warn(
        '[JobMatchService] LLM #2 evaluation failed — falling back to DeterministicEvidenceMatcher:',
        llm2Error
      );
    }

    // =========================================================================
    // Fallback — Deterministic Evidence Matching (original regex-based pipeline)
    // Used when LLM #2 is unavailable or returns invalid output.
    // =========================================================================
    return MatchResultBuilder.buildFromParsedRequirements(parsed, profile, candidateId);
  }
}

