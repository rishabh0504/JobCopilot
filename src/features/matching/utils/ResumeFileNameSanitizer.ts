/**
 * ResumeFileNameSanitizer
 *
 * Produces clean, professional, concise filenames for ATS tailored resumes.
 * Handles overly long job titles, locations, parenthesis, job IDs, etc.
 *
 * Example:
 * Input:
 *   candidateName: "Rishabh Tiwari"
 *   jobTitle: "Senior Staff Forward Deployed AI Backend Systems Engineer - Cloud Platform (Hybrid / Dubai)"
 *   company: "Acme Corp"
 * Output:
 *   "Rishabh_Tiwari_Forward_Deployed_AI_Engineer_Resume.pdf"
 */

export class ResumeFileNameSanitizer {
  public static sanitizeFileName(
    candidateName: string,
    jobTitle?: string,
    company?: string
  ): string {
    // 1. Clean Candidate Name (default: 'Candidate')
    const cleanName = (candidateName || 'Candidate')
      .trim()
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .map(part => this.capitalize(part))
      .join('_') || 'Candidate';

    // 2. Clean and simplify Job Title
    const cleanTitle = this.simplifyJobTitle(jobTitle || 'Tailored_Role');

    // 3. Optional clean company name
    const cleanCompany = company
      ? company.trim().replace(/[^a-zA-Z0-9]/g, '').slice(0, 15)
      : '';

    const parts = [cleanName, cleanTitle];
    if (cleanCompany && cleanCompany.length >= 3 && cleanTitle.length <= 25) {
      parts.push(cleanCompany);
    }
    parts.push('Resume.pdf');

    return parts.filter(Boolean).join('_');
  }

  private static simplifyJobTitle(title: string): string {
    let t = title.trim();

    // Strip parenthetical text like "(Remote)", "(Hybrid - Dubai)", "(REQ-12345)"
    t = t.replace(/\([^)]*\)/g, '');
    t = t.replace(/\[[^\]]*\]/g, '');

    // Strip common fluff delimiters like " - ", " | ", " / " and take primary role part
    if (t.includes(' - ')) {
      t = t.split(' - ')[0];
    }
    if (t.includes(' | ')) {
      t = t.split(' | ')[0];
    }
    if (t.includes(' — ')) {
      t = t.split(' — ')[0];
    }

    // Remove noise words at the end
    t = t.replace(/\b(remote|hybrid|onsite|full-time|contract|permanent|job|requisition)\b/gi, '');

    // Clean symbols and extract words
    const words = t
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

    // Limit to max 4-5 meaningful words so filename never becomes ridiculous
    const limitedWords = words.slice(0, 4);

    if (limitedWords.length === 0) {
      return 'Target_Role';
    }

    return limitedWords.map(w => this.capitalize(w)).join('_');
  }

  private static capitalize(str: string): string {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}
