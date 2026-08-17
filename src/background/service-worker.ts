import {
  type OllamaChatRequest,
  DEFAULT_OLLAMA_CONFIG,
  OLLAMA_STORAGE_KEY,
  type OllamaConfig,
  normalizeJobUrl,
  createLangChainChatOllama,
} from "../features/ai-integration";
import { SystemMessage, HumanMessage, AIMessage } from "@langchain/core/messages";
import { ResumeFileNameSanitizer } from "../features/matching/utils/ResumeFileNameSanitizer";
import { RESUME_GENERATION_PROMPT } from "../features/matching/llm/ResumeGenerationPrompt";
import { CandidateProfileSerializer } from "../features/candidate/profile/CandidateProfileSerializer";

interface ActiveStream {
  controller: AbortController;
  port: chrome.runtime.Port | null;
  accumulatedText: string;
  matchUrl?: string;
  candidateId?: string;
  tabUrl?: string;
}

const activeStreams = new Map<string, ActiveStream>();

async function getOllamaConfig(): Promise<OllamaConfig> {
  const result = await chrome.storage.local.get(OLLAMA_STORAGE_KEY);
  return (result[OLLAMA_STORAGE_KEY] as OllamaConfig | undefined) ?? DEFAULT_OLLAMA_CONFIG;
}

chrome.runtime.onConnect.addListener(
  (port) => {
    if (
      port.name !== "ollama-stream"
    ) {
      return;
    }

    port.onMessage.addListener(
      async (message) => {
        if (
          message.type ===
          "stream:start"
        ) {
          await handleStart(
            port,
            message.requestId,
            message.payload,
          );

          return;
        }

        if (
          message.type ===
          "stream:cancel"
        ) {
          cancelStream(
            message.requestId,
          );
          return;
        }

        if (
          message.type ===
          "stream:reattach"
        ) {
          // Rebind freshly opened popup port to existing stream
          for (const [, stream] of activeStreams) {
            if (
              (message.matchUrl && stream.matchUrl === message.matchUrl) ||
              (message.tabUrl && stream.tabUrl === message.tabUrl) ||
              (message.candidateId && stream.candidateId === message.candidateId)
            ) {
              stream.port = port;
              // Send current accumulated content immediately to rehydrate UI
              try {
                port.postMessage({
                  type: "stream:chunk",
                  requestId: message.requestId,
                  chunk: {
                    model: "stream",
                    created_at: new Date().toISOString(),
                    message: {
                      role: "assistant",
                      content: stream.accumulatedText,
                    },
                    done: false,
                  },
                });
              } catch {}
            }
          }
        }
      },
    );

    port.onDisconnect.addListener(
      () => {
        // When popup closes, decouple the port reference so the stream continues in background
        for (const [, stream] of activeStreams) {
          if (stream.port === port) {
            stream.port = null;
          }
        }
      },
    );
  },
);

async function handleStart(
  port: chrome.runtime.Port,
  requestId: string,
  request: OllamaChatRequest & { tabUrl?: string; pageTitle?: string; candidateId?: string; matchUrl?: string },
) {
  const controller =
    new AbortController();

  const streamEntry: ActiveStream = {
    controller,
    port: port as chrome.runtime.Port | null,
    accumulatedText: "",
    tabUrl: request.tabUrl,
    matchUrl: request.matchUrl,
    candidateId: request.candidateId,
  };

  activeStreams.set(
    requestId,
    streamEntry,
  );

  let accumulatedText = "";

  try {
    const config = await getOllamaConfig();
    const chatModel = createLangChainChatOllama(config, {
      model: request.model,
      temperature: request.options?.temperature,
      format: request.format,
    });

    if (streamEntry.port) {
      try {
        streamEntry.port.postMessage({
          type: "stream:start",
          requestId,
        });
      } catch {}
    }

    // If this is a matching evaluation, record starting status
    if (request.matchUrl && chrome.storage?.local) {
      chrome.storage.local.set({
        [`match_status:${normalizeJobUrl(request.matchUrl)}`]: {
          status: 'evaluating',
          tokens: 0,
          timestamp: Date.now(),
        },
      }).catch(() => {});
    }

    // Convert request messages into standard LangChain BaseMessage instances
    const messages = (request.messages || []).map((m) => {
      if (m.role === "system") return new SystemMessage(m.content);
      if (m.role === "assistant") return new AIMessage(m.content);
      return new HumanMessage(m.content);
    });

    const stream = await chatModel.stream(messages, {
      signal: controller.signal,
    });

    for await (const chunk of stream) {
      if (controller.signal.aborted) {
        return;
      }

      const chunkContent = typeof chunk.content === "string" 
        ? chunk.content 
        : Array.isArray(chunk.content)
        ? chunk.content.map((c: any) => c.text || "").join("")
        : "";

      accumulatedText += chunkContent;
      streamEntry.accumulatedText = accumulatedText;

      // Persist live stream directly into local storage from worker (permanent memory)
      if (request.tabUrl && chrome.storage?.local) {
        const sessionKey = `job_copilot:${normalizeJobUrl(request.tabUrl)}`;
        chrome.storage.local.get(sessionKey).then((result) => {
          const existing = result[sessionKey];
          if (existing) {
            chrome.storage.local.set({
              [sessionKey]: {
                ...existing,
                output: accumulatedText,
                status: 'streaming',
                timestamp: Date.now(),
              },
            });
          }
        }).catch(() => {});
      }

      // Persist live candidate extraction status into storage
      if (request.candidateId && chrome.storage?.local) {
        chrome.storage.local.set({
          'candidate:extraction_status': {
            status: 'streaming',
            tokens: Math.round(accumulatedText.length / 4),
            timestamp: Date.now(),
          },
        }).catch(() => {});
      }

      // Persist live match evaluation status into storage
      if (request.matchUrl && chrome.storage?.local) {
        chrome.storage.local.set({
          [`match_status:${normalizeJobUrl(request.matchUrl)}`]: {
            status: 'evaluating',
            tokens: Math.round(accumulatedText.length / 4),
            timestamp: Date.now(),
          },
        }).catch(() => {});
      }

      if (streamEntry.port) {
        try {
          streamEntry.port.postMessage({
            type: "stream:chunk",
            requestId,
            chunk: {
              model: request.model || config.model,
              created_at: new Date().toISOString(),
              message: {
                role: "assistant",
                content: chunkContent,
              },
              done: false,
            },
          });
        } catch {
          // Port disconnected while streaming; detach
          streamEntry.port = null;
        }
      }
    }

    // Mark completed in local storage from worker for job analysis
    if (request.tabUrl && chrome.storage?.local) {
      const sessionKey = `job_copilot:${normalizeJobUrl(request.tabUrl)}`;
      chrome.storage.local.get(sessionKey).then((result) => {
        const existing = result[sessionKey];
        if (existing) {
          chrome.storage.local.set({
            [sessionKey]: {
              ...existing,
              output: accumulatedText,
              status: 'completed',
              timestamp: Date.now(),
            },
          });
        }
      }).catch(() => {});
    }

    // If this stream was a candidate resume extraction, save to chrome.storage.local in background
    if ((request as any).candidateId && chrome.storage?.local) {
      try {
        const clean = accumulatedText.replace(/```json\n?|\n?```/g, '').trim();
        let parsed: any;
        try {
          parsed = JSON.parse(clean);
        } catch {
          const match = clean.match(/\{[\s\S]*\}/);
          if (match) parsed = JSON.parse(match[0]);
        }
        if (parsed) {
          const candidateKey = `candidate:current_profile:${(request as any).candidateId}`;
          await chrome.storage.local.set({
            [candidateKey]: parsed,
            'candidate:last_extracted': Date.now(),
            'candidate:extraction_status': {
              status: 'completed',
              timestamp: Date.now(),
            },
          });
        }
      } catch (saveErr) {
        console.warn('[ServiceWorker] Failed to background-save candidate profile:', saveErr);
      }
    }

    // If this stream was a matching evaluation, save completed match to storage
    if (request.matchUrl && chrome.storage?.local) {
      try {
        const clean = accumulatedText.replace(/```json\n?|\n?```/g, '').trim();
        let parsed: any;
        try {
          parsed = JSON.parse(clean);
        } catch {
          const match = clean.match(/\{[\s\S]*\}/);
          if (match) parsed = JSON.parse(match[0]);
        }
        if (parsed) {
          const matchStoreKey = `job_copilot_match:${normalizeJobUrl(request.matchUrl)}`;
          await chrome.storage.local.set({
            [matchStoreKey]: parsed,
            [`match_status:${normalizeJobUrl(request.matchUrl)}`]: {
              status: 'completed',
              timestamp: Date.now(),
            },
          });

          // Trigger automated background resume generation if not already present
          generateBackgroundResume(request.matchUrl, parsed).catch((bgErr) => {
            console.warn('[ServiceWorker] Auto-resume generation error:', bgErr);
          });
        }
      } catch (matchSaveErr) {
        console.warn('[ServiceWorker] Failed to background-save match result:', matchSaveErr);
      }
    }

    if (
      !controller.signal.aborted && streamEntry.port
    ) {
      try {
        streamEntry.port.postMessage({
          type: "stream:complete",
          requestId,
        });
      } catch {}
    }
  } catch (error) {
    if (
      controller.signal.aborted
    ) {
      return;
    }

    if ((request as any).candidateId && chrome.storage?.local) {
      chrome.storage.local.remove('candidate:extraction_status').catch(() => {});
    }

    if (request.matchUrl && chrome.storage?.local) {
      chrome.storage.local.remove(`match_status:${normalizeJobUrl(request.matchUrl)}`).catch(() => {});
    }

    if (streamEntry.port) {
      try {
        streamEntry.port.postMessage({
          type: "stream:error",
          requestId,
          error:
            error instanceof Error
              ? error.message
              : "Ollama request failed",
        });
      } catch {}
    }
  } finally {
    activeStreams.delete(requestId);
  }
}

function cancelStream(requestId: string) {
  const stream = activeStreams.get(requestId);
  if (stream) {
    stream.controller.abort();
    activeStreams.delete(requestId);
  }
}

async function generateBackgroundResume(jobUrl: string, matchResult: any) {
  if (!chrome.storage?.local) return;

  const normalizedUrl = normalizeJobUrl(jobUrl);
  const resumeStorageKey = `job_copilot_resume:${normalizedUrl}`;
  const resumeStatusKey = `resume_status:${normalizedUrl}`;

  // Check if resume already generated
  const existing = await chrome.storage.local.get([resumeStorageKey, 'candidate:current_profile:candidate_default']);
  if (existing[resumeStorageKey]) return;

  const candidate = existing['candidate:current_profile:candidate_default'];
  if (!candidate) return;

  // Mark generating in storage
  await chrome.storage.local.set({
    [resumeStatusKey]: {
      status: 'generating',
      timestamp: Date.now(),
    },
  });

  try {
    const config = await getOllamaConfig();
    const chatModel = createLangChainChatOllama(config, {
      temperature: 0.2,
    });

    const candidateText = CandidateProfileSerializer.serialize(candidate);
    const candidateName = candidate?.identity?.name || 'Candidate';
    const jobTitle = matchResult?.jobTitle || 'Target Position';
    const company = matchResult?.company || '';

    const sanitizedFileName = ResumeFileNameSanitizer.sanitizeFileName(candidateName, jobTitle, company);

    const userPrompt = `
=== TARGET JOB DESCRIPTION ===
Job Title: ${jobTitle}
Company: ${company}
Requirements: ${JSON.stringify(matchResult?.requiredSkills || [])}

=== CANDIDATE PROFILE & EVIDENCE ===
${candidateText}

Generate the full, complete ATS-tailored professional resume in clean Markdown according to the instructions.
`;

    const response = await chatModel.invoke([
      new SystemMessage(RESUME_GENERATION_PROMPT),
      new HumanMessage(userPrompt),
    ]);

    const resumeMarkdown = typeof response.content === 'string'
      ? response.content
      : Array.isArray(response.content)
      ? response.content.map((c: any) => c.text || '').join('')
      : '';

    if (resumeMarkdown) {
      await chrome.storage.local.set({
        [resumeStorageKey]: {
          markdown: resumeMarkdown.trim(),
          fileName: sanitizedFileName,
          jobTitle,
          company,
          createdAt: new Date().toISOString(),
        },
        [resumeStatusKey]: {
          status: 'ready',
          timestamp: Date.now(),
        },
      });
    }
  } catch (err) {
    console.warn('[ServiceWorker] Background resume generation failed:', err);
    await chrome.storage.local.set({
      [resumeStatusKey]: {
        status: 'error',
        error: err instanceof Error ? err.message : 'Generation failed',
        timestamp: Date.now(),
      },
    });
  }
}