import type { NormalizedDocument } from "../normalization/normalization.types";
import type { CandidateProfileAI } from "./CandidateProfileExtractor";
import { CANDIDATE_PROFILE_EXTRACTION_SYSTEM_PROMPT } from "./OllamaCandidateProfileAI";
import { CANDIDATE_PROFILE_FUSION_PROMPT, buildProfileFusionUserPrompt } from "./prompts/FusionPrompt";

export class PortStreamingCandidateProfileAI implements CandidateProfileAI {
  constructor(
    private readonly model: string = "qwen3:8b",
  ) {}

  async extractCandidateProfile(
    document: NormalizedDocument,
    onProgress?: (text: string) => void,
    candidateId: string = "candidate_default",
  ): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const port = chrome.runtime.connect({ name: "ollama-stream" });
      const requestId = crypto.randomUUID();
      let fullContent = "";

      const timeoutId = setTimeout(() => {
        try {
          port.disconnect();
        } catch {}
        reject(new Error("Candidate extraction timed out after 60s"));
      }, 60000);

      port.onMessage.addListener((message) => {
        if (message.requestId !== requestId) return;

        if (message.type === "stream:chunk") {
          const chunk = message.chunk?.message?.content || "";
          fullContent += chunk;
          onProgress?.(fullContent);
        } else if (message.type === "stream:complete") {
          clearTimeout(timeoutId);
          try {
            port.disconnect();
          } catch {}

          try {
            // Clean markdown code blocks if Ollama included them
            const clean = fullContent.replace(/```json\n?|\n?```/g, "").trim();
            const parsed = JSON.parse(clean);
            resolve(parsed);
          } catch {
            // Try extracting the first valid JSON block
            const match = fullContent.match(/\{[\s\S]*\}/);
            if (match) {
              try {
                resolve(JSON.parse(match[0]));
                return;
              } catch {}
            }
            reject(new Error("Failed to parse JSON response from Ollama"));
          }
        } else if (message.type === "stream:error") {
          clearTimeout(timeoutId);
          try {
            port.disconnect();
          } catch {}
          reject(new Error(message.error || "Ollama extraction failed"));
        }
      });

      // Send extraction request through port stream to background service worker
      port.postMessage({
        type: "stream:start",
        requestId,
        payload: {
          model: this.model,
          candidateId,
          messages: [
            { role: "system", content: CANDIDATE_PROFILE_EXTRACTION_SYSTEM_PROMPT },
            { role: "user", content: `Resume Text:\n${document.plainText.slice(0, 15000)}` },
          ],
          format: "json",
          options: {
            temperature: 0.1,
          },
        },
      });
    });
  }

  /**
   * Invokes Ollama to intelligently fuse multiple candidate profiles into a single comprehensive Master Profile.
   */
  async fuseCandidateProfiles(
    profiles: Array<{ fileName?: string; profile: any }>,
    onProgress?: (text: string) => void,
    candidateId: string = "candidate_default",
  ): Promise<unknown> {

    return new Promise((resolve, reject) => {
      const port = chrome.runtime.connect({ name: "ollama-stream" });
      const requestId = crypto.randomUUID();
      let fullContent = "";

      const timeoutId = setTimeout(() => {
        try {
          port.disconnect();
        } catch {}
        reject(new Error("Candidate profile fusion timed out after 90s"));
      }, 90000);

      port.onMessage.addListener((message) => {
        if (message.requestId !== requestId) return;

        if (message.type === "stream:chunk") {
          const chunk = message.chunk?.message?.content || "";
          fullContent += chunk;
          onProgress?.(fullContent);
        } else if (message.type === "stream:complete") {
          clearTimeout(timeoutId);
          try {
            port.disconnect();
          } catch {}

          try {
            const clean = fullContent.replace(/```json\n?|\n?```/g, "").trim();
            const parsed = JSON.parse(clean);
            resolve(parsed);
          } catch {
            const match = fullContent.match(/\{[\s\S]*\}/);
            if (match) {
              try {
                resolve(JSON.parse(match[0]));
                return;
              } catch {}
            }
            reject(new Error("Failed to parse JSON fusion response from Ollama"));
          }
        } else if (message.type === "stream:error") {
          clearTimeout(timeoutId);
          try {
            port.disconnect();
          } catch {}
          reject(new Error(message.error || "Ollama profile fusion failed"));
        }
      });

      const userPrompt = buildProfileFusionUserPrompt(profiles);

      port.postMessage({
        type: "stream:start",
        requestId,
        payload: {
          model: this.model,
          candidateId,
          messages: [
            { role: "system", content: CANDIDATE_PROFILE_FUSION_PROMPT },
            { role: "user", content: userPrompt },
          ],
          format: "json",
          options: {
            temperature: 0.1,
          },
        },
      });
    });
  }
}

