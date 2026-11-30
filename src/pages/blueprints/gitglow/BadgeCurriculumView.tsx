import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  Sparkles,
  ArrowRight,
  Clock,
  Terminal,
  Globe,
  Check,
  X,
  Lightbulb,
  Zap,
  Trophy,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { BadgePedagogy } from '../../../data/gitglow/badge-curriculum';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';

interface BadgeCurriculumViewProps {
  pedagogy: BadgePedagogy;
  onGoToExecution: () => void;
}

type StageId = 'simulator' | 'concepts' | 'quiz';

export const BadgeCurriculumView: React.FC<BadgeCurriculumViewProps> = ({
  pedagogy,
  onGoToExecution,
}) => {
  const { quizAnswers, answerQuizQuestion } = useGitGlowStore();
  const [stage, setStage] = useState<StageId>('simulator');
  const [activeStation, setActiveStation] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [selectedExecutionMode, setSelectedExecutionMode] = useState<'cli' | 'web'>('cli');
  const [activeConceptIdx, setActiveConceptIdx] = useState<number>(0);
  const [activeQuizIdx, setActiveQuizIdx] = useState<number>(0);

  const stations = [
    pedagogy.executionBlueprint.step1,
    pedagogy.executionBlueprint.step2,
    pedagogy.executionBlueprint.step3,
  ];

  // Auto-play motion loop through the 3 visual stations
  useEffect(() => {
    if (!isAutoPlaying || stage !== 'simulator') return;
    const timer = setInterval(() => {
      setActiveStation((prev) => {
        if (prev >= 2) {
          setIsAutoPlaying(false);
          return 2;
        }
        return prev + 1;
      });
    }, 1800);
    return () => clearInterval(timer);
  }, [isAutoPlaying, stage]);

  // Reset station when pedagogy changes
  useEffect(() => {
    setActiveStation(0);
    setActiveConceptIdx(0);
    setActiveQuizIdx(0);
    setIsAutoPlaying(false);
  }, [pedagogy.badgeId]);

  const quizList = pedagogy.quiz || [];
  const answeredCount = quizList.filter((q) => quizAnswers[q.id] !== undefined).length;
  const correctCount = quizList.filter((q) => quizAnswers[q.id] === q.correctIndex).length;

  // Duolingo-style overall progress percentage across stages
  const stageProgress =
    stage === 'simulator'
      ? Math.round(((activeStation + 1) / 3) * 40)
      : stage === 'concepts'
      ? 40 + Math.round(((activeConceptIdx + 1) / Math.max(1, pedagogy.conceptsTaught.length)) * 30)
      : 70 + Math.round((answeredCount / Math.max(1, quizList.length)) * 30);

  const currentStation = stations[activeStation] || stations[0];
  const currentConcept = pedagogy.conceptsTaught[activeConceptIdx] || pedagogy.conceptsTaught[0];
  const currentQuestion = quizList[activeQuizIdx];

  return (
    <div className="space-y-5 text-left">
      {/* ── DUOLINGO-STYLE PROGRESS & STAGE SWITCHER ── */}
      <div className="p-4 rounded-2xl gitglow-glass-panel border space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-full bg-white/[0.04] border border-white/10">
            {[
              { id: 'simulator' as const, label: '1. Visual Simulator', icon: Zap },
              { id: 'concepts' as const, label: '2. Core Rules', icon: Lightbulb },
              ...(quizList.length > 0 ? [{ id: 'quiz' as const, label: `3. Quick Check (${answeredCount}/${quizList.length})`, icon: Trophy }] : []),
            ].map((tab) => {
              const Icon = tab.icon;
              const active = stage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStage(tab.id)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer',
                    active
                      ? 'bg-primary text-primary-foreground shadow-[0_0_14px_rgba(209,243,77,0.25)]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Icon size={12} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-code text-primary font-bold">{stageProgress}%</span>
            <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-primary shadow-[0_0_10px_rgba(209,243,77,0.5)]"
                animate={{ width: `${stageProgress}%` }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ══════════════════════════════════════════════════════════════
            STAGE 1: INTERACTIVE MOTION-GRAPHIC FLOW SIMULATOR
           ══════════════════════════════════════════════════════════════ */}
        {stage === 'simulator' && (
          <motion.div
            key="simulator"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            {/* Visual Context Hook (1-line why it exists) */}
            <div className="p-4 sm:p-5 rounded-3xl gitglow-glass-card border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-code font-bold uppercase tracking-widest text-primary">
                  Chapter {pedagogy.chapterNumber} · How It Works
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-foreground">
                  {pedagogy.industryContext.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                  {pedagogy.industryContext.realWorldExample}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (activeStation === 2 && !isAutoPlaying) setActiveStation(0);
                  setIsAutoPlaying((p) => !p);
                }}
                className="h-9 px-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer shadow-[0_0_18px_rgba(209,243,77,0.22)]"
              >
                {isAutoPlaying ? <Pause size={13} /> : <Play size={13} />}
                <span>{isAutoPlaying ? 'Pause Flow' : activeStation === 2 ? 'Replay Flow' : 'Animate Flow'}</span>
              </button>
            </div>

            {/* Interactive 3-Node Motion Pipeline */}
            <div className="p-5 rounded-3xl gitglow-glass-panel border space-y-5">
              {/* Animated Stepper Nodes */}
              <div className="relative grid grid-cols-3 gap-3 items-center">
                {/* Connector Track */}
                <div className="absolute top-5 left-[16%] right-[16%] h-0.5 bg-white/10 -z-0">
                  <motion.div
                    className="h-full bg-primary shadow-[0_0_10px_rgba(209,243,77,0.6)]"
                    animate={{ width: `${(activeStation / 2) * 100}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>

                {stations.map((st, idx) => {
                  const isActive = activeStation === idx;
                  const isDone = activeStation > idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setIsAutoPlaying(false);
                        setActiveStation(idx);
                      }}
                      className="relative z-10 flex flex-col items-center gap-2 group cursor-pointer"
                    >
                      <motion.div
                        animate={{ scale: isActive ? 1.08 : 1 }}
                        className={cn(
                          'size-10 rounded-full border flex items-center justify-center text-xs font-code font-bold transition-colors',
                          isActive
                            ? 'bg-primary border-primary text-primary-foreground shadow-[0_0_20px_rgba(209,243,77,0.45)]'
                            : isDone
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                            : 'bg-[#121620] border-white/15 text-muted-foreground group-hover:border-white/35'
                        )}
                      >
                        {isDone ? <Check size={14} strokeWidth={3} /> : `0${idx + 1}`}
                      </motion.div>
                      <span
                        className={cn(
                          'text-[11px] font-semibold text-center line-clamp-1 max-w-[140px]',
                          isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                        )}
                      >
                        {st.title.replace(/^Step \d+:\s*/i, '')}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Station Stage Card */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeStation}-${selectedExecutionMode}`}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="p-4 sm:p-5 rounded-2xl bg-black/40 border border-white/10 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 text-[10px] font-code font-bold uppercase">
                        Step 0{activeStation + 1}
                      </span>
                      <h4 className="text-sm font-bold text-foreground">{currentStation.title}</h4>
                    </div>

                    <div className="inline-flex items-center p-0.5 rounded-full bg-white/[0.04] border border-white/10">
                      <button
                        type="button"
                        onClick={() => setSelectedExecutionMode('cli')}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors',
                          selectedExecutionMode === 'cli'
                            ? 'bg-white/12 text-foreground'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <Terminal size={11} />
                        <span>CLI</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedExecutionMode('web')}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors',
                          selectedExecutionMode === 'web'
                            ? 'bg-white/12 text-foreground'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <Globe size={11} />
                        <span>Web UI</span>
                      </button>
                    </div>
                  </div>

                  {selectedExecutionMode === 'cli' ? (
                    <>
                      <pre className="p-3.5 rounded-xl bg-black/70 border border-white/10 text-emerald-300 font-code text-xs leading-relaxed overflow-x-auto select-all">
                        {currentStation.codeSnippet}
                      </pre>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {currentStation.cliExplanation}
                      </p>
                    </>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-foreground/90 leading-relaxed">
                      {currentStation.webAlternative}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Footer Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock size={13} className="text-primary shrink-0" />
                  <span>
                    <strong className="text-foreground">Webhook SLA:</strong>{' '}
                    {pedagogy.executionBlueprint.webhookTriggerTime}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {activeStation < 2 ? (
                    <button
                      type="button"
                      onClick={() => setActiveStation((s) => Math.min(2, s + 1))}
                      className="h-9 px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/12 text-xs font-bold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Next Step</span>
                      <ChevronRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStage('concepts')}
                      className="h-9 px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/12 text-xs font-bold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Review Rules</span>
                      <ChevronRight size={14} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onGoToExecution}
                    className="h-9 px-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Try Live in Engine</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STAGE 2: DUOLINGO-STYLE RULE FLASHCARDS
           ══════════════════════════════════════════════════════════════ */}
        {stage === 'concepts' && (
          <motion.div
            key="concepts"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="p-5 sm:p-6 rounded-3xl gitglow-glass-panel border space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-primary" />
                <span className="text-xs font-code font-bold uppercase tracking-wider text-foreground">
                  Core Rule Cards ({activeConceptIdx + 1}/{pedagogy.conceptsTaught.length})
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {pedagogy.conceptsTaught.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveConceptIdx(idx)}
                    className={cn(
                      'h-2 rounded-full transition-all cursor-pointer',
                      activeConceptIdx === idx ? 'w-7 bg-primary' : 'w-2 bg-white/20 hover:bg-white/40'
                    )}
                    aria-label={`Rule ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            {currentConcept && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeConceptIdx}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.2 }}
                  className="p-5 sm:p-6 rounded-2xl bg-black/35 border border-white/10 space-y-4"
                >
                  <span className="px-2.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/25 text-[10px] font-code font-bold uppercase">
                    Rule 0{activeConceptIdx + 1}
                  </span>
                  <h4 className="text-lg font-extrabold text-foreground">{currentConcept.term}</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {currentConcept.definition}
                  </p>
                  <div className="p-3.5 rounded-xl bg-primary/[0.08] border border-primary/20 flex items-start gap-2.5">
                    <Lightbulb size={15} className="text-primary shrink-0 mt-0.5" />
                    <p className="text-xs text-foreground/90 leading-relaxed">
                      <strong className="text-primary">Pro Tip:</strong> {currentConcept.proTip}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            )}

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setActiveConceptIdx((i) => Math.max(0, i - 1))}
                disabled={activeConceptIdx === 0}
                className="h-9 px-4 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-foreground disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                Previous
              </button>

              {activeConceptIdx < pedagogy.conceptsTaught.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveConceptIdx((i) => i + 1)}
                  className="h-9 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Got it · Next Rule</span>
                  <ArrowRight size={13} />
                </button>
              ) : quizList.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setStage('quiz')}
                  className="h-9 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Take Quick Check</span>
                  <Trophy size={13} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoToExecution}
                  className="h-9 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Launch Engine</span>
                  <ArrowRight size={13} />
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            STAGE 3: DUOLINGO-STYLE 1-QUESTION-AT-A-TIME QUIZ
           ══════════════════════════════════════════════════════════════ */}
        {stage === 'quiz' && currentQuestion && (
          <motion.div
            key="quiz"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="p-5 sm:p-6 rounded-3xl gitglow-glass-panel border space-y-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-code font-bold uppercase tracking-wider text-primary">
                Question {activeQuizIdx + 1} of {quizList.length}
              </span>
              <span className="text-xs font-code text-emerald-300 font-bold">
                Score: {correctCount}/{quizList.length}
              </span>
            </div>

            {(() => {
              const selectedAnswer = quizAnswers[currentQuestion.id];
              const isAnswered = selectedAnswer !== undefined;
              const isCorrect = isAnswered && selectedAnswer === currentQuestion.correctIndex;

              return (
                <div className="space-y-4">
                  <h4 className="text-base font-extrabold text-foreground leading-snug">
                    {currentQuestion.question}
                  </h4>

                  <div className="grid grid-cols-1 gap-2.5">
                    {currentQuestion.options.map((opt, oIdx) => {
                      const isOptionSelected = selectedAnswer === oIdx;
                      const isOptionCorrect = oIdx === currentQuestion.correctIndex;

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => answerQuizQuestion(currentQuestion.id, oIdx)}
                          className={cn(
                            'p-3.5 rounded-2xl border text-left text-xs sm:text-sm transition-all flex items-center justify-between gap-3 cursor-pointer',
                            !isAnswered
                              ? 'bg-white/[0.04] border-white/10 text-foreground hover:bg-white/[0.09] hover:border-primary/40'
                              : isOptionCorrect
                              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200 font-bold'
                              : isOptionSelected
                              ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                              : 'bg-white/[0.02] border-white/5 text-muted-foreground/60'
                          )}
                        >
                          <span>{opt}</span>
                          {isAnswered && isOptionCorrect && <Check size={15} className="text-emerald-300 shrink-0" />}
                          {isAnswered && isOptionSelected && !isCorrect && <X size={15} className="text-rose-300 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        'p-3.5 rounded-2xl border text-xs leading-relaxed',
                        isCorrect
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      )}
                    >
                      <strong>{isCorrect ? 'Nice! ' : 'Good to know: '}</strong>
                      {currentQuestion.explanation}
                    </motion.div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setStage('simulator')}
                      className="h-9 px-3.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      <span>Back to Simulator</span>
                    </button>

                    {activeQuizIdx < quizList.length - 1 ? (
                      <button
                        type="button"
                        disabled={!isAnswered}
                        onClick={() => setActiveQuizIdx((i) => i + 1)}
                        className="h-9 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span>Next Question</span>
                        <ArrowRight size={13} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onGoToExecution}
                        className="h-9 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Claim in Live Engine</span>
                        <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
