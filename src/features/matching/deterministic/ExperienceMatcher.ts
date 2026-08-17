import { CandidateProfile } from '@/features/candidate';

export class ExperienceMatcher {
  public static evaluate(
    requiredYears: number | undefined,
    profile: CandidateProfile
  ): { candidateYears: number; requiredYears?: number; verdict: string; aligned: boolean } {
    let candidateYears = 0;

    // Calculate max skill years or estimate from experience items
    if (profile.skills) {
      for (const s of profile.skills) {
        if (s.yearsOfExperience && s.yearsOfExperience > candidateYears) {
          candidateYears = s.yearsOfExperience;
        }
      }
    }

    if (candidateYears === 0 && profile.experience) {
      candidateYears = profile.experience.length * 2; // rough default
    }

    if (!requiredYears) {
      return {
        candidateYears,
        verdict: `Candidate has ~${candidateYears} years total experience. No specific requirement specified.`,
        aligned: true,
      };
    }

    const aligned = candidateYears >= requiredYears;
    const verdict = aligned
      ? `Candidate meets experience requirement (~${candidateYears} yrs vs ${requiredYears} yrs required).`
      : `Experience gap identified: ~${candidateYears} yrs vs ${requiredYears} yrs required.`;

    return {
      candidateYears,
      requiredYears,
      verdict,
      aligned,
    };
  }
}
