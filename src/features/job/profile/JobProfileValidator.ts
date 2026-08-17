import { JobProfile, JobRequirement } from './job.types';

export class JobProfileValidator {
  public static validateAndNormalize(raw: any, sourceUrl?: string): JobProfile {
    const title = typeof raw?.jobTitle === 'string' && raw.jobTitle.trim() ? raw.jobTitle.trim() : 'Unknown Position';
    const company = typeof raw?.company === 'string' && raw.company.trim() ? raw.company.trim() : undefined;

    const rawRequired = Array.isArray(raw?.requiredSkills) ? raw.requiredSkills : [];
    const rawPreferred = Array.isArray(raw?.preferredSkills) ? raw.preferredSkills : [];

    const requiredSkills = rawRequired.map((s: any, i: number) => this.normalizeRequirement(s, i, true));
    const preferredSkills = rawPreferred.map((s: any, i: number) => this.normalizeRequirement(s, i, false));

    const responsibilities = Array.isArray(raw?.responsibilities)
      ? raw.responsibilities.filter((r: any) => typeof r === 'string')
      : [];

    const expReq = {
      yearsRequired: typeof raw?.experienceMatch?.requiredYears === 'number' ? raw.experienceMatch.requiredYears : undefined,
      seniorityLevel: typeof raw?.seniority === 'string' ? raw.seniority : undefined,
    };

    const domains = Array.isArray(raw?.domains) ? raw.domains.filter((d: any) => typeof d === 'string') : [];

    return {
      id: `job-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title,
      company,
      location: typeof raw?.location === 'string' ? raw.location : undefined,
      requiredSkills,
      preferredSkills,
      responsibilities,
      experienceRequirements: expReq,
      domains,
      education: raw?.education ? { degree: raw.education.degree, field: raw.education.field } : undefined,
      sourceUrl,
      createdAt: new Date().toISOString(),
    };
  }

  private static normalizeRequirement(item: any, index: number, isRequired: boolean): JobRequirement {
    const rawName = typeof item === 'string' ? item : (item?.name || item?.skill || `Requirement #${index + 1}`);
    const importance = item?.criticality === 'critical' || item?.mandatory === true ? 'core' : (item?.criticality === 'important' ? 'important' : 'secondary');

    return {
      id: `req-${index}-${Date.now()}`,
      rawName,
      canonicalName: rawName.toLowerCase().trim().replace(/[^a-z0-9]/g, ''),
      importance,
      required: isRequired,
      yearsRequired: typeof item?.yearsRequired === 'number' ? item.yearsRequired : undefined,
    };
  }
}
