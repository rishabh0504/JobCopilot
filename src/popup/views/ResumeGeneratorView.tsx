import React, { useState, useEffect } from 'react';
import { JobMatchResult, LLMResumeGeneratorService, ResumeFileNameSanitizer } from '@/features/matching';
import { CandidateProfile } from '@/features/candidate';
import {
  OLLAMA_STORAGE_KEY,
  DEFAULT_OLLAMA_CONFIG,
  OllamaConfig,
  normalizeJobUrl,
} from '@/features/ai-integration';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Download,
  ArrowLeft,
  Copy,
  Check,
  RefreshCw,
  Loader2,
} from 'lucide-react';

interface ResumeGeneratorViewProps {
  matchResult: JobMatchResult;
  candidate: CandidateProfile;
  jobText: string;
  jobUrl?: string;
  onBack: () => void;
}

export const ResumeGeneratorView: React.FC<ResumeGeneratorViewProps> = ({
  matchResult,
  candidate,
  jobText,
  jobUrl,
  onBack,
}) => {
  const [resumeMarkdown, setResumeMarkdown] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [tokenCount, setTokenCount] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [isPrinting, setIsPrinting] = useState<boolean>(false);

  const name = candidate.identity?.name || 'Candidate';

  const generateResume = async (forceRegenerate = false) => {
    // 1. Check if already generated in local storage
    if (!forceRegenerate && jobUrl && chrome.storage?.local) {
      const normalizedUrl = normalizeJobUrl(jobUrl);
      const resumeKey = `job_copilot_resume:${normalizedUrl}`;
      const res = await chrome.storage.local.get(resumeKey);
      if (res[resumeKey]?.markdown) {
        setResumeMarkdown(res[resumeKey].markdown);
        return;
      }
    }

    setIsGenerating(true);
    setTokenCount(0);
    setResumeMarkdown('');

    try {
      let model = DEFAULT_OLLAMA_CONFIG.model;
      if (chrome.storage?.local) {
        const res = await chrome.storage.local.get(OLLAMA_STORAGE_KEY);
        const config = res[OLLAMA_STORAGE_KEY] as OllamaConfig | undefined;
        if (config?.model) model = config.model;
      }

      const service = new LLMResumeGeneratorService(model);
      const generated = await service.generateTailoredResume(
        candidate,
        jobText,
        (streamed) => {
          setResumeMarkdown(streamed);
          setTokenCount(Math.round(streamed.length / 4));
        }
      );

      setResumeMarkdown(generated);

      // Save generated resume to permanent local storage
      if (jobUrl && chrome.storage?.local && generated) {
        const normalizedUrl = normalizeJobUrl(jobUrl);
        const resumeKey = `job_copilot_resume:${normalizedUrl}`;
        const fileName = ResumeFileNameSanitizer.sanitizeFileName(name, matchResult.jobTitle, matchResult.company);
        await chrome.storage.local.set({
          [resumeKey]: {
            markdown: generated.trim(),
            fileName,
            jobTitle: matchResult.jobTitle,
            company: matchResult.company,
            createdAt: new Date().toISOString(),
          },
        });
      }
    } catch (err) {
      console.error('[ResumeGeneratorView] Failed to generate resume:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    generateResume(false);
  }, [jobUrl]);

  const handleCopy = () => {
    if (!resumeMarkdown) return;
    navigator.clipboard.writeText(resumeMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPdf = async () => {
    setIsPrinting(true);
    try {
      if (!jobUrl || !chrome.storage?.local) return;
      const normalizedUrl = normalizeJobUrl(jobUrl);
      const resumeKey = `job_copilot_resume:${normalizedUrl}`;

      // Ensure latest markdown is saved in storage first
      const fileName = ResumeFileNameSanitizer.sanitizeFileName(name, matchResult.jobTitle, matchResult.company);
      await chrome.storage.local.set({
        [resumeKey]: {
          markdown: resumeMarkdown.trim(),
          fileName,
          jobTitle: matchResult.jobTitle,
          company: matchResult.company,
          createdAt: new Date().toISOString(),
        },
      });

      const printUrl = chrome.runtime.getURL(`src/print/index.html?key=${encodeURIComponent(resumeKey)}`);
      chrome.tabs.create({ url: printUrl });
    } catch (err) {
      console.error('PDF print error:', err);
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="space-y-3 pb-4 animate-in fade-in-50 duration-300">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="xs"
          onClick={onBack}
          className="gap-1 text-slate-600 hover:text-black cursor-pointer -ml-1 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Match
        </Button>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="outline"
            size="xs"
            onClick={() => generateResume(true)}
            disabled={isGenerating}
            className="h-7 w-7 p-0 flex items-center justify-center cursor-pointer"
            title="Regenerate Resume"
          >
            <RefreshCw className={`h-3 w-3 ${isGenerating ? 'animate-spin' : ''}`} />
          </Button>

          <Button
            variant="outline"
            size="xs"
            onClick={handleCopy}
            disabled={!resumeMarkdown || isGenerating}
            className="h-7 w-7 p-0 flex items-center justify-center cursor-pointer"
            title={copied ? 'Copied' : 'Copy Markdown'}
          >
            {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3 text-slate-500" />}
          </Button>

          <Button
            size="xs"
            onClick={handleDownloadPdf}
            disabled={!resumeMarkdown || isGenerating || isPrinting}
            className="h-7 w-7 p-0 flex items-center justify-center bg-black text-white hover:bg-slate-800 cursor-pointer shadow-2xs font-bold"
            title="Download PDF"
          >
            {isPrinting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {/* Target Job Info Card */}
      <div className="p-3 rounded-2xl border border-slate-200/90 bg-white shadow-2xs space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-black tracking-wider uppercase text-blue-600">
            LLM-Tailored ATS Resume
          </span>
          <Badge variant="secondary" className="h-4 text-[8px] bg-slate-100 font-bold">
            {matchResult.score}% ATS Match
          </Badge>
        </div>
        <h2 className="text-xs font-black text-slate-900 leading-tight">
          {matchResult.jobTitle}
        </h2>
        {matchResult.company && (
          <p className="text-[10px] font-semibold text-slate-500">{matchResult.company}</p>
        )}
      </div>

      {/* Live Stream / Rendered Markdown Paper View */}
      <div className="p-4 rounded-2xl border border-slate-200/90 bg-white shadow-xs select-text font-sans overflow-x-hidden">
        {isGenerating && !resumeMarkdown ? (
          <div className="flex flex-col items-center justify-center py-16 text-center space-y-2">
            <Loader2 className="h-6 w-6 animate-spin text-black" />
            <p className="text-xs font-bold text-slate-900">AI Writing Your Tailored Resume...</p>
            <p className="text-[10px] text-slate-400 max-w-[240px]">
              Structuring ATS summary, skills matrix, and XYZ-formula experience bullets.
            </p>
          </div>
        ) : (
          <div className="prose prose-xs max-w-none text-slate-800 space-y-2 text-[11px] leading-relaxed break-words">
            {isGenerating && (
              <div className="flex items-center gap-1.5 text-blue-600 font-bold text-[9px] uppercase tracking-wider pb-2 border-b border-slate-100">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
                </span>
                <span>Generating Live ({tokenCount} tokens)...</span>
              </div>
            )}
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {resumeMarkdown}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
};
