import React, { useState, useEffect } from "react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Trash2, Database } from "lucide-react";
import { useChromeStorage } from "@/hooks/useChromeStorage";
import {
  OLLAMA_STORAGE_KEY,
  DEFAULT_OLLAMA_CONFIG,
  OllamaConfig,
  clearAllJobSessions,
  getJobSessionCount,
} from "@/features/ai-integration";

interface CustomDrawerProps {
  trigger: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CustomDrawer({
  trigger,
  open,
  onOpenChange,
}: CustomDrawerProps) {
  const { value: config, setValue, remove, loading } = useChromeStorage<OllamaConfig>(
    OLLAMA_STORAGE_KEY,
    { defaultValue: DEFAULT_OLLAMA_CONFIG }
  );

  const [baseUrl, setBaseUrl] = useState(config.baseUrl);
  const [model, setModel] = useState(config.model);
  const [saved, setSaved] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    setBaseUrl(config.baseUrl);
    setModel(config.model);
  }, [config]);

  useEffect(() => {
    getJobSessionCount().then(setSessionCount);
  }, [open]);

  const handleSave = async () => {
    await setValue({
      baseUrl: baseUrl.trim() || DEFAULT_OLLAMA_CONFIG.baseUrl,
      model: model.trim() || DEFAULT_OLLAMA_CONFIG.model,
      temperature: config.temperature ?? 0.1,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = async () => {
    await remove();
    setBaseUrl(DEFAULT_OLLAMA_CONFIG.baseUrl);
    setModel(DEFAULT_OLLAMA_CONFIG.model);
  };

  const handleClearMemory = async () => {
    await clearAllJobSessions();
    setSessionCount(0);
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  return (
    <Drawer swipeDirection="right" open={open} onOpenChange={onOpenChange}>
      <DrawerTrigger
        render={(props) => (
          React.isValidElement(trigger)
            ? React.cloneElement(trigger as React.ReactElement<any>, props)
            : <button {...props}>{trigger}</button>
        )}
      />
      <DrawerContent className="w-[300px] h-full flex flex-col justify-between bg-white text-slate-900">
        <div>
          <DrawerHeader className="pb-3 border-b border-slate-100">
            <DrawerTitle className="text-sm font-bold text-black">Settings</DrawerTitle>
            <DrawerDescription className="text-xs text-slate-400">
              Configure Ollama & session cache
            </DrawerDescription>
          </DrawerHeader>

          <div className="p-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Ollama Host URL
              </label>
              <Input
                type="text"
                placeholder="http://localhost:11434"
                value={baseUrl}
                disabled={loading}
                onChange={(e) => setBaseUrl(e.target.value)}
                className="h-8 text-xs font-mono border-slate-200"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Model Name
              </label>
              <Input
                type="text"
                placeholder="qwen3:8b"
                value={model}
                disabled={loading}
                onChange={(e) => setModel(e.target.value)}
                className="h-8 text-xs font-mono border-slate-200"
              />
            </div>

            <div className="pt-1 flex items-center gap-2">
              <Button
                size="sm"
                className="flex-1 h-8 text-xs bg-black hover:bg-slate-800 text-white font-medium shadow-xs cursor-pointer"
                onClick={handleSave}
                disabled={loading}
              >
                {saved ? "Saved ✓" : "Save"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                onClick={handleReset}
                disabled={loading}
              >
                Reset
              </Button>
            </div>

            <Separator className="bg-slate-100 my-2" />

            {/* Session Memory Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <Database className="h-3.5 w-3.5 text-slate-400" />
                  <span>Session Memory</span>
                </div>
                <Badge
                  variant="outline"
                  className="h-4.5 px-1.5 text-[9.5px] bg-slate-50 border-slate-200 text-slate-600 font-normal"
                >
                  {sessionCount} {sessionCount === 1 ? 'Job' : 'Jobs'}
                </Badge>
              </div>
              <p className="text-[10px] text-slate-400 leading-tight">
                Analyses are saved per tab in memory and auto-clear when the browser closes.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="w-full h-8 text-xs font-medium text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer flex items-center justify-center gap-1.5"
                onClick={handleClearMemory}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {cleared ? "Memory Cleared ✓" : "Clear Memory"}
              </Button>
            </div>
          </div>
        </div>

        <DrawerFooter className="border-t border-slate-100 pt-3">
          <DrawerClose
            render={(props) => (
              <Button {...props} variant="outline" className="w-full h-8 text-xs border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer">
                Close
              </Button>
            )}
          />
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}