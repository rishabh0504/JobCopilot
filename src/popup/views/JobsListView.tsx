import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Briefcase, ArrowRight, Trash2, Clock, ExternalLink } from 'lucide-react';
import { JobSessionData, clearAllJobSessions, deleteJobSession } from '@/features/ai-integration';

interface JobsListViewProps {
  onSelectJob: (job: JobSessionData) => void;
  onClearAll: () => void;
}

export const JobsListView: React.FC<JobsListViewProps> = ({
  onSelectJob,
  onClearAll,
}) => {
  const [jobs, setJobs] = useState<JobSessionData[]>([]);
  const [loading, setLoading] = useState(true);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const localData = chrome.storage?.local ? await chrome.storage.local.get(null) : {};
      const sessionData = chrome.storage?.session ? await chrome.storage.session.get(null) : {};
      const merged = { ...sessionData, ...localData };

      const list: JobSessionData[] = Object.keys(merged)
        .filter((k) => k.startsWith('job_copilot:'))
        .map((k) => merged[k])
        .filter((job) => job && (job.title || job.url || job.extractedPage))
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

      setJobs(list);
    } catch (e) {
      console.warn('Failed to load jobs list', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();

    const handleStorageChange = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName === 'local' || areaName === 'session') {
        const hasJobChange = Object.keys(changes).some((k) => k.startsWith('job_copilot:'));
        if (hasJobChange) {
          loadJobs();
        }
      }
    };

    chrome.storage?.onChanged?.addListener(handleStorageChange);
    return () => {
      chrome.storage?.onChanged?.removeListener(handleStorageChange);
    };
  }, []);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-white">
      {/* Subheader */}
      <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
        <div className="flex items-center gap-1.5">
          <Briefcase className="h-3.5 w-3.5 text-slate-700" />
          <span className="text-xs font-semibold text-slate-900">Cached Jobs</span>
          <Badge
            variant="secondary"
            className="h-4 px-1.5 text-[9.5px] bg-slate-200/70 text-slate-800 border-0"
          >
            {jobs.length}
          </Badge>
        </div>

        {jobs.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              await clearAllJobSessions();
              onClearAll();
              setJobs([]);
            }}
            className="h-6 px-2 text-[10px] text-red-600 hover:text-red-700 hover:bg-red-50 font-medium cursor-pointer"
          >
            <Trash2 className="h-2.5 w-2.5 mr-1" />
            Clear All
          </Button>
        )}
      </div>

      {/* List content */}
      <ScrollArea className="flex-1 p-3">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-slate-400 text-xs">
            Loading cached jobs...
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-56 text-center px-4 space-y-2 text-slate-400">
            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800">No Jobs Analyzed Yet</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-[200px]">
                Navigate to job postings and click Analyze to build your session cache.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {jobs.map((job) => {
              const wordCount = job.output
                ? job.output.split(/\s+/).filter(Boolean).length
                : 0;
              const dateStr = new Date(job.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              const handleDeleteSingle = async (e: React.MouseEvent) => {
                e.stopPropagation();
                if (job.url) {
                  await deleteJobSession(job.url);
                  setJobs((prev) => prev.filter((j) => j.url !== job.url));
                }
              };

              return (
                <div
                  key={job.url}
                  className="group p-2.5 rounded-lg border border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/70 transition-all shadow-2xs flex flex-col gap-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      onClick={() => onSelectJob(job)}
                      className="text-xs font-semibold text-slate-900 group-hover:text-black line-clamp-1 cursor-pointer hover:underline flex-1"
                    >
                      {job.title || 'Untitled Job'}
                    </h3>

                    <div className="flex items-center gap-1 shrink-0">
                      {job.url && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            chrome.tabs.create({ url: job.url });
                          }}
                          title="Open original job posting"
                          className="h-5 w-5 rounded flex items-center justify-center text-slate-400 hover:text-black hover:bg-slate-200/60 transition-colors cursor-pointer"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleDeleteSingle}
                        title="Delete cached job & match"
                        className="h-5 w-5 rounded flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectJob(job)}
                        title="View analysis in JobCopilot"
                        className="h-5 w-5 rounded flex items-center justify-center text-slate-400 hover:text-black hover:bg-slate-200/60 transition-colors cursor-pointer"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div
                    onClick={() => onSelectJob(job)}
                    className="flex items-center justify-between text-[10px] text-slate-400 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-2.5 w-2.5" />
                      <span>{dateStr}</span>
                      <span>•</span>
                      <span>{wordCount} words</span>
                    </div>

                    <Badge
                      variant="outline"
                      className={`h-4 px-1 text-[9px] ${
                        job.status === 'completed'
                          ? 'border-emerald-200 text-emerald-700 bg-emerald-50/50'
                          : 'border-amber-200 text-amber-700 bg-amber-50/50'
                      }`}
                    >
                      {job.status}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
};
