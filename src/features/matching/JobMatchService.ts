import { CandidateProfile } from '@/features/candidate';
import { REQUIREMENT_EXTRACTION_PROMPT } from './llm/FullMatchPrompt';
import { MatchResultBuilder } from './MatchResultBuilder';
import { JobMatchResult } from './types/match.types';

export class JobMatchService {
  public static async executeMatch(
    jobText: string,
    profile: CandidateProfile,
    portStreamer: (messages: { role: string; content: string }[], signal?: AbortSignal) => Promise<string>,
    _sourceUrl?: string
  ): Promise<JobMatchResult> {
    // 1. Requirement LLM: Extract structured JobRequirement[] from raw JD
    const userPrompt = `
=== RAW JOB DESCRIPTION ===
${jobText.trim()}

Extract all technical requirements and categorize into the 8 dimensions. Return valid JSON only.
`;

    const responseText = await portStreamer([
      { role: 'system', content: REQUIREMENT_EXTRACTION_PROMPT },
      { role: 'user', content: userPrompt },
    ]);

    // 2. Parse JSON requirements
    const cleaned = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    let parsed: any;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      throw new Error(`Failed to parse extracted requirements: ${err instanceof Error ? err.message : 'Invalid JSON response'}`);
    }

    // 3. Deterministic Matching & Scoring Pipeline
    const candidateId = profile.candidateId || profile.id || 'candidate_default';
    return MatchResultBuilder.buildFromParsedRequirements(parsed, profile, candidateId);
  }
}
