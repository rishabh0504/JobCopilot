import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  Zap,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  ArrowRight,
  Download,
  Copy,
  Check,
  Loader2,
  Briefcase,
  Layers,
  PlusCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { JobMatchResult, RequirementMatch, MatchResultBuilder, MatchRepository } from '@/features/matching';
import {
  CandidateProfile,
  CandidateMemoryService,
  ChromeCandidateMemoryRepository,
} from '@/features/candidate';
import { normalizeJobUrl } from '@/features/ai-integration';

interface MatchReportViewProps {
  matchResult: JobMatchResult;
  candidate?: CandidateProfile | null;
  jobUrl?: string;
  onMatchResultUpdated?: (updated: JobMatchResult) => void;
  onOpenResumeGenerator?: () => void;
}

export const MatchReportView: React.FC<MatchReportViewProps> = ({
  matchResult: propMatchResult,
  candidate,
  jobUrl,
  onMatchResultUpdated,
  onOpenResumeGenerator,
}) => {

  const [matchResult, setMatchResult] = useState<JobMatchResult>(propMatchResult);

  // Sync state when prop updates
  React.useEffect(() => {
    setMatchResult(propMatchResult);
  }, [propMatchResult]);

  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [resumeData, setResumeData] = useState<{ markdown: string; fileName: string } | null>(null);
  const [expandedReq, setExpandedReq] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dimensions' | 'requirements' | 'tailoring'>('dimensions');

  // Multi-target claiming state
  const [claimingReqId, setClaimingReqId] = useState<string | null>(null);
  const [selectedTargets, setSelectedTargets] = useState<{ addToGeneral: boolean; expIds: string[] }>({
    addToGeneral: true,
    expIds: [],
  });
  const [isSavingSkill, setIsSavingSkill] = useState(false);
  const [addedSkills, setAddedSkills] = useState<Set<string>>(new Set());

  const memoryService = React.useMemo(
    () => new CandidateMemoryService(new ChromeCandidateMemoryRepository()),
    []
  );
  const matchRepo = React.useMemo(() => new MatchRepository(), []);

  const handleSaveClaimedSkill = async (targetReq: RequirementMatch) => {
    const candidateId = candidate?.candidateId || (candidate as any)?.id || 'candidate_default';
    setIsSavingSkill(true);
    const skillName = targetReq.label;
    try {
      // 1. Save to candidate profile in Chrome Storage (both general skills & experience roles)
      const updatedProfile = await memoryService.addSkillToProfile(
        candidateId,
        skillName,
        {
          addToGeneralSkills: selectedTargets.addToGeneral,
          experienceIds: selectedTargets.expIds,
        }
      );

      // Also ensure candidate:current_profile:candidate_default is directly broadcasted
      if (updatedProfile && chrome.storage?.local) {
        await chrome.storage.local.set({
          [`candidate:current_profile:${candidateId}`]: updatedProfile,
        });
      }

      // 2. Determine evidence level: strong if attached to an experience role, partial if general skills matrix
      const newLevel = selectedTargets.expIds.length > 0 ? 'strong' : 'partial';

      // 3. Incrementally update the match result deterministically (Zero LLM flakiness / zero latency)
      const updatedMatch = MatchResultBuilder.updateRequirementEvidence(
        matchResult,
        targetReq.requirementId || skillName,
        newLevel,
        `Skill claimed and verified by user (${newLevel === 'strong' ? 'added to experience roles' : 'added to skills matrix'}).`
      );

      setMatchResult(updatedMatch);
      if (onMatchResultUpdated) {
        onMatchResultUpdated(updatedMatch);
      }

      // 4. Persist updated match result to Chrome local storage
      if (jobUrl) {
        await matchRepo.saveMatch(jobUrl, updatedMatch);

        // 5. Trigger updated background resume tailoring with the newly claimed skill
        chrome.runtime?.sendMessage?.({
          type: 'trigger_background_resume',
          jobUrl,
          matchResult: updatedMatch,
        }).catch(() => {});
      }

      setAddedSkills((prev) => new Set([...prev, skillName.toLowerCase()]));
      setClaimingReqId(null);
    } catch (err) {
      console.error('Failed to add skill to candidate profile:', err);
    } finally {
      setIsSavingSkill(false);
    }
  };



  // Check storage for pre-generated resume
  React.useEffect(() => {
    if (!jobUrl || !chrome.storage?.local) return;
    const normalizedUrl = normalizeJobUrl(jobUrl);
    const resumeKey = `job_copilot_resume:${normalizedUrl}`;

    chrome.storage.local.get(resumeKey).then((res) => {
      if (res[resumeKey]) {
        setResumeData(res[resumeKey]);
      }
    });

    const handleStorage = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && changes[resumeKey]?.newValue) {
        setResumeData(changes[resumeKey].newValue);
      }
    };
    chrome.storage.onChanged.addListener(handleStorage);
    return () => chrome.storage.onChanged.removeListener(handleStorage);
  }, [jobUrl]);

  const handleDirectPrint = () => {
    if (!resumeData?.markdown) {
      if (onOpenResumeGenerator) onOpenResumeGenerator();
      return;
    }

    setIsExporting(true);
    try {
      if (!jobUrl) return;
      const normalizedUrl = normalizeJobUrl(jobUrl);
      const resumeKey = `job_copilot_resume:${normalizedUrl}`;
      const printUrl = chrome.runtime.getURL(`src/print/index.html?key=${encodeURIComponent(resumeKey)}`);
      chrome.tabs.create({ url: printUrl });
    } catch (err) {
      console.error('Direct print error:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDirectCopy = () => {
    if (!resumeData?.markdown) return;
    navigator.clipboard.writeText(resumeData.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleReq = (id: string) => {
    setExpandedReq(expandedReq === id ? null : id);
  };

  const requirements = matchResult.requirements || [];
  const strongCount = requirements.filter((r) => r.level === 'strong').length;
  const partialCount = requirements.filter((r) => r.level === 'partial').length;
  const unprovenCount = requirements.filter((r) => r.level === 'unproven').length;
  const totalCount = requirements.length || 1;

  const getScoreTheme = (score: number, eligible: boolean) => {
    if (!eligible) {
      return {
        stroke: '#ef4444',
        text: 'text-red-600',
        bg: 'from-rose-50/80 via-white to-slate-50',
        badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
        label: 'Gap Identified',
      };
    }
    if (score >= 75) {
      return {
        stroke: '#10b981',
        text: 'text-emerald-600',
        bg: 'from-emerald-50/70 via-white to-slate-50',
        badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        label: 'Strong Match',
      };
    }
    if (score >= 55) {
      return {
        stroke: '#3b82f6',
        text: 'text-blue-600',
        bg: 'from-blue-50/70 via-white to-slate-50',
        badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
        label: 'Moderate Match',
      };
    }
    return {
      stroke: '#f59e0b',
      text: 'text-amber-600',
      bg: 'from-amber-50/70 via-white to-slate-50',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      label: 'Partial Match',
    };
  };

  const theme = getScoreTheme(matchResult.score, matchResult.eligible);

  // SVG Radial Gauge Calculations
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (matchResult.score / 100) * circumference;

  return (
    <div className="space-y-3 pb-3 animate-in fade-in-50 duration-300">
      {/* Premium Hero Gauge Card */}
      <div className={`p-4 rounded-2xl border border-slate-200/90 bg-gradient-to-br ${theme.bg} shadow-xs relative overflow-hidden`}>
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3.5">
            {/* Radial SVG Circular Progress */}
            <div className="relative flex items-center justify-center shrink-0">
              <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  stroke="#e2e8f0"
                  strokeWidth="5"
                  fill="transparent"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  stroke={theme.stroke}
                  strokeWidth="5.5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className={`text-base font-black tracking-tight leading-none ${theme.text}`}>
                  {matchResult.score}%
                </span>
                <span className="text-[7.5px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                  Evidence
                </span>
              </div>
            </div>

            {/* Title & Metadata */}
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-xs font-black text-slate-900 leading-tight tracking-tight">
                  {theme.label}
                </h3>
                <Badge
                  variant="outline"
                  className={`h-4 px-1.5 text-[9px] font-bold tracking-tight rounded-md ${theme.badgeBg}`}
                >
                  {matchResult.eligible ? (
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="h-2.5 w-2.5" /> High Fit
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <AlertTriangle className="h-2.5 w-2.5" /> Gaps
                    </span>
                  )}
                </Badge>
              </div>

              <p className="text-[11px] font-medium text-slate-700 truncate max-w-[190px]">
                {matchResult.jobTitle || 'Target Role'}
              </p>
              {matchResult.company && (
                <p className="text-[9.5px] text-slate-400 font-medium truncate max-w-[190px]">
                  at {matchResult.company}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Live Metrics Row */}
        <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200/60 text-center">
          <div className="p-1.5 rounded-lg bg-white/80 border border-slate-100 shadow-2xs">
            <span className="text-[9px] font-semibold text-slate-400 block uppercase tracking-wider">
              Strong Proof
            </span>
            <span className="text-xs font-black text-emerald-600">
              {strongCount} / {totalCount}
            </span>
          </div>
          <div className="p-1.5 rounded-lg bg-white/80 border border-slate-100 shadow-2xs">
            <span className="text-[9px] font-semibold text-slate-400 block uppercase tracking-wider">
              Skills Only
            </span>
            <span className="text-xs font-black text-amber-600">
              {partialCount}
            </span>
          </div>
          <div className="p-1.5 rounded-lg bg-white/80 border border-slate-100 shadow-2xs">
            <span className="text-[9px] font-semibold text-slate-400 block uppercase tracking-wider">
              Unproven
            </span>
            <span className={`text-xs font-black ${unprovenCount > 0 ? 'text-slate-500' : 'text-slate-400'}`}>
              {unprovenCount}
            </span>
          </div>
        </div>

        {/* Critical Knockout Gaps Callout */}
        {!matchResult.eligible && matchResult.knockoutReasons && matchResult.knockoutReasons.length > 0 && (
          <div className="mt-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-200 text-rose-950 text-[10.5px] space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-rose-900">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
              <span>Critical Gaps</span>
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-rose-800">
              {matchResult.knockoutReasons.map((r, i) => (
                <li key={i} className="leading-snug">{r}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100/80 rounded-xl text-[10px] font-semibold">
        <button
          onClick={() => setActiveTab('dimensions')}
          className={`flex-1 py-1 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
            activeTab === 'dimensions'
              ? 'bg-white text-slate-900 shadow-2xs font-bold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="h-3 w-3" />
          <span>Dimensions ({matchResult.dimensions?.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveTab('requirements')}
          className={`flex-1 py-1 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
            activeTab === 'requirements'
              ? 'bg-white text-slate-900 shadow-2xs font-bold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Briefcase className="h-3 w-3" />
          <span>Evidence ({totalCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('tailoring')}
          className={`flex-1 py-1 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
            activeTab === 'tailoring'
              ? 'bg-white text-slate-900 shadow-2xs font-bold'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Zap className="h-3 w-3 text-amber-500" />
          <span>Opportunities</span>
        </button>
      </div>

      {/* 1. Dimensions Breakdown View */}
      {activeTab === 'dimensions' && (
        <div className="p-3.5 rounded-2xl border border-slate-200/90 bg-white shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-900">8-Dimension Evidence Coverage</span>
            <span className="text-[10px] text-slate-400 font-medium">Deterministic Score</span>
          </div>

          <div className="space-y-2.5">
            {matchResult.dimensions?.map((dim) => {
              const demonstrated = dim.requirementCoverage.demonstrated;
              const total = dim.requirementCoverage.total;
              const barColor =
                dim.score >= 75 ? 'bg-emerald-500' : dim.score >= 50 ? 'bg-blue-500' : 'bg-amber-500';

              return (
                <div key={dim.dimension} className="space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-semibold text-slate-800">{dim.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[9.5px] text-slate-400">
                        {total > 0 ? `${demonstrated}/${total} proven` : 'N/A'}
                      </span>
                      <span className="font-bold text-slate-900">{dim.score}%</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${barColor} transition-all duration-500 rounded-full`}
                      style={{ width: `${dim.score}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Detailed Requirements & Evidence View */}
      {activeTab === 'requirements' && (
        <div className="p-3.5 rounded-2xl border border-slate-200/90 bg-white shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-900">Grounded Requirement Evidence</span>
            <span className="text-[9.5px] text-slate-400">Click to view source</span>
          </div>

          <div className="space-y-1.5">
            {requirements.map((req: RequirementMatch) => {
              const isExpanded = expandedReq === req.requirementId;

              return (
                <div
                  key={req.requirementId}
                  onClick={() => toggleReq(req.requirementId)}
                  className={`p-2 rounded-xl border transition-all cursor-pointer ${
                    req.level === 'strong'
                      ? 'border-emerald-100 bg-emerald-50/20 hover:bg-emerald-50/40'
                      : req.level === 'partial'
                      ? 'border-amber-100 bg-amber-50/20 hover:bg-amber-50/40'
                      : 'border-slate-100 bg-slate-50/50 hover:bg-slate-100/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {req.level === 'strong' && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      )}
                      {req.level === 'partial' && (
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      )}
                      {req.level === 'unproven' && (
                        <HelpCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      )}

                      <span className="font-semibold text-slate-800 truncate text-[10.5px]">
                        {req.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge
                        variant="outline"
                        className={`h-4 px-1.5 text-[8px] font-bold capitalize rounded ${
                          req.level === 'strong'
                            ? 'border-emerald-200 text-emerald-700 bg-emerald-50'
                            : req.level === 'partial'
                            ? 'border-amber-200 text-amber-700 bg-amber-50'
                            : 'border-slate-200 text-slate-500 bg-slate-50'
                        }`}
                      >
                        {req.level === 'unproven' ? 'Not surfaced' : req.level}
                      </Badge>
                      {isExpanded ? (
                        <ChevronUp className="h-3 w-3 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-3 w-3 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Dynamic Multi-Target Claim Skill Action */}
                  <div className="pt-2 border-t border-slate-100 flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {claimingReqId === req.requirementId ? (
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-800 flex items-center gap-1">
                            <PlusCircle className="h-3 w-3 text-emerald-600" />
                            Add &ldquo;{req.label}&rdquo; to Profile &amp; Experience
                          </span>
                          <button
                            onClick={() => setClaimingReqId(null)}
                            className="text-[10px] text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>

                        <div className="space-y-1.5 max-h-36 overflow-y-auto">
                          {/* 1. General Profile Skills Checkbox */}
                          <label className="flex items-center gap-2 p-1.5 rounded bg-white border border-slate-200/80 text-[9.5px] cursor-pointer hover:bg-slate-50">
                            <input
                              type="checkbox"
                              checked={selectedTargets.addToGeneral}
                              onChange={(e) =>
                                setSelectedTargets((prev) => ({
                                  ...prev,
                                  addToGeneral: e.target.checked,
                                }))
                              }
                              className="h-3 w-3 rounded text-emerald-600 focus:ring-emerald-500"
                            />
                            <span className="font-semibold text-slate-800">General Skills Matrix</span>
                          </label>

                          {/* 2. Candidate Experience Checkboxes (100% Dynamic) */}
                          {candidate?.experience && candidate.experience.length > 0 && (
                            <div className="space-y-1">
                              <span className="text-[8.5px] font-bold uppercase tracking-wider text-slate-400 block px-0.5">
                                Attach Evidence to Role(s):
                              </span>
                              {candidate.experience.map((exp) => (
                                <label
                                  key={exp.id}
                                  className="flex items-start gap-2 p-1.5 rounded bg-white border border-slate-200/80 text-[9px] cursor-pointer hover:bg-slate-50"
                                >
                                  <input
                                    type="checkbox"
                                    checked={selectedTargets.expIds.includes(exp.id)}
                                    onChange={(e) => {
                                      const checked = e.target.checked;
                                      setSelectedTargets((prev) => ({
                                        ...prev,
                                        expIds: checked
                                          ? [...prev.expIds, exp.id]
                                          : prev.expIds.filter((id) => id !== exp.id),
                                      }));
                                    }}
                                    className="h-3 w-3 rounded text-emerald-600 focus:ring-emerald-500 mt-0.5"
                                  />
                                  <div className="min-w-0">
                                    <span className="font-bold text-slate-900 block truncate">
                                      {exp.company}
                                    </span>
                                    <span className="text-slate-500 block truncate">
                                      {exp.title} ({exp.startDate || ''} - {exp.endDate || 'Present'})
                                    </span>
                                  </div>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 pt-1">
                          <Button
                            size="xs"
                            disabled={isSavingSkill || (!selectedTargets.addToGeneral && selectedTargets.expIds.length === 0)}
                            onClick={() => handleSaveClaimedSkill(req)}
                            className="flex-1 h-6 text-[9.5px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                          >
                            {isSavingSkill ? <Loader2 className="h-2.5 w-2.5 animate-spin mr-1" /> : <Check className="h-2.5 w-2.5 mr-1" />}
                            Save to Profile
                          </Button>
                        </div>

                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-1">
                        {req.level === 'unproven' ? (
                          addedSkills.has(req.label.toLowerCase()) ? (
                            <Badge variant="outline" className="h-5 px-1.5 text-[8.5px] bg-emerald-50 text-emerald-700 border-emerald-200 font-bold flex items-center gap-1">
                              <Check className="h-2.5 w-2.5" /> Added to Profile (Score Updated)
                            </Badge>
                          ) : (
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                setClaimingReqId(req.requirementId);
                                setSelectedTargets({ addToGeneral: true, expIds: [] });
                              }}
                              className="h-5 px-2 text-[9px] font-semibold border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-black cursor-pointer flex items-center gap-1 shadow-2xs"
                            >
                              <PlusCircle className="h-2.5 w-2.5 text-emerald-600" />
                              <span>Add &ldquo;{req.label}&rdquo; to Profile</span>
                            </Button>
                          )
                        ) : (
                          <span className="text-[9px] text-emerald-600 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Matched
                          </span>
                        )}
                      </div>


                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Actionable Tailoring Opportunities View */}
      {activeTab === 'tailoring' && (
        <div className="p-3.5 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-900 to-slate-950 text-white shadow-md space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded-md bg-amber-400/20 text-amber-400 flex items-center justify-center">
              <Zap className="h-3 w-3 fill-amber-400" />
            </div>
            <div>
              <span className="text-xs font-black tracking-tight text-white block">
                Tailoring Opportunities
              </span>
              <span className="text-[9.5px] text-slate-400">
                Add to your resume ONLY if factually supported
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {matchResult.tailoringOpportunities?.map((opp) => (
              <div
                key={opp.id}
                className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1 text-[10.5px] text-slate-200"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300">{opp.requirement}</span>
                  <Badge variant="secondary" className="h-3.5 px-1 text-[8px] bg-white/10 text-white">
                    {opp.category}
                  </Badge>
                </div>
                <p className="text-[9.5px] text-slate-400">{opp.currentEvidence}</p>
                <div className="flex items-center gap-1.5 pt-0.5 text-slate-300">
                  <ArrowRight className="h-3 w-3 text-amber-400 shrink-0" />
                  <span className="font-medium">{opp.actionableGuidance}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tailored Resume Action Card */}
      <div className="p-3 rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent shadow-xs space-y-2 overflow-hidden">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-black text-emerald-950">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">ATS Tailored Resume</span>
            </div>
            <p className="text-[10px] font-medium text-emerald-800 truncate" title={resumeData?.fileName || 'Truth-grounded tailored resume ready.'}>
              {resumeData?.fileName ? resumeData.fileName : 'Truth-grounded tailored resume ready.'}
            </p>
          </div>

          <Badge variant="outline" className="h-4 text-[8px] border-emerald-300 text-emerald-800 bg-emerald-50 font-bold shrink-0 whitespace-nowrap">
            {resumeData?.markdown ? 'Generated' : 'Ready'}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5 pt-0.5">
          <Button
            size="xs"
            onClick={handleDirectPrint}
            disabled={isExporting}
            className="flex-1 h-7 text-[10px] bg-black text-white hover:bg-slate-800 font-bold cursor-pointer shadow-xs gap-1 min-w-0"
          >
            {isExporting ? <Loader2 className="h-3 w-3 animate-spin shrink-0" /> : <Download className="h-3 w-3 shrink-0" />}
            <span className="truncate">Download PDF</span>
          </Button>

          {resumeData?.markdown && (
            <Button
              variant="outline"
              size="xs"
              onClick={handleDirectCopy}
              className="h-7 px-2 text-[10px] gap-1 cursor-pointer bg-white shrink-0 font-medium"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          )}

          {onOpenResumeGenerator && (
            <Button
              variant="outline"
              size="xs"
              onClick={onOpenResumeGenerator}
              className="h-7 px-2 text-[10px] font-semibold text-slate-700 hover:text-black cursor-pointer bg-white shrink-0"
            >
              Preview
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
