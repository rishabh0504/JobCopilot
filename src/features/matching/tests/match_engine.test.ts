import { describe, it, expect } from 'vitest';
import { CandidateEvidenceStore } from '../services/CandidateEvidenceStore';
import { DeterministicEvidenceMatcher } from '../services/DeterministicEvidenceMatcher';
import { DeterministicScorer } from '../services/DeterministicScorer';
import { ResumeEvidenceValidator } from '../services/ResumeEvidenceValidator';
import { SkillNormalizer } from '../domain/SkillNormalizer';
import { JobRequirement } from '../types/match.types';
import { CandidateProfile } from '@/features/candidate';

const WESTAY_CANDIDATE_FIXTURE: CandidateProfile = {
  id: 'cand-westay-1',
  candidateId: 'cand-westay-1',
  version: 1,
  identity: {
    name: 'Rishabh Tiwari',
    email: 'rishabh@example.com',
    phone: '+971-50-000-0000',
    location: 'Dubai, UAE',
    links: [],
  },
  summary:
    'Senior Backend Engineer with 11+ years building scalable APIs, microservices, and distributed backend systems, including 8+ years in Node.js/TypeScript (NestJS, Express) and hands-on Python (FastAPI). Recent focus on RAG pipelines, LLM inference services, and vector search. Strong background in PostgreSQL, MongoDB, MySQL, Redis, Kafka, Docker, and Kubernetes.',
  experience: [
    {
      id: 'exp-1',
      company: 'EZY.ai',
      title: 'Senior Backend & AI Systems Engineer',
      startDate: '2023-01',
      endDate: 'Present',
      responsibilities: [
        'Built scalable TypeScript and Node.js backend services and data pipelines for real-time ingestion.',
        'Engineered high-throughput REST APIs and integrated Kafka event streams for asynchronous processing.',
      ],
      technologies: ['Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Kafka', 'Docker'],
      domains: ['AI Systems', 'Backend Infrastructure'],
      achievements: ['Reduced latency by 40%'],
      evidenceIds: [],
    },
    {
      id: 'exp-2',
      company: 'Ernst & Young (EY)',
      title: 'Senior Software Consultant',
      startDate: '2020-03',
      endDate: '2022-12',
      responsibilities: [
        'Led architecture design sessions and decomposed legacy monolith into high-performance Node.js microservices.',
        'Optimized MongoDB and MySQL database queries, improving throughput by 50%.',
        'Implemented secure UAE Pass national identity authentication for enterprise portals.',
      ],
      technologies: ['Node.js', 'Express', 'MongoDB', 'MySQL', 'UAE Pass', 'Microservices', 'Kubernetes'],
      domains: ['Enterprise Architecture', 'Fintech'],
      achievements: ['50% throughput gain'],
      evidenceIds: [],
    },
  ],
  skills: [
    { id: 'sk-1', name: 'Node.js', category: 'backend', yearsOfExperience: 8, proficiency: 'advanced', evidenceIds: [] },
    { id: 'sk-2', name: 'TypeScript', category: 'language', yearsOfExperience: 6, proficiency: 'advanced', evidenceIds: [] },
    { id: 'sk-3', name: 'PostgreSQL', category: 'database', yearsOfExperience: 7, proficiency: 'advanced', evidenceIds: [] },
    { id: 'sk-4', name: 'MongoDB', category: 'database', yearsOfExperience: 6, proficiency: 'advanced', evidenceIds: [] },
    { id: 'sk-5', name: 'Redis', category: 'database', yearsOfExperience: 5, proficiency: 'advanced', evidenceIds: [] },
    { id: 'sk-6', name: 'Kafka', category: 'messaging', yearsOfExperience: 4, proficiency: 'advanced', evidenceIds: [] },
    { id: 'sk-7', name: 'Docker', category: 'devops', yearsOfExperience: 6, proficiency: 'advanced', evidenceIds: [] },
    { id: 'sk-8', name: 'Kubernetes', category: 'devops', yearsOfExperience: 4, proficiency: 'advanced', evidenceIds: [] },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'Bachelor of Technology (B.Tech)',
      field: 'Computer Science and Engineering',
      institution: 'Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV)',
      endDate: '2015',
      evidenceIds: [],
    },
  ],
  certifications: [],
  projects: [],
  domains: [],
  achievements: [],
  languages: [],
  sourceDocumentIds: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const WESTAY_REQUIREMENTS_FIXTURE: JobRequirement[] = [
  { id: 'REQ-1', canonicalSkill: 'node.js', label: 'Node.js', dimension: 'core_backend', importance: 'required', weight: 1.0 },
  { id: 'REQ-2', canonicalSkill: 'microservices', label: 'Microservices Architecture', dimension: 'core_backend', importance: 'required', weight: 1.0 },
  { id: 'REQ-3', canonicalSkill: 'rest_apis', label: 'REST APIs', dimension: 'core_backend', importance: 'required', weight: 1.0 },
  { id: 'REQ-4', canonicalSkill: 'mongodb', label: 'MongoDB', dimension: 'data', importance: 'required', weight: 1.0 },
  { id: 'REQ-5', canonicalSkill: 'kafka', label: 'Apache Kafka', dimension: 'messaging', importance: 'required', weight: 0.9 },
  { id: 'REQ-6', canonicalSkill: 'uae_pass', label: 'UAE Pass Integration', dimension: 'security', importance: 'required', weight: 0.8 },
  { id: 'REQ-7', canonicalSkill: 'jwt', label: 'JWT Authentication', dimension: 'security', importance: 'required', weight: 0.8 },
  { id: 'REQ-8', canonicalSkill: 'oauth2', label: 'OAuth 2.0', dimension: 'security', importance: 'required', weight: 0.8 },
  { id: 'REQ-9', canonicalSkill: 'jest', label: 'Jest Testing Framework', dimension: 'testing', importance: 'required', weight: 0.8 },
  { id: 'REQ-10', canonicalSkill: 'openapi_swagger', label: 'OpenAPI / Swagger', dimension: 'documentation', importance: 'required', weight: 0.7 },
  { id: 'REQ-11', canonicalSkill: 'rabbitmq', label: 'RabbitMQ', dimension: 'messaging', importance: 'preferred', weight: 0.5 },
];

describe('Evidence-Grounded ATS Matcher & Validation Invariants', () => {
  it('correctly maps raw skill names to canonical taxonomy definitions', () => {
    expect(SkillNormalizer.normalize('NodeJS').canonicalId).toBe('node.js');
    expect(SkillNormalizer.normalize('PostgreSQL database').canonicalId).toBe('postgresql');
    expect(SkillNormalizer.normalize('K8s cluster').canonicalId).toBe('kubernetes');
    expect(SkillNormalizer.normalize('Swagger UI').canonicalId).toBe('openapi_swagger');
  });

  it('correctly indexes candidate facts into immutable EvidenceAtoms', () => {
    const snapshot = CandidateEvidenceStore.createSnapshot(WESTAY_CANDIDATE_FIXTURE);
    expect(snapshot.evidenceAtoms.length).toBeGreaterThan(0);

    const expAtoms = snapshot.evidenceAtoms.filter((a) => a.sourceType === 'experience');
    expect(expAtoms.some((a) => a.company === 'EZY.ai')).toBe(true);
    expect(expAtoms.some((a) => a.company === 'Ernst & Young (EY)')).toBe(true);
  });

  it('verifies deterministic classification without LLM hallucination', () => {
    const snapshot = CandidateEvidenceStore.createSnapshot(WESTAY_CANDIDATE_FIXTURE);
    const matches = DeterministicEvidenceMatcher.matchRequirements(
      WESTAY_REQUIREMENTS_FIXTURE,
      snapshot.evidenceAtoms
    );

    const matchMap = new Map(matches.map((m) => [m.canonicalSkill, m]));

    // Proven in experience bullets -> STRONG (1.0)
    expect(matchMap.get('node.js')?.level).toBe('strong');
    expect(matchMap.get('node.js')?.evidenceAtoms.length).toBeGreaterThan(0);
    expect(matchMap.get('microservices')?.level).toBe('strong');
    expect(matchMap.get('mongodb')?.level).toBe('strong');
    expect(matchMap.get('kafka')?.level).toBe('strong');
    expect(matchMap.get('uae_pass')?.level).toBe('strong');

    // Unmentioned skills -> UNPROVEN (0.0)
    expect(matchMap.get('jwt')?.level).toBe('unproven');
    expect(matchMap.get('oauth2')?.level).toBe('unproven');
    expect(matchMap.get('jest')?.level).toBe('unproven');
    expect(matchMap.get('openapi_swagger')?.level).toBe('unproven');
    expect(matchMap.get('rabbitmq')?.level).toBe('unproven');
  });

  it('computes 100% deterministic dimension and composite scores', () => {
    const snapshot = CandidateEvidenceStore.createSnapshot(WESTAY_CANDIDATE_FIXTURE);
    const matches = DeterministicEvidenceMatcher.matchRequirements(
      WESTAY_REQUIREMENTS_FIXTURE,
      snapshot.evidenceAtoms
    );

    const { dimensions } = DeterministicScorer.calculateScores(matches);

    const coreBackend = dimensions.find((d) => d.dimension === 'core_backend');
    expect(coreBackend?.score).toBe(100);

    const testing = dimensions.find((d) => d.dimension === 'testing');
    expect(testing?.score).toBe(0);
  });

  it('rejects hallucinated technology claims during resume validation', () => {
    const snapshot = CandidateEvidenceStore.createSnapshot(WESTAY_CANDIDATE_FIXTURE);

    const hallucinatedResume = `
# Rishabh Tiwari
Senior Backend Engineer
- Built backend APIs with Node.js and verified code using Jest testing.
- Documented REST endpoints with Swagger and OpenAPI specifications.
`;

    const validation = ResumeEvidenceValidator.validateMarkdownResume(
      hallucinatedResume,
      snapshot.evidenceAtoms
    );

    expect(validation.valid).toBe(false);
    expect(validation.unsupportedClaims.some((c) => c.text === 'Jest')).toBe(true);
    expect(validation.unsupportedClaims.some((c) => c.text === 'OpenAPI / Swagger')).toBe(true);
  });
});
