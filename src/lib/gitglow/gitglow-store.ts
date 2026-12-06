import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UserScanAnalysis, analyzeGitHubProfile, checkLiveGitHubAchievements } from './gitglow-api';
import { GitGlowConnectedUser, getSavedGitGlowSession, saveGitGlowSession, disconnectGitGlowSession } from './gitglow-auth';

export type BadgeLifecycleState = 'unclaimed' | 'indexing_queued' | 'live_verified';

export interface BadgeLifecycleInfo {
  state: BadgeLifecycleState;
  label: string;
  badgeId: string;
  isLive: boolean;
  isQueued: boolean;
  queuedAt?: string;
  prNumber?: number;
  prUrl?: string;
  detail: string;
}

export interface IndexingQueuedBadge {
  queuedAt: string;
  prNumber?: number;
  prUrl?: string;
  detail?: string;
  badgeName?: string;
}

export interface CommandStationStep {
  id: string;
  badgeId: string;
  stepIndex: number;
  label: string;
  command: string;
  isExecuted: boolean;
  executedAt?: string;
  outputLog?: string;
}

export type BadgeJobStatus = 'idle' | 'running' | 'processing' | 'earned' | 'failed';
export type BadgeJobStepStatus = 'pending' | 'active' | 'done' | 'failed';

export interface BadgeJobLogEntry {
  id: string;
  timestamp: string;
  status: 'done' | 'active' | 'failed';
  text: string;
}

export interface BadgeJobState {
  status: BadgeJobStatus;
  steps: BadgeJobStepStatus[];
  logs: BadgeJobLogEntry[];
  errorMessage?: string;
  botUnavailable?: boolean;
  resultUrl?: string;
  notifyWhenShown?: boolean;
  startedAt?: string;
}

export interface GitGlowStoreState {
  // Connected GitHub User (for real in-app execution)
  connectedUser: GitGlowConnectedUser | null;
  setConnectedUser: (user: GitGlowConnectedUser | null) => void;
  logoutGitHub: () => Promise<void>;

  // Current user handle being targeted
  targetUsername: string;
  testRepoName: string;
  setTargetUsername: (username: string) => void;
  setTestRepoName: (repo: string) => void;

  // Real profile scan state
  isScanning: boolean;
  scanError: string | null;
  scanAnalysis: UserScanAnalysis | null;
  lastScannedAt: number | null;
  runScan: (username: string) => Promise<UserScanAnalysis | null>;
  refreshLiveAchievements: (username?: string) => Promise<string[]>;

  // Completed badge missions (persisted locally)
  completedMissionIds: string[];
  markMissionCompleted: (missionId: string) => void;
  toggleMission: (missionId: string) => void;

  // 3-Tier Badge Lifecycle State (Silicon Valley Async Model)
  indexingQueuedBadges: Record<string, IndexingQueuedBadge>;
  markBadgeIndexingQueued: (
    badgeId: string,
    metadata?: { prNumber?: number; prUrl?: string; detail?: string; badgeName?: string }
  ) => void;
  clearBadgeIndexingQueued: (badgeId: string) => void;
  getBadgeLifecycle: (badgeId: string) => BadgeLifecycleInfo;
  isBadgeIndexingQueued: (badgeId: string) => boolean;

  // Owned Badges on GitHub Profile (auto-detected via scan or manually toggled)
  manualOwnershipOverrides: Record<string, boolean>;
  userOwnedBadgeIds?: string[];
  toggleBadgeOwnership: (badgeId: string) => void;
  setBadgeOwnership: (badgeId: string, owned: boolean) => void;
  isBadgeOwned: (badgeId: string) => boolean;

  // Step checklist state per badge
  badgeStepStatus: Record<string, boolean[]>; // badgeId -> [step1Done, step2Done, step3Done]
  toggleBadgeStep: (badgeId: string, stepIndex: number) => void;
  setAllStepsForBadge: (badgeId: string, completed: boolean) => void;

  // Interactive simulated execution in terminal
  executionLogs: Record<string, string[]>;
  appendLog: (badgeId: string, log: string) => void;
  clearLogs: (badgeId: string) => void;

  // Persistent background job state per badge (survives badge switching)
  badgeJobs: Record<string, BadgeJobState>;
  startBadgeJob: (badgeId: string, stepCount?: number) => void;
  setBadgeJobStep: (badgeId: string, stepIndex: number, status: BadgeJobStepStatus) => void;
  appendBadgeJobLog: (badgeId: string, status: BadgeJobLogEntry['status'], text: string) => void;
  completeBadgeJob: (badgeId: string, resultUrl?: string) => void;
  failBadgeJob: (badgeId: string, errorMessage: string, botUnavailable?: boolean) => void;
  resetBadgeJob: (badgeId: string) => void;
  toggleNotifyWhenShown: (badgeId: string) => void;

  // Quiz scores & answered questions
  quizAnswers: Record<string, number>; // questionId -> selectedOptionIndex
  answerQuizQuestion: (questionId: string, optionIndex: number) => void;

  // Reset store
  reset: () => void;
}

const SANDBOX_PREFIXES = [
  'dev-sandbox',
  'code-notes',
  'gh-playground',
  'practice-lab',
  'repo-drafts',
];

export function generateDefaultSandboxRepoName(): string {
  const prefix = SANDBOX_PREFIXES[Math.floor(Math.random() * SANDBOX_PREFIXES.length)];
  const suffix = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 4).padEnd(4, 'x');
  return `${prefix}-${suffix}`;
}

/**
 * Strips legacy false-positive evaluations from cached or stale scans.
 * Ensures badges like YOLO and Starstruck are only marked unlocked if they
 * are verified on the live achievements tab of GitHub.
 */
export function sanitizeScanAnalysis(analysis: UserScanAnalysis | null): UserScanAnalysis | null {
  if (!analysis) return null;
  const live = Array.isArray(analysis.liveEarnedAchievements) ? analysis.liveEarnedAchievements : [];
  const sanitizedEvals = { ...analysis.badgeEvaluations };

  const strictLiveBadges = [
    'yolo',
    'starstruck',
    'galaxy-brain',
    'pair-extraordinaire',
    'public-sponsor',
    'heart-on-your-sleeve',
    'open-sourcerer',
    'arctic-code-vault',
  ];

  strictLiveBadges.forEach((id) => {
    if (sanitizedEvals[id] && !live.includes(id)) {
      sanitizedEvals[id] = {
        ...sanitizedEvals[id],
        isUnlocked: false,
        statusLabel:
          id === 'starstruck'
            ? '16 Stars Required'
            : id === 'yolo'
            ? 'Not Yet Earned'
            : id === 'galaxy-brain'
            ? 'Discussions Needed'
            : id === 'pair-extraordinaire'
            ? 'Co-Authoring Required'
            : 'Not Yet Earned',
        progressPercent: 0,
      };
    }
  });

  return {
    ...analysis,
    badgeEvaluations: sanitizedEvals,
  };
}

export const useGitGlowStore = create<GitGlowStoreState>()(
  persist(
    (set, get) => ({
      connectedUser: getSavedGitGlowSession(),
      setConnectedUser: (user: GitGlowConnectedUser | null) => {
        saveGitGlowSession(user);
        set({
          connectedUser: user,
          targetUsername: user?.githubUsername || get().targetUsername,
        });
      },
      logoutGitHub: async () => {
        await disconnectGitGlowSession();
        set({ connectedUser: null });
      },

      targetUsername: '',
      testRepoName: generateDefaultSandboxRepoName(),
      setTargetUsername: (username: string) => set({ targetUsername: username.trim().replace(/^@/, '') }),
      setTestRepoName: (repo: string) => set({ testRepoName: repo.trim().replace(/[^a-zA-Z0-9._-]/g, '-') }),

      isScanning: false,
      scanError: null,
      scanAnalysis: null,
      lastScannedAt: null,

      runScan: async (username: string) => {
        const clean = username.trim().replace(/^@/, '') || get().targetUsername || 'developer';
        const prevUser = get().scanAnalysis?.user?.login?.toLowerCase() || get().targetUsername?.toLowerCase();
        const isSwitchingUser = Boolean(prevUser && prevUser !== clean.toLowerCase());
        set({ isScanning: true, scanError: null, targetUsername: clean });
        try {
          const rawAnalysis = await analyzeGitHubProfile(clean, get().connectedUser?.accessToken);
          const analysis = sanitizeScanAnalysis(rawAnalysis);

          // Clear queued badges if switching accounts or if already live on GitHub
          const queued = isSwitchingUser ? {} : { ...get().indexingQueuedBadges };
          const live = Array.isArray(analysis?.liveEarnedAchievements) ? analysis!.liveEarnedAchievements : [];
          let changed = isSwitchingUser;
          live.forEach((badgeId) => {
            if (queued[badgeId]) {
              delete queued[badgeId];
              changed = true;
            }
          });

          set({
            isScanning: false,
            scanAnalysis: analysis,
            lastScannedAt: Date.now(),
            scanError: null,
            manualOwnershipOverrides: {},
            ...(isSwitchingUser ? { completedMissionIds: [] } : {}),
            ...(changed ? { indexingQueuedBadges: queued } : {}),
          });
          return analysis;
        } catch (err: any) {
          set({
            isScanning: false,
            scanError: err.message || 'Failed to scan profile',
          });
          return null;
        }
      },

      refreshLiveAchievements: async (username?: string) => {
        const clean = (username || get().connectedUser?.githubUsername || get().targetUsername || 'developer').trim().replace(/^@/, '');
        try {
          const liveAchievements = await checkLiveGitHubAchievements(clean);
          const currentAnalysis = get().scanAnalysis;
          if (currentAnalysis) {
            const updatedAnalysis = sanitizeScanAnalysis({
              ...currentAnalysis,
              liveEarnedAchievements: liveAchievements,
            });
            set({ scanAnalysis: updatedAnalysis });
          }
          // Clear any queued badges that are now live on GitHub
          const queued = { ...get().indexingQueuedBadges };
          let changed = false;
          liveAchievements.forEach((badgeId) => {
            if (queued[badgeId]) {
              delete queued[badgeId];
              changed = true;
            }
          });
          if (changed) {
            set({ indexingQueuedBadges: queued });
          }
          return liveAchievements;
        } catch (err) {
          console.warn('refreshLiveAchievements error:', err);
          return get().scanAnalysis?.liveEarnedAchievements || [];
        }
      },

      completedMissionIds: [],
      markMissionCompleted: (missionId: string) => {
        const current = get().completedMissionIds;
        if (!current.includes(missionId)) {
          set({ completedMissionIds: [...current, missionId] });
        }
      },
      toggleMission: (missionId: string) => {
        const current = get().completedMissionIds;
        if (current.includes(missionId)) {
          set({ completedMissionIds: current.filter((id) => id !== missionId) });
        } else {
          set({ completedMissionIds: [...current, missionId] });
        }
      },

      // 3-Tier Lifecycle State Machine (Silicon Valley Async Upstream Model)
      indexingQueuedBadges: {},
      markBadgeIndexingQueued: (badgeId: string, metadata?: { prNumber?: number; prUrl?: string; detail?: string; badgeName?: string }) => {
        const current = { ...get().indexingQueuedBadges };
        current[badgeId] = {
          queuedAt: new Date().toISOString(),
          prNumber: metadata?.prNumber,
          prUrl: metadata?.prUrl,
          detail: metadata?.detail,
          badgeName: metadata?.badgeName,
        };
        set({ indexingQueuedBadges: current });
      },
      clearBadgeIndexingQueued: (badgeId: string) => {
        const current = { ...get().indexingQueuedBadges };
        delete current[badgeId];
        set({ indexingQueuedBadges: current });
      },
      isBadgeIndexingQueued: (badgeId: string) => {
        return get().getBadgeLifecycle(badgeId).state === 'indexing_queued';
      },
      getBadgeLifecycle: (badgeId: string): BadgeLifecycleInfo => {
        const state = get();
        const analysis = state.scanAnalysis;
        const live = Array.isArray(analysis?.liveEarnedAchievements)
          ? analysis!.liveEarnedAchievements
          : [];

        // 1. Manual user override check (if explicitly set)
        if (state.manualOwnershipOverrides[badgeId] !== undefined) {
          if (state.manualOwnershipOverrides[badgeId]) {
            return {
              state: 'live_verified',
              label: 'Live on GitHub Profile',
              badgeId,
              isLive: true,
              isQueued: false,
              detail: 'Manually marked as owned on GitHub profile.',
            };
          }
          return {
            state: 'unclaimed',
            label: 'Not Yet Earned',
            badgeId,
            isLive: false,
            isQueued: false,
            detail: 'Manually marked as unearned.',
          };
        }

        // 2. Strict Live GitHub Profile Ground Truth
        let isLiveOnGitHub = live.includes(badgeId);
        if (!isLiveOnGitHub && badgeId === 'arctic-code-vault' && live.includes('arctic-code-vault-contributor')) {
          isLiveOnGitHub = true;
        }
        if (!isLiveOnGitHub && badgeId === 'pull-shark' && (analysis?.totalMergedPrs ?? 0) >= 2) {
          isLiveOnGitHub = true;
        }
        if (!isLiveOnGitHub && badgeId === 'quickdraw' && Boolean(analysis?.quickdrawQualified)) {
          isLiveOnGitHub = true;
        }

        if (isLiveOnGitHub) {
          return {
            state: 'live_verified',
            label: 'Live on GitHub Profile',
            badgeId,
            isLive: true,
            isQueued: false,
            detail: 'Confirmed on your official GitHub profile achievements tab.',
          };
        }

        // 3. Indexing Queued (Actively executed in-app within last 72h, waiting for GitHub batch cron)
        const queuedData = state.indexingQueuedBadges[badgeId];
        const isFreshQueue =
          Boolean(queuedData?.queuedAt) &&
          Date.now() - new Date(queuedData.queuedAt).getTime() <= 72 * 60 * 60 * 1000;

        if (queuedData && isFreshQueue) {
          return {
            state: 'indexing_queued',
            label: 'Queued for Indexing (24–72h SLA)',
            badgeId,
            isLive: false,
            isQueued: true,
            queuedAt: queuedData?.queuedAt,
            prNumber: queuedData?.prNumber,
            prUrl: queuedData?.prUrl,
            detail:
              queuedData?.detail ||
              'Work merged into default branch. GitHub attribution worker processing in background.',
          };
        }

        // 4. Default: Unclaimed
        return {
          state: 'unclaimed',
          label: 'Not Yet Earned',
          badgeId,
          isLive: false,
          isQueued: false,
          detail: 'Action not yet executed.',
        };
      },

      manualOwnershipOverrides: {},
      toggleBadgeOwnership: (badgeId: string) => {
        const current = { ...get().manualOwnershipOverrides };
        const currentlyOwned = get().isBadgeOwned(badgeId);
        current[badgeId] = !currentlyOwned;
        set({ manualOwnershipOverrides: current });
      },
      setBadgeOwnership: (badgeId: string, owned: boolean) => {
        const current = { ...get().manualOwnershipOverrides };
        current[badgeId] = owned;
        set({ manualOwnershipOverrides: current });
      },
      isBadgeOwned: (badgeId: string) => {
        return get().getBadgeLifecycle(badgeId).state === 'live_verified';
      },

      badgeStepStatus: {
        quickdraw: [true, true, true],
        'pull-shark': [true, false, false],
        yolo: [false, false, false],
        'pair-extraordinaire': [false, false, false],
        'galaxy-brain': [false, false, false],
        starstruck: [false, false, false],
      },

      toggleBadgeStep: (badgeId: string, stepIndex: number) => {
        const current = { ...get().badgeStepStatus };
        const steps = current[badgeId] ? [...current[badgeId]] : [false, false, false];
        steps[stepIndex] = !steps[stepIndex];
        current[badgeId] = steps;

        // If all 3 are completed, mark corresponding mission as completed
        const missionMapping: Record<string, string> = {
          quickdraw: 'm1-quickdraw-speed',
          'pull-shark': 'm2-pr-powerhouse',
          'pair-extraordinaire': 'm3-pair-collab',
          yolo: 'm4-yolo-merge',
          'galaxy-brain': 'm6-discussion-mastery',
          starstruck: 'm5-star-velocity',
          'public-sponsor': 'm7-sponsor-economy',
        };

        const targetMission = missionMapping[badgeId];
        let completedMissions = get().completedMissionIds;
        if (steps.every(Boolean)) {
          if (targetMission && !completedMissions.includes(targetMission)) {
            completedMissions = [...completedMissions, targetMission];
          }
        }

        set({ badgeStepStatus: current, completedMissionIds: completedMissions });
      },

      setAllStepsForBadge: (badgeId: string, completed: boolean) => {
        const current = { ...get().badgeStepStatus };
        current[badgeId] = [completed, completed, completed];
        set({ badgeStepStatus: current });
      },

      executionLogs: {},
      appendLog: (badgeId: string, log: string) => {
        const logs = { ...get().executionLogs };
        const badgeLogs = logs[badgeId] ? [...logs[badgeId]] : [];
        badgeLogs.push(`[${new Date().toLocaleTimeString()}] ${log}`);
        logs[badgeId] = badgeLogs;
        set({ executionLogs: logs });
      },
      quizAnswers: {},
      answerQuizQuestion: (questionId: string, optionIndex: number) => {
        const current = { ...get().quizAnswers };
        current[questionId] = optionIndex;
        set({ quizAnswers: current });
      },

      clearLogs: (badgeId: string) => {
        const logs = { ...get().executionLogs };
        delete logs[badgeId];
        set({ executionLogs: logs });
      },

      badgeJobs: {},
      startBadgeJob: (badgeId: string, stepCount = 3) => {
        const prev = get().badgeJobs[badgeId];
        set({
          badgeJobs: {
            ...get().badgeJobs,
            [badgeId]: {
              status: 'running',
              steps: Array.from({ length: stepCount }, (_, i) => (i === 0 ? 'active' : 'pending')),
              logs: [],
              errorMessage: undefined,
              resultUrl: undefined,
              notifyWhenShown: prev?.notifyWhenShown ?? false,
              startedAt: new Date().toISOString(),
            },
          },
        });
      },
      setBadgeJobStep: (badgeId: string, stepIndex: number, stepStatus: BadgeJobStepStatus) => {
        const job = get().badgeJobs[badgeId];
        if (!job) return;
        const steps = [...job.steps];
        steps[stepIndex] = stepStatus;
        set({
          badgeJobs: {
            ...get().badgeJobs,
            [badgeId]: { ...job, steps },
          },
        });
      },
      appendBadgeJobLog: (badgeId: string, logStatus: BadgeJobLogEntry['status'], text: string) => {
        const job = get().badgeJobs[badgeId] || {
          status: 'running',
          steps: ['active', 'pending', 'pending'],
          logs: [],
        };
        const now = new Date();
        const timestamp = now.toTimeString().slice(0, 8);
        const entry: BadgeJobLogEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp,
          status: logStatus,
          text,
        };
        set({
          badgeJobs: {
            ...get().badgeJobs,
            [badgeId]: { ...job, logs: [...job.logs, entry] },
          },
        });
      },
      completeBadgeJob: (badgeId: string, resultUrl?: string) => {
        const job = get().badgeJobs[badgeId];
        if (!job) return;
        const nextUrl = resultUrl ?? job.resultUrl;
        const queued = {
          ...get().indexingQueuedBadges,
          [badgeId]: {
            badgeId,
            queuedAt: get().indexingQueuedBadges[badgeId]?.queuedAt || new Date().toISOString(),
            prUrl: nextUrl,
            detail: 'GitHub is indexing this action. Usually appears on your profile within hours to days.',
          },
        };
        set({
          indexingQueuedBadges: queued,
          badgeJobs: {
            ...get().badgeJobs,
            [badgeId]: {
              ...job,
              status: 'processing',
              steps: job.steps.map(() => 'done'),
              resultUrl: nextUrl,
            },
          },
        });
      },
      failBadgeJob: (badgeId: string, errorMessage: string, botUnavailable = false) => {
        const job = get().badgeJobs[badgeId];
        if (!job) return;
        const steps = job.steps.map((s) => (s === 'active' ? 'failed' : s));
        set({
          badgeJobs: {
            ...get().badgeJobs,
            [badgeId]: {
              ...job,
              status: 'failed',
              steps,
              errorMessage,
              botUnavailable,
            },
          },
        });
      },
      resetBadgeJob: (badgeId: string) => {
        const jobs = { ...get().badgeJobs };
        delete jobs[badgeId];
        set({ badgeJobs: jobs });
      },
      toggleNotifyWhenShown: (badgeId: string) => {
        const current = get().badgeJobs[badgeId] || {
          status: 'processing',
          steps: ['done', 'done', 'done'],
          logs: [],
        };
        set({
          badgeJobs: {
            ...get().badgeJobs,
            [badgeId]: {
              ...current,
              notifyWhenShown: !current.notifyWhenShown,
            },
          },
        });
      },

      reset: () => {
        set({
          targetUsername: '',
          testRepoName: generateDefaultSandboxRepoName(),
          isScanning: false,
          scanError: null,
          scanAnalysis: null,
          completedMissionIds: [],
          indexingQueuedBadges: {},
          manualOwnershipOverrides: {},
          badgeStepStatus: {},
          executionLogs: {},
          quizAnswers: {},
        });
      },
    }),
    {
      name: 'gitglow-user-progress',
      version: 8,
      migrate: (persistedState: any, version: number) => {
        let next = persistedState || {};
        // Invalidate stale/legacy default 'guchchi' targetUsername and scanAnalysis
        if (!version || version < 7) {
          next = {
            ...next,
            targetUsername: '',
            scanAnalysis: null,
            manualOwnershipOverrides: !version || version < 6 ? {} : (next?.manualOwnershipOverrides || {}),
            indexingQueuedBadges: next?.indexingQueuedBadges || {},
          };
        }
        // Replace fixed legacy 'gitglow-practice-sandbox' repo name with varied suffix per user
        if (!version || version < 8) {
          if (!next?.testRepoName || next.testRepoName === 'gitglow-practice-sandbox') {
            next = {
              ...next,
              testRepoName: generateDefaultSandboxRepoName(),
            };
          }
        }
        return next;
      },
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const saved = getSavedGitGlowSession();
        if (!state.connectedUser && saved) {
          state.setConnectedUser(saved);
        } else if (state.connectedUser && !saved) {
          saveGitGlowSession(state.connectedUser);
        }
      },
      partialize: (state) => ({
        targetUsername: state.targetUsername,
        scanAnalysis: state.scanAnalysis,
        lastScannedAt: state.lastScannedAt,
        testRepoName: state.testRepoName,
        completedMissionIds: state.completedMissionIds,
        manualOwnershipOverrides: state.manualOwnershipOverrides,
        indexingQueuedBadges: state.indexingQueuedBadges,
        badgeStepStatus: state.badgeStepStatus,
        quizAnswers: state.quizAnswers,
        connectedUser: state.connectedUser,
      }),
    }
  )
);

