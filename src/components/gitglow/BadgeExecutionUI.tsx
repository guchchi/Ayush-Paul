import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  Play,
  RotateCcw,
  Trophy,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { EASING } from '../../lib/motion-presets';

export interface PipelineStepItem {
  id: string;
  title: string;
  description: string;
  status: 'idle' | 'next' | 'active' | 'done';
  /** Pill shown when status === 'done' (e.g. "#42 Live", "2/2 Merged") */
  rewardLabel?: string;
  rewardHref?: string;
  /** Pill shown when status === 'active' (e.g. "24s / 300s", "Merging...") */
  activeLabel?: string;
  /** Optional manual action shown inside the card when Manual mode is expanded */
  manualAction?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    loading?: boolean;
  };
}

interface BadgeDopaminePipelineProps {
  badgeName: string;
  steps: PipelineStepItem[];
  isRunning?: boolean;
  isComplete?: boolean;
  /** Optional primary 1-click CTA rendered in the pipeline header */
  primaryCta?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    loading?: boolean;
  };
  /** Optional extra badge/counter next to the title (e.g. "2/2 PRs") */
  headerMeta?: React.ReactNode;
}

/**
 * Unified, connected 3-step (or N-step) progress pipeline with animated progress bar,
 * spring-pop checkmarks, reward micro-pills, and an optional manual-mode drawer.
 */
export const BadgeDopaminePipeline: React.FC<BadgeDopaminePipelineProps> = ({
  badgeName,
  steps,
  isRunning = false,
  isComplete = false,
  primaryCta,
  headerMeta,
}) => {
  const [showManualControls, setShowManualControls] = useState(false);

  const hasAnyManualAction = steps.some((s) => Boolean(s.manualAction));
  const completedCount = steps.filter((s) => s.status === 'done').length;
  const totalCount = Math.max(steps.length, 1);
  const progressPct = (completedCount / totalCount) * 100;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors duration-300',
        isComplete
          ? 'bg-emerald-500/[0.06] border-emerald-500/35 shadow-[0_0_40px_-15px_rgba(16,185,129,0.35)]'
          : 'bg-white/[0.03] border-white/10'
      )}
    >
      {/* Top Progress Header + Slim Dopamine Bar */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
              Execution Pipeline
            </span>
            {isComplete ? (
              <motion.span
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={EASING.SPRING_INTERACTIVE}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
              >
                <Trophy size={10} />
                {badgeName} Qualified
              </motion.span>
            ) : completedCount > 0 || isRunning ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                Live Run
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/15 text-primary border border-primary/25">
                Ready
              </span>
            )}
            {headerMeta}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono font-bold text-foreground/90">
              {completedCount}/{totalCount}{' '}
              <span className="text-muted-foreground font-normal">Steps</span>
            </span>

            {hasAnyManualAction && (
              <button
                type="button"
                onClick={() => setShowManualControls((prev) => !prev)}
                className="text-[11px] font-medium text-muted-foreground/75 hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>{showManualControls ? 'Hide manual' : 'Manual mode'}</span>
                <ChevronDown
                  size={12}
                  className={cn('transition-transform duration-200', showManualControls && 'rotate-180')}
                />
              </button>
            )}

            {primaryCta && !isComplete && (
              <button
                type="button"
                onClick={primaryCta.onClick}
                disabled={primaryCta.disabled || primaryCta.loading}
                className="h-8 px-3.5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_18px_rgba(209,243,77,0.2)] disabled:opacity-50"
              >
                <Zap size={12} className={cn(primaryCta.loading && 'animate-spin')} />
                <span>{primaryCta.label}</span>
              </button>
            )}
          </div>
        </div>

        {/* Slim Progress Bar */}
        <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-primary via-[#D7FF36] to-emerald-400"
            initial={false}
            animate={{
              width: `${Math.max(progressPct, isRunning && completedCount === 0 ? 12 : 0)}%`,
            }}
            transition={{ duration: 0.45, ease: EASING.PREMIUM }}
          />
        </div>
      </div>

      {/* Connected Step Nodes */}
      <div
        className={cn(
          'grid grid-cols-1 gap-3 relative',
          steps.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
        )}
      >
        {steps.map((step, index) => {
          const isDone = step.status === 'done';
          const isActive = step.status === 'active';
          const isNext = step.status === 'next';
          const isLast = index === steps.length - 1;

          return (
            <div
              key={step.id}
              className={cn(
                'relative p-4 rounded-xl border transition-all flex flex-col justify-between gap-3',
                isDone
                  ? 'bg-emerald-500/[0.07] border-emerald-500/30'
                  : isActive
                  ? 'bg-amber-500/[0.08] border-amber-400/45 ring-1 ring-amber-400/30'
                  : isNext
                  ? 'bg-white/[0.03] border-white/15'
                  : 'bg-white/[0.02] border-white/10 opacity-70'
              )}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <motion.div
                      key={`${step.id}-${step.status}`}
                      initial={isDone ? { scale: 0.7 } : false}
                      animate={{ scale: 1 }}
                      transition={EASING.SPRING_INTERACTIVE}
                      className={cn(
                        'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-bold border shrink-0',
                        isDone
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                          : isActive
                          ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                          : isNext
                          ? 'bg-primary/15 border-primary/35 text-primary'
                          : 'bg-white/[0.05] border-white/15 text-muted-foreground'
                      )}
                    >
                      {isDone ? (
                        isLast ? (
                          <Trophy size={11} />
                        ) : (
                          <Check size={12} strokeWidth={3} />
                        )
                      ) : isActive ? (
                        <Clock size={11} className="animate-spin" />
                      ) : (
                        index + 1
                      )}
                    </motion.div>
                    <h4 className="text-xs font-bold text-foreground truncate">{step.title}</h4>
                  </div>

                  {isDone ? (
                    step.rewardHref ? (
                      <a
                        href={step.rewardHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors shrink-0"
                      >
                        <span>{step.rewardLabel || 'Done'}</span>
                        <ExternalLink size={9} />
                      </a>
                    ) : (
                      <motion.span
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={EASING.SPRING_INTERACTIVE}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0"
                      >
                        <Check size={9} strokeWidth={3} />
                        <span>{step.rewardLabel || 'Done'}</span>
                      </motion.span>
                    )
                  ) : isActive ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse shrink-0">
                      {step.activeLabel || 'Running...'}
                    </span>
                  ) : isNext ? (
                    <span className="text-[10px] font-semibold text-primary shrink-0">Next</span>
                  ) : (
                    <span className="text-[10px] font-mono text-muted-foreground/60 shrink-0">
                      Waiting
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-muted-foreground leading-relaxed pl-8">
                  {step.description}
                </p>
              </div>

              {showManualControls && step.manualAction && (
                <button
                  type="button"
                  onClick={step.manualAction.onClick}
                  disabled={step.manualAction.disabled || step.manualAction.loading}
                  className={cn(
                    'w-full h-8 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all border',
                    isDone
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300 cursor-default'
                      : !step.manualAction.disabled
                      ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-foreground cursor-pointer'
                      : 'bg-white/[0.03] border-white/10 text-muted-foreground/60 cursor-not-allowed'
                  )}
                >
                  <Play size={11} className={cn(step.manualAction.loading && 'animate-spin')} />
                  <span>{step.manualAction.label}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface ExecutionLogEntry {
  text: string;
  type?: 'info' | 'success' | 'cmd' | 'error';
}

interface BadgeExecutionConsoleProps {
  logs: ExecutionLogEntry[];
  runnerLabel: string;
  isRunning?: boolean;
  isComplete?: boolean;
  isConnected?: boolean;
  emptyPrompt: string;
  onReset?: () => void;
  statusRight?: React.ReactNode;
}

/**
 * Collapsible, auto-expanding live execution console drawer.
 * Stays slim in idle state and expands automatically once logs stream in.
 */
export const BadgeExecutionConsole: React.FC<BadgeExecutionConsoleProps> = ({
  logs,
  runnerLabel,
  isRunning = false,
  isComplete = false,
  isConnected = false,
  emptyPrompt,
  onReset,
  statusRight,
}) => {
  const [showLogs, setShowLogs] = useState(false);
  const hasAutoExpandedRef = useRef(false);

  useEffect(() => {
    if (logs.length > 0 && !hasAutoExpandedRef.current) {
      hasAutoExpandedRef.current = true;
      setShowLogs(true);
    }
    if (logs.length === 0) {
      hasAutoExpandedRef.current = false;
    }
  }, [logs.length]);

  return (
    <div className="rounded-2xl bg-black/50 text-foreground border border-white/10 shadow-sm overflow-hidden">
      <div className="px-4 py-2.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setShowLogs((prev) => !prev)}
          className="flex items-center gap-2.5 text-left cursor-pointer group flex-1 min-w-0"
        >
          <span
            className={cn(
              'w-2 h-2 rounded-full shrink-0 transition-colors',
              isRunning
                ? 'bg-amber-400 animate-pulse'
                : isComplete
                ? 'bg-emerald-400'
                : isConnected
                ? 'bg-emerald-400/75'
                : 'bg-white/25'
            )}
          />
          <span className="text-[11px] font-mono text-muted-foreground group-hover:text-foreground transition-colors truncate">
            {showLogs
              ? runnerLabel
              : isComplete
              ? 'Execution Console · Complete'
              : logs.length > 0
              ? `Execution Console · ${logs.length} events`
              : 'Execution Console · Ready'}
          </span>
          {logs.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[10px] font-mono text-muted-foreground shrink-0">
              {logs.length}
            </span>
          )}
        </button>

        <div className="flex items-center gap-3 shrink-0">
          {statusRight}
          {logs.length > 0 && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="text-[11px] font-mono text-muted-foreground/80 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={10} />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowLogs((prev) => !prev)}
            className="text-[11px] font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{showLogs ? 'Hide Logs' : 'View Live Logs'}</span>
            <ChevronDown
              size={12}
              className={cn('transition-transform duration-200', showLogs && 'rotate-180')}
            />
          </button>
        </div>
      </div>

      {showLogs && (
        <div className="px-4 pb-4 pt-2 border-t border-white/10">
          <div className="h-44 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-1.5 text-slate-300">
            {logs.length === 0 ? (
              <div className="text-muted-foreground py-12 text-center">{emptyPrompt}</div>
            ) : (
              logs.map((log, i) => (
                <div
                  key={i}
                  className={cn(
                    log.type === 'cmd'
                      ? 'text-emerald-400 font-bold'
                      : log.type === 'success'
                      ? 'text-[#D7FF36] font-bold'
                      : log.type === 'error'
                      ? 'text-rose-400'
                      : 'text-muted-foreground/80'
                  )}
                >
                  {log.text}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
