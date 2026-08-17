export interface CandidateProfile {
    id: string;
    candidateId: string;
    version: number;

    identity: CandidateIdentity;

    summary?: string;

    experience: CandidateExperience[];

    skills: CandidateSkill[];

    education: CandidateEducation[];

    certifications: CandidateCertification[];

    projects: CandidateProject[];

    domains: CandidateDomain[];

    achievements: CandidateAchievement[];

    languages: CandidateLanguage[];

    sourceDocumentIds: string[];

    createdAt: string;
    updatedAt: string;
}

export interface CandidateIdentity {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;

    links: CandidateLink[];
}

export interface CandidateLink {
    type:
    | "linkedin"
    | "github"
    | "portfolio"
    | "other";

    url: string;
}

export interface CandidateExperience {
    id: string;

    company: string;
    title: string;

    startDate?: string;
    endDate?: string;

    location?: string;

    responsibilities: string[];

    technologies: string[];

    domains: string[];

    achievements: string[];

    evidenceIds: string[];
}

export type CandidateSkillCategory =
    | "language"
    | "framework"
    | "database"
    | "cloud"
    | "devops"
    | "architecture"
    | "security"
    | "testing"
    | "messaging"
    | "tool"
    | "domain"
    | "frontend"
    | "backend"
    | "ai"
    | "other";

export interface CandidateSkill {
    id: string;

    name: string;

    category: CandidateSkillCategory;

    yearsOfExperience?: number;

    proficiency?:
    | "beginner"
    | "intermediate"
    | "advanced";

    evidenceIds: string[];
}

export interface CandidateEducation {
    id: string;

    institution: string;

    degree?: string;

    field?: string;

    startDate?: string;

    endDate?: string;

    evidenceIds: string[];
}

export interface CandidateCertification {
    id: string;

    name: string;

    issuer?: string;

    date?: string;

    credentialId?: string;

    evidenceIds: string[];
}

export interface CandidateProject {
    id: string;

    name: string;

    description?: string;

    technologies: string[];

    responsibilities: string[];

    achievements: string[];

    evidenceIds: string[];
}

export interface CandidateDomain {
    id: string;

    name: string;

    evidenceIds: string[];
}

export interface CandidateAchievement {
    id: string;

    description: string;

    evidenceIds: string[];
}

export interface CandidateLanguage {
    id: string;

    name: string;

    proficiency?: string;

    evidenceIds: string[];
}