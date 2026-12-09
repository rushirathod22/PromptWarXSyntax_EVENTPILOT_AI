import React, { useState } from 'react';
import { X, Copy, Check, FileCode2 } from 'lucide-react';
import {
  MASTERMIND_SYSTEM_PROMPT,
  WORKHORSE_SYSTEM_PROMPT,
  DEVILS_ADVOCATE_SYSTEM_PROMPT,
} from '../../services/prompts';

interface PromptDocsModalProps {
  open: boolean;
  onClose: () => void;
}

const TABS = [
  { id: 'mastermind', label: 'Mastermind Prompt', color: 'text-violet-400', content: MASTERMIND_SYSTEM_PROMPT },
  { id: 'workhorse', label: 'Workhorse Prompt', color: 'text-blue-400', content: WORKHORSE_SYSTEM_PROMPT },
  { id: 'devils_advocate', label: "Devil's Advocate Prompt", color: 'text-amber-400', content: DEVILS_ADVOCATE_SYSTEM_PROMPT },
] as const;

export const PromptDocsModal: React.FC<PromptDocsModalProps> = ({ open, onClose }) => {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['id']>('mastermind');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const current = TABS.find((t) => t.id === activeTab)!;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(current.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="glass-elevated flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700/50 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FileCode2 className="h-5 w-5 text-violet-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Agent Prompt Architecture (Judge Inspection)
              </h2>
              <p className="text-xs text-slate-400">
                Actual system instructions & structured JSON contracts used by EventPilot AI
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close prompt documentation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-slate-700/50 bg-[#101525] px-6 py-2.5">
          <div className="flex gap-2">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === tab.id
                    ? 'bg-slate-800 text-slate-100 ring-1 ring-slate-600'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <span className={activeTab === tab.id ? tab.color : ''}>{tab.label}</span>
              </button>
            ))}
          </div>
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Prompt'}
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <pre className="whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#080B14] p-4 font-mono text-xs leading-relaxed text-slate-300">
            {current.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
