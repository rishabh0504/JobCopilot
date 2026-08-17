import { CandidateProfile } from '@/features/candidate';

export class DomainMatcher {
  public static evaluate(
    jobDomains: string[],
    profile: CandidateProfile
  ): { matchedDomains: string[]; missingDomains: string[] } {
    if (!jobDomains || jobDomains.length === 0) {
      return { matchedDomains: [], missingDomains: [] };
    }

    const candidateDomains = new Set<string>();
    profile.domains?.forEach(d => candidateDomains.add(d.name.toLowerCase().trim()));
    profile.experience?.forEach(exp => exp.domains?.forEach(d => candidateDomains.add(d.toLowerCase().trim())));

    const matchedDomains: string[] = [];
    const missingDomains: string[] = [];

    for (const domain of jobDomains) {
      const norm = domain.toLowerCase().trim();
      let found = false;
      for (const cd of candidateDomains) {
        if (cd.includes(norm) || norm.includes(cd)) {
          found = true;
          break;
        }
      }
      if (found) {
        matchedDomains.push(domain);
      } else {
        missingDomains.push(domain);
      }
    }

    return { matchedDomains, missingDomains };
  }
}
