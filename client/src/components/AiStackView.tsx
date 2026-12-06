import React from 'react';
import { Bot, CheckCircle2, Code2, Cpu, Layers, Sparkles } from 'lucide-react';
import type { HealthInfo } from '../types';

export const AiStackView: React.FC<{ health: HealthInfo | null }> = ({ health }) => {
  const cards = [
    {
      title: 'Gemini 4 Interactions API (@google/genai)',
      badge: health?.geminiConfigured ? 'LIVE API CONNECTED' : 'DETERMINISTIC FALLBACK ACTIVE',
      desc: 'Structured JSON schema extraction (gemini-4-hydrogen) and stateful multi-turn invoice audit Q&A via previous_interaction_id (gemini-4-neon).',
      cmd: 'ai.interactions.create({ model: "gemini-4-hydrogen", response_format: ... })',
      icon: Sparkles,
    },
    {
      title: 'Firebase Genkit Typed Flows',
      badge: '3 FLOWS REGISTERED',
      desc: 'TypeScript flows (extractInvoiceFlow, auditInvoiceRiskFlow, approvalPolicyRouterFlow) with Zod schemas and local Genkit Dev UI inspection.',
      cmd: 'npm run genkit:dev',
      icon: Layers,
    },
    {
      title: 'Google ADK Multi-Agent Orchestrator',
      badge: 'PYTHON SIDECAR (ai-agents/)',
      desc: 'Agent Development Kit workflow pairing Gemini 4 reasoning with deterministic Python math-verification and policy-tier tools.',
      cmd: 'cd ai-agents && uv run adk web',
      icon: Bot,
    },
    {
      title: 'LangExtract Grounded Provenance',
      badge: 'SOURCE-SPAN GROUNDED',
      desc: 'Extracts line items and invoice headers mapped directly back to verbatim character offsets in the source document.',
      cmd: 'cd ai-agents && uv run python -m clearithm_agents.extractor',
      icon: Code2,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#e3e8ee] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-[#0d253d]">
              Google AI Developer Tools Integration
            </h1>
            <p className="mt-1 text-xs text-[#64748d]">
              Built exclusively on current-generation Google AI SDKs: @google/genai Interactions
              API, Genkit, Google ADK, and LangExtract.
            </p>
          </div>
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
              health?.geminiConfigured
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {health?.geminiConfigured ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Cpu className="h-3.5 w-3.5" />
            )}
            {health?.geminiConfigured
              ? `Live Gemini (${health.geminiModel})`
              : 'Zero-Key Local Deterministic Mode'}
          </div>
        </div>
        {!health?.geminiConfigured && (
          <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-[#273951]">
            <strong className="text-[#0d253d]">Optional Live Gemini 4 Activation:</strong> Copy{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono">.env.example</code> to{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono">.env</code> and set{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono">GEMINI_API_KEY</code> to
            upgrade extraction & Copilot Q&A from local deterministic heuristics to live{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono">gemini-4-hydrogen</code> /{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono">gemini-4-neon</code>.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="rounded-xl border border-[#e3e8ee] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[#533afd]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-semibold text-[#0d253d]">{card.title}</h2>
                </div>
                <span className="rounded-md bg-[#f6f9fc] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#533afd]">
                  {card.badge}
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#64748d]">{card.desc}</p>
              <pre className="mt-3 overflow-x-auto rounded-lg border border-[#e3e8ee] bg-[#f6f9fc] px-3 py-2 font-mono text-[11px] text-[#0d253d]">
                {card.cmd}
              </pre>
            </div>
          );
        })}
      </div>
    </div>
  );
};
