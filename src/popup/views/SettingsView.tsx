import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Settings,
  Server,
  Trash2,
  Check,
  Database,
} from 'lucide-react';
import {
  DEFAULT_OLLAMA_CONFIG,
  OllamaConfig,
  clearAllJobSessions,
  getJobSessionCount,
} from '@/features/ai-integration';

interface SettingsViewProps {
  config: OllamaConfig;
  onSaveConfig: (cfg: OllamaConfig) => void;
  onClearMemory: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  config,
  onSaveConfig,
  onClearMemory,
}) => {
  const [baseUrl, setBaseUrl] = useState(config.baseUrl || DEFAULT_OLLAMA_CONFIG.baseUrl);
  const [model, setModel] = useState(config.model || DEFAULT_OLLAMA_CONFIG.model);
  const [apiKey, setApiKey] = useState(config.apiKey || '');
  const [saved, setSaved] = useState(false);
  const [memoryCleared, setMemoryCleared] = useState(false);
  const [sessionCount, setSessionCount] = useState<number>(0);

  useEffect(() => {
    getJobSessionCount().then(setSessionCount);
  }, []);

  const handleSave = () => {
    onSaveConfig({
      baseUrl: baseUrl.trim() || DEFAULT_OLLAMA_CONFIG.baseUrl,
      model: model.trim() || DEFAULT_OLLAMA_CONFIG.model,
      apiKey: apiKey.trim(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClearMemory = async () => {
    await clearAllJobSessions();
    setSessionCount(0);
    onClearMemory();
    setMemoryCleared(true);
    setTimeout(() => setMemoryCleared(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white">
      {/* Subheader */}
      <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
        <div className="flex items-center gap-1.5">
          <Settings className="h-3.5 w-3.5 text-slate-700" />
          <span className="text-xs font-semibold text-slate-900">Preferences</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* Ollama Server Settings */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <Server className="h-3.5 w-3.5 text-black" />
            <span>Ollama / Cloud Configuration</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600">
              Host Endpoint URL
            </label>
            <Input
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="http://localhost:11434 or https://ollama.com"
              className="h-8 text-xs font-mono bg-slate-50/70 border-slate-200 focus-visible:ring-black"
            />
            <p className="text-[10px] text-slate-400">
              Local: <code className="text-slate-600">http://localhost:11434</code> • Cloud: <code className="text-slate-600">https://api.ollama.com</code>
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600">
              API Key (Optional for Cloud)
            </label>
            <Input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Bearer token or API Key"
              className="h-8 text-xs font-mono bg-slate-50/70 border-slate-200 focus-visible:ring-black"
            />
            <p className="text-[10px] text-slate-400">
              Leave empty for local Ollama without auth
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600">
              Model Name
            </label>
            <Input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="qwen3:8b"
              className="h-8 text-xs font-mono bg-slate-50/70 border-slate-200 focus-visible:ring-black"
            />
            <p className="text-[10px] text-slate-400">
              e.g. qwen3:8b, llama3.1:8b, mistral, gemma2
            </p>
          </div>

          <Button
            onClick={handleSave}
            size="sm"
            className="w-full h-8 text-xs font-semibold bg-black hover:bg-slate-800 text-white cursor-pointer shadow-xs"
          >
            {saved ? (
              <div className="flex items-center gap-1.5 text-emerald-300">
                <Check className="h-3.5 w-3.5" />
                <span>Saved Settings</span>
              </div>
            ) : (
              <span>Save Configuration</span>
            )}
          </Button>
        </div>

        <div className="h-px bg-slate-100 my-3" />

        {/* Memory Management */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Database className="h-3.5 w-3.5 text-black" />
              <span>Session Memory</span>
            </div>
            <Badge
              variant="outline"
              className="h-4.5 px-1.5 text-[9.5px] border-slate-200 text-slate-600 bg-slate-50"
            >
              {sessionCount} Cached {sessionCount === 1 ? 'Job' : 'Jobs'}
            </Badge>
          </div>

          <p className="text-[10.5px] text-slate-500 leading-relaxed">
            Per-tab job extractions are stored in browser session RAM. They auto-wipe when Chrome is closed.
          </p>

          <Button
            variant="outline"
            size="sm"
            onClick={handleClearMemory}
            disabled={sessionCount === 0}
            className="w-full h-8 text-xs font-medium border-slate-200 text-red-600 hover:text-red-700 hover:bg-red-50 cursor-pointer"
          >
            {memoryCleared ? (
              <div className="flex items-center gap-1 text-emerald-600 font-medium">
                <Check className="h-3.5 w-3.5" />
                <span>Memory Cleared</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-1.5">
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                <span>Clear All Cached Jobs</span>
              </div>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
