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
  { id: 'mastermind', label: 'Mastermind', badge: 'bg-[#EEF2FF] text-[#6366F1]', content: MASTERMIND_SYSTEM_PROMPT },
  { id: 'workhorse', label: 'Workhorse', badge: 'bg-[#E0F2FE] text-[#0369A1]', content: WORKHORSE_SYSTEM_PROMPT },
  { id: 'devils_advocate', label: "Devil's Advocate", badge: 'bg-[#FFF5DF] text-[#AD761D]', content: DEVILS_ADVOCATE_SYSTEM_PROMPT },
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prompt-docs-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]">
              <FileCode2 className="h-5 w-5" />
            </div>
            <div>
              <h2 id="prompt-docs-title" className="text-base font-bold text-[#0F172A]">
                Agent Prompt Architecture
              </h2>
              <p className="text-xs text-[#475569]">
                System instructions & structured JSON contracts used by the three AI specialists
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-[#475569] transition hover:bg-[#EFF6FF] hover:text-[#0F172A]"
            aria-label="Close prompt documentation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F6FAFF] px-6 py-3">
          <div className="flex gap-2">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? `${tab.badge} ring-1 ring-inset ring-black/5`
                    : 'text-[#475569] hover:bg-white hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#0284C7]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#218653]" /> : <Copy className="h-3.5 w-3.5 text-[#0284C7]" />}
            {copied ? 'Copied' : 'Copy Prompt'}
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <pre className="whitespace-pre-wrap rounded-2xl border border-[#E2E8F0] bg-[#F6FAFF] p-5 font-mono text-xs leading-relaxed text-[#0F172A]">
            {current.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
