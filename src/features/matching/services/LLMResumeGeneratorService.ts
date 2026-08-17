import { CandidateProfile, CandidateProfileSerializer } from '@/features/candidate';
import { RESUME_GENERATION_PROMPT } from '../llm/ResumeGenerationPrompt';
import { CandidateEvidenceStore } from './CandidateEvidenceStore';
import { ResumeEvidenceValidator } from './ResumeEvidenceValidator';

const MAX_REGENERATION_ATTEMPTS = 2;

export class LLMResumeGeneratorService {
  private model: string;

  constructor(model: string = 'gpt-oss:20b-cloud') {
    this.model = model;
  }

  public async generateTailoredResume(
    candidate: CandidateProfile,
    jobText: string,
    onProgress?: (text: string) => void
  ): Promise<string> {
    const candidateText = CandidateProfileSerializer.serialize(candidate);
    const snapshot = CandidateEvidenceStore.createSnapshot(candidate);

    let attempts = 0;
    let lastGeneratedMarkdown = '';

    while (attempts < MAX_REGENERATION_ATTEMPTS) {
      attempts++;

      const userPrompt = `
=== TARGET JOB DESCRIPTION ===
${jobText.trim()}

=== CANDIDATE PROFILE & EVIDENCE ===
${candidateText.trim()}

Generate the full, complete ATS-tailored professional resume in clean Markdown according to the instructions.
`;

      lastGeneratedMarkdown = await this.streamResume(userPrompt, onProgress);

      // Validate claims against candidate evidence store
      const validation = ResumeEvidenceValidator.validateMarkdownResume(
        lastGeneratedMarkdown,
        snapshot.evidenceAtoms
      );

      if (validation.valid || attempts >= MAX_REGENERATION_ATTEMPTS) {
        return lastGeneratedMarkdown;
      }

      console.warn(
        `Resume generation attempt ${attempts} contained unsupported claims: ${validation.unsupportedClaims.map((c) => c.text).join(', ')}. Retrying...`
      );
    }

    return lastGeneratedMarkdown;
  }

  private async streamResume(
    userPrompt: string,
    onProgress?: (text: string) => void
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const port = chrome.runtime.connect({ name: 'ollama-stream' });
      const requestId = `resume-gen-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      let fullOutput = '';

      const timeoutId = setTimeout(() => {
        try { port.disconnect(); } catch {}
        reject(new Error('Resume generation stream timed out (90s limit).'));
      }, 90000);

      port.onMessage.addListener((message: any) => {
        if (message.requestId !== requestId) return;

        if (message.type === 'stream:chunk') {
          const chunkText = message.chunk?.message?.content || '';
          fullOutput += chunkText;
          if (onProgress) {
            onProgress(fullOutput);
          }
        } else if (message.type === 'stream:complete') {
          clearTimeout(timeoutId);
          try { port.disconnect(); } catch {}
          resolve(fullOutput.trim());
        } else if (message.type === 'stream:error') {
          clearTimeout(timeoutId);
          try { port.disconnect(); } catch {}
          reject(new Error(message.error || 'Resume generation error'));
        }
      });

      port.postMessage({
        type: 'stream:start',
        requestId,
        payload: {
          model: this.model,
          messages: [
            { role: 'system', content: RESUME_GENERATION_PROMPT },
            { role: 'user', content: userPrompt },
          ],
          format: 'text',
          options: { temperature: 0.2 },
        },
      });
    });
  }
}
