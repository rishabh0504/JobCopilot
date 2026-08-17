/**
 * Canonical Skill Taxonomy
 *
 * Provides normalized canonical IDs, display names, and standard aliases
 * to prevent the LLM from becoming an accidental, non-deterministic skill database.
 */

import { MatchDimension } from '../types/match.types';

export interface CanonicalSkillDefinition {
  id: string;
  name: string;
  dimension: MatchDimension;
  aliases: string[];
}

export const SKILL_TAXONOMY: CanonicalSkillDefinition[] = [
  // 1. Core Backend
  {
    id: 'node.js',
    name: 'Node.js',
    dimension: 'core_backend',
    aliases: ['node', 'nodejs', 'node.js', 'node js', 'server-side javascript'],
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    dimension: 'core_backend',
    aliases: ['ts', 'typescript', 'type-script'],
  },
  {
    id: 'python',
    name: 'Python',
    dimension: 'core_backend',
    aliases: ['python', 'py', 'python3', 'fastapi', 'flask', 'django'],
  },
  {
    id: 'express.js',
    name: 'Express.js',
    dimension: 'core_backend',
    aliases: ['express', 'express.js', 'expressjs'],
  },
  {
    id: 'nestjs',
    name: 'NestJS',
    dimension: 'core_backend',
    aliases: ['nest', 'nestjs', 'nest.js'],
  },
  {
    id: 'spring_boot',
    name: 'Spring Boot',
    dimension: 'core_backend',
    aliases: ['spring boot', 'springboot', 'spring framework', 'java spring'],
  },
  {
    id: 'rest_apis',
    name: 'REST APIs',
    dimension: 'core_backend',
    aliases: ['rest', 'restful', 'rest api', 'rest apis', 'restful apis', 'api design'],
  },
  {
    id: 'graphql',
    name: 'GraphQL',
    dimension: 'core_backend',
    aliases: ['graphql', 'graph-ql', 'apollo graphql'],
  },
  {
    id: 'microservices',
    name: 'Microservices Architecture',
    dimension: 'core_backend',
    aliases: ['microservices', 'micro-services', 'microservice architecture', 'distributed services'],
  },

  // 2. Data & Databases
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    dimension: 'data',
    aliases: ['postgres', 'postgresql', 'postgre', 'psql'],
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    dimension: 'data',
    aliases: ['mongo', 'mongodb', 'mongoose', 'nosql mongodb'],
  },
  {
    id: 'mysql',
    name: 'MySQL',
    dimension: 'data',
    aliases: ['mysql', 'my-sql', 'relational mysql'],
  },
  {
    id: 'redis',
    name: 'Redis',
    dimension: 'data',
    aliases: ['redis', 'redis cache', 'in-memory redis'],
  },
  {
    id: 'database_optimization',
    name: 'Query & Index Tuning',
    dimension: 'data',
    aliases: ['query optimization', 'index tuning', 'indexing', 'database performance', 'slow query analysis'],
  },

  // 3. Messaging & Streaming
  {
    id: 'kafka',
    name: 'Apache Kafka',
    dimension: 'messaging',
    aliases: ['kafka', 'apache kafka', 'event-driven kafka'],
  },
  {
    id: 'sqs',
    name: 'Amazon SQS / SNS',
    dimension: 'messaging',
    aliases: ['sqs', 'sns', 'amazon sqs', 'aws sqs'],
  },
  {
    id: 'rabbitmq',
    name: 'RabbitMQ',
    dimension: 'messaging',
    aliases: ['rabbitmq', 'rabbit mq', 'amqp rabbitmq'],
  },

  // 4. Cloud, DevOps & Containers
  {
    id: 'docker',
    name: 'Docker',
    dimension: 'cloud_devops',
    aliases: ['docker', 'containerization', 'docker containers', 'dockerfile'],
  },
  {
    id: 'kubernetes',
    name: 'Kubernetes',
    dimension: 'cloud_devops',
    aliases: ['kubernetes', 'k8s', 'k8', 'helm', 'kubectl'],
  },
  {
    id: 'aws',
    name: 'AWS',
    dimension: 'cloud_devops',
    aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda', 'ecs', 'eks'],
  },
  {
    id: 'azure',
    name: 'Microsoft Azure',
    dimension: 'cloud_devops',
    aliases: ['azure', 'microsoft azure', 'azure devops', 'azure cloud'],
  },
  {
    id: 'gcp',
    name: 'Google Cloud Platform',
    dimension: 'cloud_devops',
    aliases: ['gcp', 'google cloud', 'google cloud platform', 'gke', 'cloud run'],
  },
  {
    id: 'cicd',
    name: 'CI/CD Pipelines',
    dimension: 'cloud_devops',
    aliases: ['ci/cd', 'cicd', 'github actions', 'jenkins', 'gitlab ci', 'continuous integration'],
  },

  // 5. System Architecture & Technical Leadership
  {
    id: 'system_design',
    name: 'System Design & Architecture',
    dimension: 'architecture',
    aliases: ['system design', 'software architecture', 'technical architecture', 'high-level design'],
  },
  {
    id: 'legacy_decomposition',
    name: 'Legacy Monolith Decomposition',
    dimension: 'architecture',
    aliases: ['legacy migration', 'monolith decomposition', 'legacy refactoring', 'strangler fig'],
  },
  {
    id: 'technical_leadership',
    name: 'Technical Leadership & Code Reviews',
    dimension: 'architecture',
    aliases: ['technical leadership', 'tech lead', 'code reviews', 'mentorship', 'stakeholder communication'],
  },

  // 6. Security & Identity
  {
    id: 'uae_pass',
    name: 'UAE Pass Integration',
    dimension: 'security',
    aliases: ['uae pass', 'uaepass', 'national digital identity'],
  },
  {
    id: 'oauth2',
    name: 'OAuth 2.0 / OIDC',
    dimension: 'security',
    aliases: ['oauth', 'oauth2', 'oauth 2.0', 'openid connect', 'oidc'],
  },
  {
    id: 'jwt',
    name: 'JWT Authentication',
    dimension: 'security',
    aliases: ['jwt', 'json web token', 'token authentication', 'jwt auth'],
  },
  {
    id: 'api_security',
    name: 'API Security & Rate Limiting',
    dimension: 'security',
    aliases: ['rate limiting', 'throttling', 'sql injection', 'sqli', 'xss', 'csrf', 'data masking'],
  },

  // 7. Testing & Quality
  {
    id: 'unit_testing',
    name: 'Unit & Integration Testing',
    dimension: 'testing',
    aliases: ['unit testing', 'integration testing', 'contract testing', 'automated testing', 'tdd'],
  },
  {
    id: 'jest',
    name: 'Jest',
    dimension: 'testing',
    aliases: ['jest', 'ts-jest'],
  },
  {
    id: 'mocha',
    name: 'Mocha / Chai',
    dimension: 'testing',
    aliases: ['mocha', 'chai', 'sinon'],
  },
  {
    id: 'junit',
    name: 'JUnit',
    dimension: 'testing',
    aliases: ['junit', 'junit5', 'junit4'],
  },

  // 8. Documentation & Standards
  {
    id: 'openapi_swagger',
    name: 'OpenAPI / Swagger',
    dimension: 'documentation',
    aliases: ['openapi', 'open api', 'swagger', 'swagger ui', 'api documentation'],
  },
  {
    id: 'postman',
    name: 'Postman',
    dimension: 'documentation',
    aliases: ['postman', 'postman collections', 'api testing tools'],
  },
  {
    id: 'runbooks',
    name: 'Technical Runbooks & Documentation',
    dimension: 'documentation',
    aliases: ['runbooks', 'runbook', 'architectural diagrams', 'architecture documentation'],
  },
];
