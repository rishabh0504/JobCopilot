import { CandidateProfile } from './profile.types';

export class CandidateProfileSerializer {
  public static serialize(profile: CandidateProfile): string {
    const parts: string[] = [];

    // Header & Identity
    const name = profile.identity?.name || 'Candidate';
    const email = profile.identity?.email || '';
    const phone = profile.identity?.phone || '';
    const location = profile.identity?.location || '';
    const links = (profile.identity?.links || []).map(l => `${l.type}: ${l.url}`).join(' | ');

    parts.push(`CANDIDATE: ${name}`);
    if (email) parts.push(`EMAIL: ${email}`);
    if (phone) parts.push(`PHONE: ${phone}`);
    if (location) parts.push(`LOCATION: ${location}`);
    if (links) parts.push(`LINKS: ${links}`);

    // Extract authentic years from summary if explicitly stated (e.g. "10 years" or "8+ years")
    const summaryMatch = profile.summary?.match(/(\d+)\+?\s*years/i);
    const statedYears = summaryMatch ? parseInt(summaryMatch[1], 10) : null;
    const computedYears = this.calculateTotalYears(profile);
    const totalExp = statedYears || computedYears;

    if (totalExp) {
      parts.push(`TOTAL YEARS OF EXPERIENCE: ${totalExp}+ years`);
    }

    if (profile.summary) {
      parts.push(`\nCANDIDATE_ORIGINAL_SUMMARY (FOUNDATIONAL SOURCE OF TRUTH - RETAIN ALL TECH STACK & SYSTEM DOMAINS):\n${profile.summary.trim()}`);
    }

    // Skills
    if (profile.skills && profile.skills.length > 0) {
      const skillsList = profile.skills.map(s => {
        let text = s.name;
        if (s.yearsOfExperience) text += ` (${s.yearsOfExperience}y)`;
        if (s.proficiency) text += ` [${s.proficiency}]`;
        return text;
      }).join(', ');
      parts.push(`\nSKILLS:\n${skillsList}`);

      // Grouped by Category
      const categories = new Map<string, string[]>();
      profile.skills.forEach(s => {
        const cat = (s.category || 'other').toUpperCase();
        if (!categories.has(cat)) categories.set(cat, []);
        categories.get(cat)!.push(s.name);
      });

      const categoryLines: string[] = [];
      categories.forEach((skills, cat) => {
        categoryLines.push(`${cat}: ${skills.join(', ')}`);
      });
      if (categoryLines.length > 0) {
        parts.push(`\nSKILL CATEGORIES:\n${categoryLines.join('\n')}`);
      }
    }

    // Experience
    if (profile.experience && profile.experience.length > 0) {
      parts.push(`\nEXPERIENCE:`);
      profile.experience.forEach(exp => {
        const titleLine = `${exp.title} — ${exp.company}${exp.startDate || exp.endDate ? ` (${exp.startDate || ''} - ${exp.endDate || 'Present'})` : ''}`;
        parts.push(titleLine);

        if (exp.responsibilities && exp.responsibilities.length > 0) {
          exp.responsibilities.forEach(r => parts.push(`- ${r}`));
        }

        if (exp.technologies && exp.technologies.length > 0) {
          parts.push(`  Technologies: ${exp.technologies.join(', ')}`);
        }
      });
    }

    // Projects
    if (profile.projects && profile.projects.length > 0) {
      parts.push(`\nPROJECTS:`);
      profile.projects.forEach(p => {
        parts.push(`${p.name}${p.description ? `: ${p.description}` : ''}`);
        if (p.responsibilities && p.responsibilities.length > 0) {
          p.responsibilities.forEach(r => parts.push(`- ${r}`));
        }
        if (p.technologies && p.technologies.length > 0) {
          parts.push(`  Technologies: ${p.technologies.join(', ')}`);
        }
      });
    }

    // Education
    const validEdu = (profile.education || []).filter(e => e && (e.institution || e.degree));
    if (validEdu.length > 0) {
      parts.push(`\nEDUCATION:`);
      validEdu.forEach(edu => {
        const degree = edu.degree || '';
        const field = edu.field && edu.field.toLowerCase() !== 'field' ? ` in ${edu.field}` : '';
        const institution = edu.institution || '';
        const dateStr = edu.endDate ? ` (${edu.endDate})` : '';
        const titlePart = degree ? `${degree}${field}` : field ? field.replace(/^\s*in\s*/i, '') : '';
        const eduLine = [titlePart, institution].filter(Boolean).join(' — ') + dateStr;
        if (eduLine.trim()) {
          parts.push(eduLine);
        }
      });
    }

    // Certifications
    if (profile.certifications && profile.certifications.length > 0) {
      parts.push(`\nCERTIFICATIONS:\n` + profile.certifications.map(c => `- ${c.name}${c.issuer ? ` (${c.issuer})` : ''}`).join('\n'));
    }

    // Achievements
    if (profile.achievements && profile.achievements.length > 0) {
      parts.push(`\nACHIEVEMENTS:\n` + profile.achievements.map(a => `- ${a.description}`).join('\n'));
    }

    return parts.join('\n');
  }

  private static calculateTotalYears(profile: CandidateProfile): number | null {
    if (!profile.experience || profile.experience.length === 0) return null;
    let maxSkillYears = 0;
    profile.skills?.forEach(s => {
      if (s.yearsOfExperience && s.yearsOfExperience > maxSkillYears) {
        maxSkillYears = s.yearsOfExperience;
      }
    });
    return maxSkillYears > 0 ? maxSkillYears : profile.experience.length * 2;
  }
}
