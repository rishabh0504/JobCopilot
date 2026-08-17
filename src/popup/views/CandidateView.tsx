import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  User,
  UploadCloud,
  Trash2,
  Briefcase,
  Code2,
  Mail,
  MapPin,
  ExternalLink,
  Linkedin,
  Github,
  Globe,
  Phone,
  GraduationCap,
} from 'lucide-react';
import {
  DocumentIngestionService,
  DocumentNormalizer,
  CandidateMemoryService,
  ChromeCandidateMemoryRepository,
  CandidateChunker,
  ChromeCandidateEmbeddingRepository,
  CandidateProfile,
  CandidateProfileValidator,
  PortStreamingCandidateProfileAI,
} from '@/features/candidate';
import {
  OLLAMA_STORAGE_KEY,
  DEFAULT_OLLAMA_CONFIG,
  OllamaConfig,
} from '@/features/ai-integration';

const CANDIDATE_ID = 'candidate_default';

interface CandidateViewProps {
  config?: OllamaConfig;
}

export const CandidateView: React.FC<CandidateViewProps> = ({ config: propConfig }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);

  const memoryService = React.useMemo(
    () => new CandidateMemoryService(new ChromeCandidateMemoryRepository()),
    [],
  );
  const embeddingRepo = React.useMemo(
    () => new ChromeCandidateEmbeddingRepository(),
    [],
  );

  // Load saved profile and listen to background extraction changes
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const saved = await memoryService.getCurrentProfile(CANDIDATE_ID);
        if (saved) {
          setProfile(saved);
        }

        // Check if there is an active background extraction in progress
        const storage = chrome.storage?.local;
        if (storage) {
          const res = await storage.get('candidate:extraction_status');
          const extStatus = res['candidate:extraction_status'];
          if (extStatus?.status === 'streaming') {
            setIsProcessing(true);
            setStatusMessage(`AI analyzing resume in background... (${extStatus.tokens || 0} tokens)`);
          }
        }
      } catch (err) {
        console.warn('Failed to load candidate profile:', err);
      }
    };
    loadProfile();

    // Listen to real-time changes in chrome.storage.local
    const handleStorageChange = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName !== 'local') return;

      const profileKey = `candidate:current_profile:${CANDIDATE_ID}`;
      if (changes[profileKey]?.newValue) {
        setProfile(changes[profileKey].newValue);
        setIsProcessing(false);
        setStatusMessage(null);
      }

      if (changes['candidate:extraction_status']?.newValue) {
        const extStatus = changes['candidate:extraction_status'].newValue;
        if (extStatus.status === 'streaming') {
          setIsProcessing(true);
          setStatusMessage(`AI analyzing resume in background... (${extStatus.tokens || 0} tokens)`);
        } else if (extStatus.status === 'completed') {
          setIsProcessing(false);
          setStatusMessage(null);
        }
      }
    };

    chrome.storage?.onChanged?.addListener(handleStorageChange);
    return () => {
      chrome.storage?.onChanged?.removeListener(handleStorageChange);
    };
  }, [memoryService]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);
    setIsProcessing(true);
    setStatusMessage('Reading resume document...');

    try {
      const buffer = await uploadedFile.arrayBuffer();
      const ingestion = new DocumentIngestionService();

      const candidateDoc = await ingestion.ingest({
        candidateId: CANDIDATE_ID,
        file: buffer,
        fileName: uploadedFile.name,
        mimeType: uploadedFile.type,
      });

      setStatusMessage('Extracting document blocks...');
      let extracted;
      if (uploadedFile.name.endsWith('.pdf') || uploadedFile.type === 'application/pdf') {
        const { PdfExtractor } = await import('@/features/candidate/extraction/PdfExtractor');
        const pdfExtractor = new PdfExtractor();
        extracted = await pdfExtractor.extract(buffer, candidateDoc.id);
      } else {
        const { DocxExtractor } = await import('@/features/candidate/extraction/DocxExtractor');
        const docxExtractor = new DocxExtractor();
        extracted = await docxExtractor.extract(buffer, candidateDoc.id);
      }

      setStatusMessage('Normalizing sections...');
      const normalizer = new DocumentNormalizer();
      const normalized = normalizer.normalize(extracted);

      // Port-Streamed LLM Candidate Profile Extraction via Background Service Worker
      setStatusMessage('AI extracting identity, skills, experience & links...');
      let extractedCandidateProfile: CandidateProfile;

      try {
        // Read active Ollama config from props or Chrome storage
        let model = propConfig?.model || DEFAULT_OLLAMA_CONFIG.model;
        if (!propConfig?.model) {
          const storage = chrome.storage?.local;
          if (storage) {
            const res = await storage.get(OLLAMA_STORAGE_KEY);
            const cfg = res[OLLAMA_STORAGE_KEY] as OllamaConfig | undefined;
            if (cfg?.model) {
              model = cfg.model;
            }
          }
        }

        const ai = new PortStreamingCandidateProfileAI(model);
        const rawProfile = await ai.extractCandidateProfile(normalized, (progressText) => {
          const tokenCount = progressText.length;
          setStatusMessage(`AI analyzing resume... (${Math.round(tokenCount / 4)} tokens)`);
        });

        const validator = new CandidateProfileValidator();
        extractedCandidateProfile = validator.validate(rawProfile);
        setUploadError(null);
      } catch (aiErr) {
        const errorMsg = aiErr instanceof Error ? aiErr.message : 'AI parsing failed';
        console.error('Candidate extraction failed:', aiErr);
        setUploadError(`Resume AI extraction failed: ${errorMsg}`);
        setIsProcessing(false);
        return;
      }

      // Persist to storage
      setStatusMessage('Saving candidate profile & memory chunks...');
      await memoryService.saveProfile(extractedCandidateProfile);
      setProfile(extractedCandidateProfile);

      const chunker = new CandidateChunker();
      const chunks = chunker.chunk(extractedCandidateProfile);
      await embeddingRepo.saveChunks(chunks);

      setStatusMessage(null);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Extraction failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClearResume = async () => {
    const storage = chrome.storage?.local;
    if (storage) {
      await storage.remove([
        `candidate:current_profile:${CANDIDATE_ID}`,
        'candidate:last_extracted',
      ]);
    }
    setFile(null);
    setProfile(null);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white">
      {/* Subheader */}
      <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
        <div className="flex items-center gap-1.5">
          <User className="h-3.5 w-3.5 text-slate-700" />
          <span className="text-xs font-semibold text-slate-900">Candidate Profile</span>
        </div>
        <Badge
          variant="outline"
          className={`h-4 px-1.5 text-[9.5px] font-semibold ${
            profile
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'border-slate-200 text-slate-600 bg-white'
          }`}
        >
          {profile ? 'Profile Loaded' : 'No Resume'}
        </Badge>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Upload Dropzone */}
        <div className="border-2 border-dashed border-slate-200 hover:border-slate-300 rounded-xl p-4 text-center transition-colors bg-slate-50/40 relative">
          <input
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileUpload}
            disabled={isProcessing}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />

          <div className="flex flex-col items-center justify-center space-y-1.5 pointer-events-none">
            <div className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
              <UploadCloud className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800">
                {file ? file.name : profile?.identity.name ? `${profile.identity.name} (Active)` : 'Upload your Resume'}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Supports PDF or DOCX (Max 10MB)
              </p>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {uploadError && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200/80 text-red-700 text-xs flex items-start justify-between gap-2 shadow-xs">
            <span>{uploadError}</span>
            <button
              className="text-red-400 hover:text-red-700 text-sm leading-none font-bold cursor-pointer"
              onClick={() => setUploadError(null)}
            >
              ×
            </button>
          </div>
        )}

        {/* Processing State */}
        {isProcessing && (
          <div className="p-2.5 rounded-lg bg-blue-50/60 border border-blue-100 text-blue-700 text-xs flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-blue-500 animate-ping" />
            <span className="font-medium text-[11px]">{statusMessage}</span>
          </div>
        )}

        {/* Rich Candidate Profile Card */}
        {profile && (
          <div className="space-y-2.5 animate-in fade-in duration-200">
            {/* Identity Card */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 bg-gradient-to-b from-slate-50 to-white shadow-2xs space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 leading-tight">
                    {profile.identity.name || 'Candidate'}
                  </h3>
                  {profile.identity.location && (
                    <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-0.5">
                      <MapPin className="h-2.5 w-2.5 text-slate-400" />
                      <span>{profile.identity.location}</span>
                    </div>
                  )}
                </div>

                <Badge
                  variant="outline"
                  className="h-4 px-1.5 text-[8.5px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-200"
                >
                  Ready for Match
                </Badge>
              </div>

              {/* Contact & Links Bar */}
              <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100 text-[10px] text-slate-600">
                {profile.identity.email && (
                  <div className="flex items-center gap-1">
                    <Mail className="h-3 w-3 text-slate-400" />
                    <span>{profile.identity.email}</span>
                  </div>
                )}
                {profile.identity.phone && (
                  <div className="flex items-center gap-1">
                    <Phone className="h-3 w-3 text-slate-400" />
                    <span>{profile.identity.phone}</span>
                  </div>
                )}
              </div>

              {/* Verified Links */}
              {profile.identity.links.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {profile.identity.links.map((link, idx) => (
                    <a
                      key={idx}
                      href={link.url.startsWith('http') ? link.url : `https://${link.url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[9.5px] text-slate-700 hover:text-black transition-colors"
                    >
                      {link.type === 'linkedin' && <Linkedin className="h-2.5 w-2.5 text-[#0A66C2]" />}
                      {link.type === 'github' && <Github className="h-2.5 w-2.5" />}
                      {link.type === 'portfolio' && <Globe className="h-2.5 w-2.5 text-slate-500" />}
                      {link.type === 'other' && <ExternalLink className="h-2.5 w-2.5 text-slate-400" />}
                      <span className="capitalize">{link.type}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Skills Badges */}
            {profile.skills.length > 0 && (
              <div className="p-3 rounded-lg border border-slate-200/80 bg-white space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Code2 className="h-3.5 w-3.5 text-black" />
                  <span>Extracted Skills ({profile.skills.length})</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {profile.skills.map((skill) => (
                    <Badge
                      key={skill.id}
                      variant="outline"
                      className="text-[9.5px] px-1.5 py-0 h-4 bg-slate-50 text-slate-700 border-slate-200"
                    >
                      {skill.name}
                      {skill.yearsOfExperience ? ` • ${skill.yearsOfExperience}y` : ''}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Experience Summary */}
            {profile.experience.length > 0 && (
              <div className="p-3 rounded-lg border border-slate-200/80 bg-white space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Briefcase className="h-3.5 w-3.5 text-black" />
                  <span>Work Experience ({profile.experience.length})</span>
                </div>
                <div className="space-y-2">
                  {profile.experience.map((exp) => (
                    <div
                      key={exp.id}
                      className="p-2 rounded-md border border-slate-100 bg-slate-50/50 space-y-1 text-[10.5px]"
                    >
                      <div className="flex items-start justify-between">
                        <span className="font-semibold text-slate-800">{exp.title}</span>
                        <span className="text-[9.5px] text-slate-400">
                          {exp.startDate} - {exp.endDate || 'Present'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium">{exp.company}</p>
                      {exp.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {exp.technologies.map((t, idx) => (
                            <span
                              key={idx}
                              className="text-[8.5px] bg-white border border-slate-200 px-1 rounded text-slate-600"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education Summary */}
            {profile.education && profile.education.length > 0 && (
              <div className="p-3 rounded-lg border border-slate-200/80 bg-white space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <GraduationCap className="h-3.5 w-3.5 text-black" />
                  <span>Education ({profile.education.length})</span>
                </div>
                <div className="space-y-1.5">
                  {profile.education.map((edu) => (
                    <div
                      key={edu.id}
                      className="p-2 rounded-md border border-slate-100 bg-slate-50/50 space-y-0.5 text-[10.5px]"
                    >
                      <div className="flex items-start justify-between">
                        <span className="font-semibold text-slate-800">
                          {edu.degree || 'Bachelor of Technology (B.Tech)'}
                          {edu.field && edu.field.toLowerCase() !== 'field' ? ` in ${edu.field}` : ''}
                        </span>
                        {edu.endDate && (
                          <span className="text-[9.5px] text-slate-400">{edu.endDate}</span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium">{edu.institution}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Clear Profile Button */}
            <div className="pt-1 flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearResume}
                className="h-6 px-2 text-[10px] text-red-600 hover:text-red-700 hover:bg-red-50 font-medium cursor-pointer"
              >
                <Trash2 className="h-2.5 w-2.5 mr-1" />
                Remove Resume
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

