import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { SanitizedPage } from '@/features/web-extractor/types/page.type';
import {
  Sparkles,
  Square,
  Loader2,
  RefreshCw,
  Copy,
  Check,
  Activity,
  Zap,
  Target,
  FileText,
} from 'lucide-react';
import {
  JobMatchResult,
  LLMProfileMatcher,
  MatchRepository,
  MatchResultBuilder,
} from '@/features/matching';
import {
  CandidateMemoryService,
  ChromeCandidateMemoryRepository,
  CandidateProfile,
} from '@/features/candidate';
import {
  OLLAMA_STORAGE_KEY,
  DEFAULT_OLLAMA_CONFIG,
  OllamaConfig,
  normalizeJobUrl,
} from '@/features/ai-integration';
import { MatchReportView } from '../components/MatchReportView';
import { ResumeGeneratorView } from './ResumeGeneratorView';

interface MainAnalyzeViewProps {
  extractedPage: SanitizedPage | null;
  effectiveOutput: string;
  effectiveIsStreaming: boolean;
  isExtracting: boolean;
  activeError: string | null;
  wordCount: number;
  copied: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onAnalyze: () => void;
  onStop: () => void;
  onCopy: () => void;
  onClearError: () => void;
}

export const MainAnalyzeView: React.FC<MainAnalyzeViewProps> = ({
  extractedPage,
  effectiveOutput,
  effectiveIsStreaming,
  isExtracting,
  activeError,
  wordCount,
  copied,
  scrollRef,
  onAnalyze,
  onStop,
  onCopy,
  onClearError,
}) => {
  const [activeTab, setActiveTab] = useState<'jd' | 'match'>('jd');
  const [showResumeTailoring, setShowResumeTailoring] = useState(false);
  const [candidate, setCandidate] = useState<CandidateProfile | null>(null);
  const [matchResult, setMatchResult] = useState<JobMatchResult | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const [matchStatusMsg, setMatchStatusMsg] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);

  const memoryService = React.useMemo(
    () => new CandidateMemoryService(new ChromeCandidateMemoryRepository()),
    [],
  );
  const matchRepo = React.useMemo(() => new MatchRepository(), []);

  // Check for saved candidate profile, cached match, and listen for live background matching progress
  useEffect(() => {
    const loadState = async () => {
      try {
        const profile = await memoryService.getCurrentProfile('candidate_default');
        setCandidate(profile);

        if (extractedPage?.url) {
          const cachedMatch = await matchRepo.getMatch(extractedPage.url);
          if (cachedMatch) {
            setMatchResult(cachedMatch);
          }

          // Check if background worker is currently evaluating a match for this URL
          if (chrome.storage?.local) {
            const normalizedUrl = normalizeJobUrl(extractedPage.url);
            const statusKey = `match_status:${normalizedUrl}`;
            const matchKey = `job_copilot_match:${normalizedUrl}`;
            const res = await chrome.storage.local.get([statusKey, matchKey]);
            const status = res[statusKey];
            const bgMatch = res[matchKey];

            if (status?.status === 'evaluating') {
              setIsMatching(true);
              setMatchStatusMsg(`Evaluating match in background... (${status.tokens || 0} tokens)`);
              // Try to reattach port to receive live tokens
              try {
                const port = chrome.runtime.connect({ name: 'ollama-stream' });
                port.postMessage({
                  type: 'stream:reattach',
                  requestId: `reattach-match-${Date.now()}`,
                  matchUrl: extractedPage.url,
                });
                port.onMessage.addListener((msg: any) => {
                  if (msg.type === 'stream:chunk' && msg.chunk?.message?.content) {
                    setMatchStatusMsg(`Comparing with candidate profile... (${Math.round(msg.chunk.message.content.length / 4)} tokens)`);
                  }
                });
              } catch {}
            } else if (bgMatch && !cachedMatch) {
              const parsedResult = MatchResultBuilder.build(bgMatch, profile?.candidateId || 'candidate_default', `job-${Date.now()}`);
              setMatchResult(parsedResult);
            }
          }
        }
      } catch (err) {
        console.warn('Failed to load candidate or cached match:', err);
      }
    };

    loadState();

    // Listen for live match evaluation status changes from service worker
    const handleStorageChange = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
      if (areaName !== 'local' || !extractedPage?.url) return;
      const normalizedUrl = normalizeJobUrl(extractedPage.url);
      const statusKey = `match_status:${normalizedUrl}`;
      const matchKey = `job_copilot_match:${normalizedUrl}`;

      if (changes[statusKey]) {
        const newStatus = changes[statusKey].newValue;
        if (newStatus?.status === 'evaluating') {
          setIsMatching(true);
          setMatchStatusMsg(`Evaluating match in background... (${newStatus.tokens || 0} tokens)`);
        } else if (newStatus?.status === 'completed') {
          setIsMatching(false);
          setMatchStatusMsg(null);
          matchRepo.getMatch(extractedPage.url).then((m) => {
            if (m) setMatchResult(m);
          });
        }
      }

      if (changes[matchKey]?.newValue) {
        const bgMatch = changes[matchKey].newValue;
        const parsedResult = MatchResultBuilder.build(bgMatch, candidate?.candidateId || 'candidate_default', `job-${Date.now()}`);
        setMatchResult(parsedResult);
        setIsMatching(false);
        setMatchStatusMsg(null);
      }
    };

    chrome.storage?.onChanged?.addListener(handleStorageChange);
    return () => {
      chrome.storage?.onChanged?.removeListener(handleStorageChange);
    };
  }, [extractedPage?.url, memoryService, matchRepo, candidate?.candidateId]);

  const handleRunMatch = async () => {
    if (!effectiveOutput) return;

    setIsMatching(true);
    setMatchStatusMsg('Loading latest candidate profile & evaluating...');

    try {
      // Re-fetch the latest candidate profile directly to ensure fresh state
      const activeCandidate = await memoryService.getCurrentProfile('candidate_default') || candidate;
      if (!activeCandidate) {
        throw new Error('No candidate resume found. Please upload your resume in the Candidate Profile tab.');
      }
      setCandidate(activeCandidate);

      // Get active model from storage using the official storage key
      const storage = chrome.storage?.local;
      let model = DEFAULT_OLLAMA_CONFIG.model;
      if (storage) {
        const res = await storage.get(OLLAMA_STORAGE_KEY);
        const config = res[OLLAMA_STORAGE_KEY] as OllamaConfig | undefined;
        if (config?.model) {
          model = config.model;
        }
      }

      const matcher = new LLMProfileMatcher(model);
      const result = await matcher.evaluateMatch(
        activeCandidate,
        effectiveOutput,
        (progress) => {
          setMatchStatusMsg(`Comparing with candidate profile... (${Math.round(progress.length / 4)} tokens)`);
        },
        extractedPage?.url
      );

      setMatchResult(result);
      if (extractedPage?.url) {
        await matchRepo.saveMatch(extractedPage.url, result);
      }
      setActiveTab('match');
      setMatchStatusMsg(null);
      setMatchError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Match failed';
      console.error('[JobCopilot] Match evaluation error:', err);
      setMatchError(msg);
      setMatchStatusMsg(null);
    } finally {
      setIsMatching(false);
    }
  };

  const isBusy = isExtracting || effectiveIsStreaming || isMatching;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white">
      {/* Live Status & Tab Switcher Bar */}
      <div className="px-3 py-1.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-[10.5px] shrink-0">
        {effectiveOutput ? (
          <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg">
            <button
              onClick={() => setActiveTab('jd')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                activeTab === 'jd'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="h-3 w-3" />
              <span>Job JD</span>
            </button>

            <button
              onClick={() => setActiveTab('match')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                activeTab === 'match'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Target className="h-3 w-3" />
              <span>
                {matchResult ? `Match (${matchResult.score}%)` : 'Profile Match'}
              </span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-slate-600 truncate max-w-[220px]">
            <Activity className="h-3 w-3 text-slate-400 shrink-0" />
            <span className="truncate font-medium text-slate-700">
              {extractedPage?.title || 'AI Job Assistant'}
            </span>
          </div>
        )}

        {/* Right Status Pill */}
        {effectiveIsStreaming ? (
          <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>Streaming ({wordCount}w)</span>
          </div>
        ) : isMatching ? (
          <div className="flex items-center gap-1.5 text-blue-700 font-medium">
            <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
            <span>Matching...</span>
          </div>
        ) : matchResult ? (
          <Badge
            variant="outline"
            className={`h-4 px-1.5 text-[9px] font-bold ${
              matchResult.eligible
                ? 'border-emerald-200 text-emerald-700 bg-emerald-50'
                : 'border-red-200 text-red-700 bg-red-50'
            }`}
          >
            {matchResult.score}% • {matchResult.eligible ? 'Eligible' : 'Gap'}
          </Badge>
        ) : extractedPage?.metadata ? (
          <Badge
            variant="secondary"
            className="h-4 px-1 text-[9px] font-medium bg-slate-100 text-slate-700 border border-slate-200"
          >
            -{Math.round((1 - extractedPage.metadata.compressionRatio) * 100)}% pruned
          </Badge>
        ) : null}
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-3.5 py-2 overflow-hidden flex flex-col min-h-0">
        {/* Error Alert */}
        {activeError && (
          <div className="mb-2 p-2.5 rounded-lg bg-red-50 border border-red-200/80 text-red-700 text-xs shrink-0 flex items-start justify-between gap-2 shadow-xs">
            <span>{activeError}</span>
            <button
              className="text-red-400 hover:text-red-700 text-sm leading-none font-bold"
              onClick={onClearError}
            >
              ×
            </button>
          </div>
        )}

        {/* Tab 1: Job JD Extraction */}
        {activeTab === 'jd' && (
          <div
            ref={scrollRef as any}
            className="flex-1 overflow-y-auto pr-1 text-xs leading-relaxed select-text font-sans relative"
          >
            {isExtracting ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-2 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-black" />
                <p className="text-xs font-medium text-slate-700">Cleaning page content...</p>
              </div>
            ) : effectiveIsStreaming || effectiveOutput ? (
              <div className="space-y-1 pb-2">
                <MarkdownRenderer content={effectiveOutput} />
                {effectiveIsStreaming && (
                  <span className="inline-block w-1.5 h-3.5 bg-black ml-0.5 animate-pulse align-middle" />
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-2.5 px-4 text-slate-500">
                <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-black shadow-xs">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Ready to Extract Skills</p>
                  <p className="text-[11px] text-slate-400 mt-1 max-w-[220px]">
                    Navigate to any job posting and click Analyze.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Profile Match Report */}
        {activeTab === 'match' && (
          <div className="flex-1 overflow-y-auto pr-1 text-xs select-text font-sans">
            {matchError && (
              <div className="mb-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start justify-between gap-2 shadow-xs">
                <span>{matchError}</span>
                <button
                  className="text-red-400 hover:text-red-700 text-sm leading-none font-bold cursor-pointer"
                  onClick={() => setMatchError(null)}
                >
                  ×
                </button>
              </div>
            )}

            {isMatching ? (
              <div className="flex flex-col items-center justify-center h-56 text-center space-y-2 text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-black" />
                <p className="text-xs font-semibold text-slate-800">
                  {matchStatusMsg || 'AI Matching in progress...'}
                </p>
                <p className="text-[10px] text-slate-400 max-w-[220px]">
                  Evaluating 65% weighted required skills & ATS alignment.
                </p>
              </div>
            ) : matchResult ? (
              showResumeTailoring && candidate ? (
                <ResumeGeneratorView
                  matchResult={matchResult}
                  candidate={candidate}
                  jobText={effectiveOutput}
                  jobUrl={extractedPage?.url}
                  onBack={() => setShowResumeTailoring(false)}
                />
              ) : (
                <MatchReportView
                  matchResult={matchResult}
                  candidate={candidate}
                  jobUrl={extractedPage?.url}
                  onReRunMatch={handleRunMatch}
                  onOpenResumeGenerator={() => setShowResumeTailoring(true)}
                  isMatching={isMatching}
                />
              )
            ) : (
              <div className="flex flex-col items-center justify-center h-56 text-center space-y-2.5 px-4 text-slate-500">
                <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-black shadow-xs">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Run Profile Match</p>
                  <p className="text-[11px] text-slate-400 mt-1 max-w-[220px]">
                    {candidate
                      ? `Compare this job against ${candidate.identity.name || 'your saved resume'}.`
                      : 'Upload your resume in Candidate Profile first to enable matching.'}
                  </p>
                </div>
                {candidate && effectiveOutput && (
                  <Button
                    size="sm"
                    onClick={handleRunMatch}
                    className="h-7 text-xs font-semibold bg-black hover:bg-slate-800 text-white cursor-pointer"
                  >
                    <Zap className="h-3 w-3 mr-1 text-amber-400 fill-amber-400" />
                    Start Match Evaluation
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <Separator className="bg-slate-100" />

      {/* Action Footer */}
      <footer className="p-2.5 bg-white shrink-0 flex items-center gap-2">
        {effectiveIsStreaming ? (
          <Button
            onClick={onStop}
            variant="destructive"
            size="sm"
            className="flex-1 h-8.5 text-xs font-semibold shadow-xs hover:shadow-sm transition-all active:scale-[0.99] cursor-pointer"
          >
            <Square className="mr-1.5 h-3.5 w-3.5 fill-current animate-pulse" />
            Stop
          </Button>
        ) : (
          <>
            <Button
              onClick={onAnalyze}
              disabled={isBusy}
              size="sm"
              className="relative flex-1 h-8.5 text-xs font-semibold overflow-hidden transition-all duration-200 active:scale-[0.99] cursor-pointer shadow-xs hover:shadow-sm bg-black hover:bg-slate-800 text-white border-0"
            >
              {isExtracting ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                  <span>Sanitizing...</span>
                </div>
              ) : effectiveOutput ? (
                <div className="flex items-center justify-center gap-1.5">
                  <RefreshCw className="h-3 w-3" />
                  <span>Re-Analyze</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-slate-300" />
                  <span>Analyze</span>
                </div>
              )}
            </Button>

            {/* Profile Match Button */}
            {effectiveOutput && candidate && (
              <Button
                onClick={handleRunMatch}
                disabled={isBusy}
                size="sm"
                className="h-8.5 px-3 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer transition-all active:scale-[0.98]"
              >
                {isMatching ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                ) : (
                  <Zap className="h-3 w-3 mr-1 text-amber-300 fill-amber-300" />
                )}
                <span>{matchResult ? 'Re-Match' : 'Match Profile'}</span>
              </Button>
            )}

            {effectiveOutput && (
              <Button
                onClick={onCopy}
                variant="outline"
                size="sm"
                className="h-8.5 px-2.5 text-xs font-medium border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-black shadow-xs cursor-pointer"
                disabled={effectiveIsStreaming}
              >
                {copied ? (
                  <div className="flex items-center gap-1 text-emerald-600 font-medium">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-500" />
                )}
              </Button>
            )}
          </>
        )}
      </footer>
    </div>
  );
};
