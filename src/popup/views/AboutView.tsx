import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sparkles,
  Mail,
  Code2,
  Bot,
  MapPin,
  Linkedin,
  Github,
  Database,
  Terminal,
  Building2,
} from 'lucide-react';
import logoUrl from '@/assets/icons/logo.png';

export const AboutView: React.FC = () => {
  const techStackGroups = [
    {
      title: 'Agentic AI & Inference Systems',
      icon: Bot,
      skills: [
        'Local LLMs (Ollama)',
        'RAG Pipelines',
        'LangGraph & LangChain',
        'Model Context Protocol (MCP)',
        'Vector DBs (Qdrant, FAISS, Pinecone)',
        'Tool Calling & Agent Orchestration',
      ],
    },
    {
      title: 'Full-Stack & Backend Engineering',
      icon: Code2,
      skills: [
        'Node.js & TypeScript (8+ yrs)',
        'NestJS & Express.js',
        'Python (FastAPI)',
        'React 18 & Next.js',
        'Spring Boot (Java)',
        'Tailwind CSS & Shadcn UI',
      ],
    },
    {
      title: 'Distributed Systems & Cloud Infrastructure',
      icon: Database,
      skills: [
        'PostgreSQL, MongoDB, MySQL, Redis',
        'Apache Kafka & Amazon SQS',
        'Docker & Kubernetes (K8s)',
        'GCP & Microsoft Azure',
        'CI/CD (GitHub Actions, Jenkins)',
        'UAE Pass Auth Integration',
      ],
    },
  ];

  const highlights = [
    { label: 'Total Experience', val: '10+ Years' },
    { label: 'Core Stack', val: 'Full-Stack & AI' },
    { label: 'Location', val: 'Dubai, UAE' },
    { label: 'Open To', val: 'Full-Time / Relocation' },
  ];

  const keyCompanies = ['EZY.ai', 'EY MENA', 'Emirates Airlines', 'Emirates NBD', 'HP'];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white">
      {/* Subheader */}
      <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-slate-700" />
          <span className="text-xs font-semibold text-slate-900">Developer Profile</span>
        </div>
        <Badge
          variant="outline"
          className="h-4.5 px-1.5 text-[9px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-200"
        >
          Open to Opportunities
        </Badge>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Author Hero Card */}
        <div className="p-3.5 rounded-xl border border-slate-200/80 bg-gradient-to-b from-slate-50 to-white shadow-2xs space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                RT
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-xs font-bold text-slate-900 leading-tight">
                    Rishabh Tiwari
                  </h2>
                </div>
                <p className="text-[10px] text-slate-600 font-semibold mt-0.5 leading-tight">
                  Senior Full-Stack & AI Systems Engineer
                </p>
                <div className="flex items-center gap-1 text-[9.5px] text-slate-400 mt-0.5">
                  <MapPin className="h-2.5 w-2.5 text-slate-400" />
                  <span>Dubai, UAE (Open to relocation)</span>
                </div>
              </div>
            </div>
          </div>

          <p className="text-[10.5px] text-slate-600 leading-relaxed">
            <strong>10+ years</strong> architecting and shipping <strong>production-grade distributed systems</strong>, scalable backend microservices, and AI-powered enterprise applications. Specializing in high-throughput streaming architectures, Agentic workflows (MCP/LangGraph), and local-first AI tools like <strong>JobCopilot</strong>.
          </p>

          {/* Metrics Row */}
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {highlights.map((h) => (
              <div
                key={h.label}
                className="p-1.5 rounded-md bg-white border border-slate-200/70 flex flex-col"
              >
                <span className="text-[8.5px] text-slate-400 uppercase font-semibold leading-none">
                  {h.label}
                </span>
                <span className="text-[10.5px] font-bold text-slate-800 leading-tight mt-0.5">
                  {h.val}
                </span>
              </div>
            ))}
          </div>

          {/* Connect / Hire Buttons */}
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                onClick={() => window.open('mailto:rishabh.tiwari0504@gmail.com', '_blank')}
                className="flex-1 h-7 text-[10px] font-semibold bg-black hover:bg-slate-800 text-white cursor-pointer shadow-xs"
              >
                <Mail className="h-3 w-3 mr-1" />
                Email / Hire Me
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open('https://linkedin.com/in/rishabh0504', '_blank')}
                className="h-7 px-2 text-[10px] border-slate-200 text-slate-700 hover:text-black cursor-pointer"
              >
                <Linkedin className="h-3 w-3 mr-1 text-[#0A66C2]" />
                LinkedIn
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open('https://github.com/rishabh0504', '_blank')}
                className="h-7 px-2 text-[10px] border-slate-200 text-slate-700 hover:text-black cursor-pointer"
              >
                <Github className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>

        {/* Enterprise Experience Proof */}
        <div className="p-2.5 rounded-lg border border-slate-200/70 bg-white space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-900">
            <Building2 className="h-3 w-3 text-black" />
            <span>Proven Enterprise Track Record</span>
          </div>
          <p className="text-[10px] text-slate-500 leading-tight">
            Delivered high-scale architectures for global leaders:
          </p>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {keyCompanies.map((c) => (
              <Badge
                key={c}
                variant="secondary"
                className="text-[9px] px-1.5 py-0 h-4 bg-slate-100 text-slate-800 font-medium"
              >
                {c}
              </Badge>
            ))}
          </div>
        </div>

        {/* Technical Stack Inventory */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <Terminal className="h-3.5 w-3.5 text-black" />
            <span>Production-Grade Skills</span>
          </div>

          <div className="space-y-2">
            {techStackGroups.map((group) => {
              const Icon = group.icon;
              return (
                <div
                  key={group.title}
                  className="p-2.5 rounded-lg border border-slate-200/70 bg-white space-y-1.5 shadow-2xs"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
                    <Icon className="h-3 w-3 text-slate-500" />
                    <span>{group.title}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {group.skills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="outline"
                        className="text-[9px] px-1.5 py-0 h-4 bg-slate-50 text-slate-700 border-slate-200"
                      >
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Proof of Work Highlight */}
        <div className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-1.5 mb-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <img
              src={logoUrl}
              alt="JobCopilot Logo"
              className="h-4 w-4 rounded-sm object-cover shadow-2xs"
            />
            <span>Architectural Showcase: JobCopilot</span>
          </div>
          <p className="text-[10.5px] text-slate-500 leading-relaxed">
            Engineered with <strong>100% private local LLM streaming</strong>, Chrome MV3 service worker lifecycle decoupling, zero-latency DOM sanitization, memory-only session persistence, and type-safe Zod schema validation.
          </p>
        </div>
      </div>
    </div>
  );
};
