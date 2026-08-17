import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Cpu } from 'lucide-react';
import { sanitizePageContent } from '@/features/web-extractor';
import { SanitizedPage } from '@/features/web-extractor/types/page.type';
import {
  useOllama,
  JOB_EXTRACTION_SYSTEM_PROMPT,
  buildJobExtractionUserPrompt,
  OLLAMA_STORAGE_KEY,
  DEFAULT_OLLAMA_CONFIG,
  OllamaConfig,
  saveJobSession,
  getJobSession,
  updateJobSession,
  normalizeJobUrl,
  getJobSessionCount,
  JobSessionData,
} from '@/features/ai-integration';
import { useChromeStorage } from '@/hooks/useChromeStorage';

import { AppNavigationDrawer, AppNavView } from './components/AppNavigationDrawer';
import { MainAnalyzeView } from './views/MainAnalyzeView';
import { JobsListView } from './views/JobsListView';
import { CandidateView } from './views/CandidateView';
import logoUrl from '@/assets/icons/logo.png';
import { SettingsView } from './views/SettingsView';
import { AboutView } from './views/AboutView';

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<AppNavView>('main');
  const [extractedPage, setExtractedPage] = useState<SanitizedPage | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [persistedOutput, setPersistedOutput] = useState<string>('');
  const [persistedStatus, setPersistedStatus] = useState<'idle' | 'streaming' | 'completed'>('idle');
  const [cachedJobCount, setCachedJobCount] = useState<number>(0);

  // Rehydrate activeView from session storage on mount
  useEffect(() => {
    chrome.storage?.session?.get('job_copilot_active_view').then((res) => {
      if (res?.job_copilot_active_view) {
        setActiveView(res.job_copilot_active_view);
      }
    }).catch(() => {});
  }, []);

  const handleSelectNavView = (view: AppNavView) => {
    setActiveView(view);
    chrome.storage?.session?.set({ job_copilot_active_view: view }).catch(() => {});
  };

  const { value: config, setValue: setConfig } = useChromeStorage<OllamaConfig>(
    OLLAMA_STORAGE_KEY,
    { defaultValue: DEFAULT_OLLAMA_CONFIG },
  );

  const {
    chat,
    chatAsync,
    startMatch,
    reattach,
    cancel,
    output,
    isStreaming,
    isComplete,
    error: streamingError,
  } = useOllama();

  const scrollRef = useRef<HTMLDivElement>(null);
  const activeUrlRef = useRef<string>('');

  // Rehydrate analysis for the active tab from session storage
  const loadTabSession = useCallback(async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.url) return;

      activeUrlRef.current = tab.url;

      const cached = await getJobSession(tab.url);
      if (cached) {
        setExtractedPage(cached.extractedPage);
        setPersistedOutput(cached.output);
        setPersistedStatus(cached.status === 'streaming' ? 'streaming' : 'completed');
      }

      const count = await getJobSessionCount();
      setCachedJobCount(count);
    } catch (err) {
      console.warn('[JobCopilot] Failed to load session:', err);
    }
  }, []);

  useEffect(() => {
    loadTabSession();

    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string,
    ) => {
      if ((areaName === 'session' || areaName === 'local') && activeUrlRef.current) {
        const sessionKey = `job_copilot:${normalizeJobUrl(activeUrlRef.current)}`;
        if (changes[sessionKey]?.newValue) {
          const updated = changes[sessionKey].newValue;
          if (updated.extractedPage) {
            setExtractedPage(updated.extractedPage);
          }
          if (updated.output !== undefined) {
            setPersistedOutput(updated.output);
          }
          if (updated.status) {
            setPersistedStatus(updated.status === 'streaming' ? 'streaming' : 'completed');
          }
        }
        getJobSessionCount().then(setCachedJobCount);
      }
    };

    chrome.storage?.onChanged?.addListener(handleStorageChange);
    return () => {
      chrome.storage?.onChanged?.removeListener(handleStorageChange);
    };
  }, [loadTabSession]);

  // When stream completes or is no longer streaming, mark persistedStatus as completed
  useEffect(() => {
    if (isComplete || (!isStreaming && output && persistedStatus === 'streaming')) {
      setPersistedStatus('completed');
      if (activeUrlRef.current) {
        updateJobSession(activeUrlRef.current, { status: 'completed' });
      }
    }
  }, [isComplete, isStreaming, output, persistedStatus]);

  // Persist live changes
  useEffect(() => {
    if (output && activeUrlRef.current && extractedPage) {
      saveJobSession({
        url: activeUrlRef.current,
        title: extractedPage.title,
        extractedPage,
        output,
        status: isStreaming ? 'streaming' : 'completed',
        timestamp: Date.now(),
      });
      getJobSessionCount().then(setCachedJobCount);
    }
  }, [output, isStreaming, extractedPage]);


  // Auto-scroll
  useEffect(() => {
    if (isStreaming && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [output, isStreaming]);

  const handleAnalyze = async () => {
    setIsExtracting(true);
    setError(null);

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !tab?.url) {
        throw new Error('No active browser tab found');
      }

      activeUrlRef.current = tab.url;

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => ({
          url: window.location.href,
          title: document.title ? document.title.trim() : 'Untitled Page',
          html: document.documentElement ? document.documentElement.outerHTML : '',
        }),
      });

      const pageData = results?.[0]?.result;
      if (!pageData?.html) {
        throw new Error('Failed to read active page HTML');
      }

      const sanitized = sanitizePageContent(pageData);
      setExtractedPage(sanitized);
      setIsExtracting(false);

      await saveJobSession({
        url: tab.url,
        title: sanitized.title,
        extractedPage: sanitized,
        output: '',
        status: 'streaming',
        timestamp: Date.now(),
      });

      const userPrompt = buildJobExtractionUserPrompt({
        rawText: sanitized.text,
        url: sanitized.url,
        title: sanitized.title,
      });

      const selectedModel = config.model || DEFAULT_OLLAMA_CONFIG.model;

      chat({
        model: selectedModel,
        messages: [
          { role: 'system', content: JOB_EXTRACTION_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        tabUrl: tab.url,
      } as any);
    } catch (err) {
      setIsExtracting(false);
      setError(err instanceof Error ? err.message : 'Analysis failed');
    }
  };

  /**
   * Resets active view state and performs a fresh analysis on the currently active tab
   * while keeping all previous jobs intact in storage.
   */
  const handleNewAnalysis = async () => {
    cancel();
    setExtractedPage(null);
    setPersistedOutput('');
    setPersistedStatus('idle');
    setError(null);
    await handleAnalyze();
  };

  const handleStop = () => {
    cancel();
    setPersistedStatus('completed');
    if (activeUrlRef.current) {
      updateJobSession(activeUrlRef.current, { status: 'completed' });
    }
  };


  const handleCopy = async () => {
    if (!effectiveOutput) return;
    try {
      await navigator.clipboard.writeText(effectiveOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Failed to copy to clipboard');
    }
  };

  const handleSelectJobFromHistory = (job: JobSessionData) => {
    setExtractedPage(job.extractedPage);
    setPersistedOutput(job.output);
    setPersistedStatus(job.status === 'streaming' ? 'streaming' : 'completed');
    activeUrlRef.current = job.url;
    setActiveView('main');
  };

  const activeError = error || (streamingError ? streamingError.message : null);
  const effectiveIsStreaming = isStreaming || persistedStatus === 'streaming';
  const currentModelName = config.model || DEFAULT_OLLAMA_CONFIG.model;
  const effectiveOutput = output || persistedOutput;
  const wordCount = effectiveOutput ? effectiveOutput.split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="w-full h-full bg-white flex flex-col box-border select-none text-slate-900">
      {/* Consistent Global Header on Every Page */}
      <header className="flex w-full items-center justify-between px-3.5 py-2.5 bg-white shrink-0 border-b border-slate-100">
        <div
          onClick={() => setActiveView('main')}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <img
            src={logoUrl}
            alt="JobCopilot Logo"
            className="h-8.5 w-8.5 rounded-lg object-cover shadow-xs shrink-0"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-xs font-bold tracking-tight text-black leading-none">
                JobCopilot
              </h1>
              <Badge
                variant="outline"
                className="h-4.5 px-1.5 text-[9.5px] font-medium bg-slate-50 border-slate-200 text-slate-700 flex items-center gap-1"
              >
                <Cpu className="h-2.5 w-2.5 text-slate-500" />
                {currentModelName}
              </Badge>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5 leading-none font-medium">
              {activeView === 'main' && 'AI Job Assistant'}
              {activeView === 'jobs' && 'Session History'}
              {activeView === 'candidate' && 'Candidate Profile'}
              {activeView === 'settings' && 'Configuration'}
              {activeView === 'about' && 'Author & Privacy'}
            </p>
          </div>
        </div>

        {/* Right-Side Hamburger Drawer */}
        <AppNavigationDrawer
          activeView={activeView}
          onSelectView={handleSelectNavView}
          cachedJobCount={cachedJobCount}
        />
      </header>

      {/* Dynamic Viewport */}
      {activeView === 'main' && (
        <MainAnalyzeView
          extractedPage={extractedPage}
          effectiveOutput={effectiveOutput}
          effectiveIsStreaming={effectiveIsStreaming}
          isExtracting={isExtracting}
          activeError={activeError}
          wordCount={wordCount}
          copied={copied}
          scrollRef={scrollRef}
          onAnalyze={handleAnalyze}
          onNewAnalysis={handleNewAnalysis}
          onStop={handleStop}
          onCopy={handleCopy}
          onClearError={() => setError(null)}
          chatAsync={chatAsync}
          startMatch={startMatch}
          reattach={reattach}
          ollamaConfig={config}
        />
      )}

      {activeView === 'jobs' && (
        <JobsListView
          onSelectJob={handleSelectJobFromHistory}
          onClearAll={() => {
            setExtractedPage(null);
            setPersistedOutput('');
            setCachedJobCount(0);
          }}
        />
      )}

      {activeView === 'candidate' && <CandidateView config={config} />}

      {activeView === 'settings' && (
        <SettingsView
          config={config}
          onSaveConfig={setConfig}
          onClearMemory={() => {
            setExtractedPage(null);
            setPersistedOutput('');
            setCachedJobCount(0);
          }}
        />
      )}

      {activeView === 'about' && <AboutView />}
    </div>
  );
};
