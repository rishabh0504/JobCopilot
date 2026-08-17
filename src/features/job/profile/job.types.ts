export interface JobRequirement {
  id: string;
  rawName: string;
  canonicalName: string;
  importance: "core" | "important" | "secondary";
  required: boolean;
  yearsRequired?: number;
}

export interface JobExperienceRequirement {
  yearsRequired?: number;
  seniorityLevel?: string;
}

export interface JobEducationRequirement {
  degree?: string;
  field?: string;
}

export interface JobProfile {
  id: string;
  title: string;
  company?: string;
  location?: string;
  requiredSkills: JobRequirement[];
  preferredSkills: JobRequirement[];
  responsibilities: string[];
  experienceRequirements: JobExperienceRequirement;
  domains: string[];
  education?: JobEducationRequirement;
  sourceUrl?: string;
  createdAt: string;
}
