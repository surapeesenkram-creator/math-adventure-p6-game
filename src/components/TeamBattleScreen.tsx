import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crosshair,
  Crown,
  Eye,
  Flag,
  Hand,
  HelpCircle,
  Home,
  Medal,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wand2,
  XCircle,
} from 'lucide-react';
import { REALMS, REALM_MAP } from '../data/realms';
import {
  PlayerAnimState,
  RealmId,
  TeamBattleAttempt,
  TeamBattleMatchSummary,
  TeamBattleSession,
  TeamId,
} from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import {
  ALL_TEAM_BATTLE_QUESTIONS,
  QUESTION_TIMER_SECONDS,
  TEAM_DEFINITIONS,
  TEAM_ORDER,
  THAI_CHOICE_LETTERS,
  buildTeamBattleMatchSummary,
  computeStageBreakdown,
  computeTeamRankings,
  createFreshTeamBattleSession,
} from '../utils/teamBattle';
import { saveTeamBattleMatch, saveTeamBattleSession } from '../utils/storage';
import { TOPIC_LABELS } from '../utils/teacherAnalytics';
import { FractionVisualBar, MathDisplay } from './MathDisplay';

type QuestionPhase = 'idle' | 'active' | 'paused' | 'resolved' | 'revealed';

interface TeamBattleScreenProps {
  initialSession: TeamBattleSession;
  isMuted: boolean;
  onActiveRealmChange: (realmId: RealmId) => void;
  onTriggerHeroAnim: (anim: PlayerAnimState | null) => void;
  onFinishMatch: (summary: TeamBattleMatchSummary) => void;
  onOpenHandbook: () => void;
  onOpenTeacherReport: () => void;
  onToggleMute: () => void;
  onReturnHome: () => void;
}

const TEAM_ICON_MAP: Record<TeamId, typeof Shield> = {
  knight: Shield,
  mage: Wand2,
  archer: Crosshair,
  guardian: Crown,
};

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TeamBattleScreen({
  initialSession,
  isMuted,
  onActiveRealmChange,
  onTriggerHeroAnim,
  onFinishMatch,
  onOpenHandbook,
  onOpenTeacherReport,
  onToggleMute,
  onReturnHome,
}: TeamBattleScreenProps) {
  const [session, setSession] = useState<TeamBattleSession>(initialSession);
  const [questionIdx, setQuestionIdx] = useState<number>(() => {
    const maxIdx = ALL_TEAM_BATTLE_QUESTIONS.length - 1;
    return Math.max(0, Math.min(maxIdx, initialSession.currentQuestionIndex));
  });
  const [stageSummaryRealm, setStageSummaryRealm] = useState<RealmId | null>(null);

  const currentQ = ALL_TEAM_BATTLE_QUESTIONS[questionIdx] ?? ALL_TEAM_BATTLE_QUESTIONS[0];
  const currentRealm = REALM_MAP[currentQ.realmId];

  // Look up if current question already has a recorded attempt in this session
  const existingAttemptForQuestion = useMemo(() => {
    for (let i = session.attempts.length - 1; i >= 0; i--) {
      if (session.attempts[i].questionId === currentQ.id) {
        return session.attempts[i];
      }
    }
    return null;
  }, [session.attempts, currentQ.id]);

  const isAlreadyResolved =
    session.resolvedQuestionIds.includes(currentQ.id) || Boolean(existingAttemptForQuestion);

  const [phase, setPhase] = useState<QuestionPhase>(() =>
    isAlreadyResolved ? 'resolved' : 'idle',
  );
  const [selectedTeamId, setSelectedTeamId] = useState<TeamId | null>(
    existingAttemptForQuestion?.teamId ?? null,
  );
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(
    existingAttemptForQuestion?.selectedChoiceId ?? null,
  );
  const [timeLeftSec, setTimeLeftSec] = useState<number>(QUESTION_TIMER_SECONDS);
  const [showHint, setShowHint] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [lastAttemptFeedback, setLastAttemptFeedback] = useState<TeamBattleAttempt | null>(
    existingAttemptForQuestion,
  );
  const [celebratingTeam, setCelebratingTeam] = useState<{
    teamId: TeamId;
    delta: number;
    nonce: number;
  } | null>(null);

  const animTimerRef = useRef<number | null>(null);
  const timeoutPlayedRef = useRef(false);

  // Sync active realm to 3D scene whenever question or stage summary changes
  useEffect(() => {
    onActiveRealmChange(stageSummaryRealm ?? currentQ.realmId);
  }, [currentQ.realmId, stageSummaryRealm, onActiveRealmChange]);

  // Persist session changes to localStorage (scores accumulate continuously across all 3 stages)
  useEffect(() => {
    saveTeamBattleSession({
      ...session,
      currentRealmId: currentQ.realmId,
      currentQuestionIndex: questionIdx,
      updatedAt: Date.now(),
    });
  }, [session, currentQ.realmId, questionIdx]);

  // 30-second countdown timer (ONLY runs when teacher clicks "เริ่มคำถาม")
  useEffect(() => {
    if (phase !== 'active' || stageSummaryRealm !== null) return;
    const id = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          if (!timeoutPlayedRef.current) {
            timeoutPlayedRef.current = true;
            soundEngine.playWrong();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, stageSummaryRealm]);

  // Clear celebration highlight after 2.4s
  useEffect(() => {
    if (!celebratingTeam) return;
    const id = window.setTimeout(() => {
      setCelebratingTeam(null);
    }, 2400);
    return () => window.clearTimeout(id);
  }, [celebratingTeam]);

  useEffect(() => {
    return () => {
      if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
      onTriggerHeroAnim(null);
    };
  }, [onTriggerHeroAnim]);

  const triggerTemporaryHeroAnim = (anim: PlayerAnimState) => {
    if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
    onTriggerHeroAnim(anim);
    animTimerRef.current = window.setTimeout(() => {
      onTriggerHeroAnim(null);
    }, 2200);
  };

  // Realm-local numbering (1..5 per stage)
  const realmQuestions = useMemo(
    () => ALL_TEAM_BATTLE_QUESTIONS.filter((q) => q.realmId === currentQ.realmId),
    [currentQ.realmId],
  );
  const realmLocalIdx = realmQuestions.findIndex((q) => q.id === currentQ.id);
  const isLastQuestionOfCurrentStage = realmLocalIdx === realmQuestions.length - 1;

  const navigateToQuestion = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(ALL_TEAM_BATTLE_QUESTIONS.length - 1, nextIdx));
    const targetQ = ALL_TEAM_BATTLE_QUESTIONS[clamped];
    const priorAttempt = [...session.attempts]
      .reverse()
      .find((a) => a.questionId === targetQ.id);
    const alreadyDone =
      session.resolvedQuestionIds.includes(targetQ.id) || Boolean(priorAttempt);

    setStageSummaryRealm(null);
    setQuestionIdx(clamped);
    setSelectedTeamId(priorAttempt?.teamId ?? null);
    setSelectedChoiceId(priorAttempt?.selectedChoiceId ?? null);
    setLastAttemptFeedback(priorAttempt ?? null);
    setPhase(alreadyDone ? 'resolved' : 'idle');
    setTimeLeftSec(QUESTION_TIMER_SECONDS);
    timeoutPlayedRef.current = false;
    setShowHint(false);
    setConfirmReset(false);
    onTriggerHeroAnim(null);
  };

  // Realm quick-jump (cumulative scores are NEVER reset when switching stages!)
  const handleJumpToRealm = (realmId: RealmId) => {
    soundEngine.playClick();
    const firstIdx = ALL_TEAM_BATTLE_QUESTIONS.findIndex((q) => q.realmId === realmId);
    if (firstIdx >= 0) {
      navigateToQuestion(firstIdx);
    }
  };

  // Control 1: เริ่มคำถาม (Starts 30s countdown manually)
  const handleStartQuestion = () => {
    if (phase === 'resolved' || phase === 'revealed' || stageSummaryRealm !== null) return;
    soundEngine.playClick();
    if (timeLeftSec === 0) {
      setTimeLeftSec(QUESTION_TIMER_SECONDS);
      timeoutPlayedRef.current = false;
    }
    setPhase('active');
  };

  const handleRestartTimer30 = () => {
    soundEngine.playClick();
    setTimeLeftSec(QUESTION_TIMER_SECONDS);
    timeoutPlayedRef.current = false;
    if (phase === 'idle' || phase === 'paused') {
      setPhase('active');
    }
  };

  // Control 2: หยุดคำถาม
  const handlePauseQuestion = () => {
    if (phase !== 'active') return;
    soundEngine.playClick();
    setPhase('paused');
  };

  // Control 3: เลือกกลุ่มที่ได้สิทธิ์ตอบ (manual teacher click after hand-raising)
  const handleSelectTeam = (teamId: TeamId) => {
    if (phase === 'resolved' || phase === 'revealed' || stageSummaryRealm !== null) return;
    soundEngine.playClick();
    setSelectedTeamId(teamId);
  };

  // Choice click helper
  const handleSelectChoice = (choiceId: string) => {
    if (phase !== 'active' || stageSummaryRealm !== null) return;
    soundEngine.playClick();
    setSelectedChoiceId(choiceId);
  };

  // Control 4: บันทึกคำตอบ
  const handleRecordAnswer = () => {
    if (phase !== 'active' || !selectedTeamId || !selectedChoiceId) return;
    if (isAlreadyResolved) return;

    const chosenOption = currentQ.choices.find((c) => c.id === selectedChoiceId);
    const chosenIdx = currentQ.choices.findIndex((c) => c.id === selectedChoiceId);
    const chosenLetter = THAI_CHOICE_LETTERS[chosenIdx] ?? '';
    const isCorrect = selectedChoiceId === currentQ.correctChoiceId;
    const pointsAwarded = isCorrect ? currentQ.source.points : 0;

    const attempt: TeamBattleAttempt = {
      id: `tba_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      questionId: currentQ.id,
      realmId: currentQ.realmId,
      topic: currentQ.source.topic,
      prompt: currentQ.source.prompt,
      teamId: selectedTeamId,
      teamName: TEAM_DEFINITIONS[selectedTeamId].name,
      selectedChoiceId,
      selectedLabel: chosenOption
        ? `ข้อ ${chosenLetter} (${chosenOption.label})`
        : `ข้อ ${chosenLetter}`,
      correctChoiceId: currentQ.correctChoiceId,
      correctDisplay: `ข้อ ${currentQ.correctLetter} (${currentQ.correctDisplay})`,
      isCorrect,
      pointsAwarded,
      timeSpentSec: Math.max(1, QUESTION_TIMER_SECONDS - timeLeftSec),
      timestamp: Date.now(),
    };

    setSession((prev) => {
      const prevTeam = prev.teams[selectedTeamId];
      const nextTeam = {
        ...prevTeam,
        score: prevTeam.score + pointsAwarded,
        correctCount: prevTeam.correctCount + (isCorrect ? 1 : 0),
        wrongCount: prevTeam.wrongCount + (isCorrect ? 0 : 1),
        medals: prevTeam.medals + (isCorrect ? 1 : 0),
      };
      return {
        ...prev,
        updatedAt: Date.now(),
        teams: {
          ...prev.teams,
          [selectedTeamId]: nextTeam,
        },
        attempts: [...prev.attempts, attempt],
        resolvedQuestionIds: prev.resolvedQuestionIds.includes(currentQ.id)
          ? prev.resolvedQuestionIds
          : [...prev.resolvedQuestionIds, currentQ.id],
      };
    });

    setLastAttemptFeedback(attempt);
    setPhase('resolved');

    if (isCorrect) {
      soundEngine.playCorrect();
      triggerTemporaryHeroAnim('happy');
      setCelebratingTeam({
        teamId: selectedTeamId,
        delta: pointsAwarded,
        nonce: Date.now(),
      });
    } else {
      soundEngine.playWrong();
      triggerTemporaryHeroAnim('sad');
    }
  };

  // Control 5: เปิดเฉลย
  const handleRevealAnswer = () => {
    if (phase === 'resolved' || phase === 'revealed' || stageSummaryRealm !== null) return;
    soundEngine.playClick();
    setPhase('revealed');
    setSession((prev) => ({
      ...prev,
      updatedAt: Date.now(),
      resolvedQuestionIds: prev.resolvedQuestionIds.includes(currentQ.id)
        ? prev.resolvedQuestionIds
        : [...prev.resolvedQuestionIds, currentQ.id],
    }));
  };

  // Control 6: ข้ามคำถาม
  const handleSkipQuestion = () => {
    soundEngine.playClick();
    setSession((prev) => ({
      ...prev,
      updatedAt: Date.now(),
      skippedQuestionIds: prev.skippedQuestionIds.includes(currentQ.id)
        ? prev.skippedQuestionIds
        : [...prev.skippedQuestionIds, currentQ.id],
    }));
    if (isLastQuestionOfCurrentStage) {
      soundEngine.playUnlockRealm();
      setStageSummaryRealm(currentQ.realmId);
    } else if (questionIdx < ALL_TEAM_BATTLE_QUESTIONS.length - 1) {
      navigateToQuestion(questionIdx + 1);
    }
  };

  // Control 7: คำถามถัดไป (If finished 5th question of a stage -> show Per-Stage Summary first!)
  const handleNextQuestion = () => {
    soundEngine.playClick();
    if (stageSummaryRealm !== null) {
      const stageOrderIdx = REALMS.findIndex((r) => r.id === stageSummaryRealm);
      if (stageOrderIdx >= 0 && stageOrderIdx < REALMS.length - 1) {
        const nextRealm = REALMS[stageOrderIdx + 1];
        const nextIdx = ALL_TEAM_BATTLE_QUESTIONS.findIndex((q) => q.realmId === nextRealm.id);
        if (nextIdx >= 0) {
          navigateToQuestion(nextIdx);
          return;
        }
      }
      handleEndCompetition();
      return;
    }

    if (isLastQuestionOfCurrentStage) {
      soundEngine.playUnlockRealm();
      setStageSummaryRealm(currentQ.realmId);
      return;
    }

    if (questionIdx < ALL_TEAM_BATTLE_QUESTIONS.length - 1) {
      navigateToQuestion(questionIdx + 1);
    }
  };

  // Control 8: ย้อนกลับ
  const handlePrevQuestion = () => {
    soundEngine.playClick();
    if (stageSummaryRealm !== null) {
      setStageSummaryRealm(null);
      return;
    }
    if (questionIdx > 0) {
      navigateToQuestion(questionIdx - 1);
    }
  };

  // Control 9: รีเซ็ตคะแนน (only via explicit teacher confirmation)
  const handleConfirmResetScores = () => {
    soundEngine.playClick();
    const fresh = createFreshTeamBattleSession();
    setSession(fresh);
    saveTeamBattleSession(fresh);
    setStageSummaryRealm(null);
    setQuestionIdx(0);
    setSelectedTeamId(null);
    setSelectedChoiceId(null);
    setLastAttemptFeedback(null);
    setPhase('idle');
    setTimeLeftSec(QUESTION_TIMER_SECONDS);
    timeoutPlayedRef.current = false;
    setShowHint(false);
    setConfirmReset(false);
    onTriggerHeroAnim(null);
  };

  // Control 10: จบการแข่งขัน
  const handleEndCompetition = () => {
    soundEngine.playBossVictory();
    onTriggerHeroAnim('victory');
    const summary = buildTeamBattleMatchSummary(session);
    saveTeamBattleMatch(summary);
    onFinishMatch(summary);
  };

  // Progress bar reference target
  const highestScore = Math.max(
    400,
    ...TEAM_ORDER.map((id) => session.teams[id].score),
  );

  const canRecordAnswer =
    phase === 'active' &&
    stageSummaryRealm === null &&
    !isAlreadyResolved &&
    selectedTeamId !== null &&
    selectedChoiceId !== null;

  const timerPercent = Math.round((timeLeftSec / QUESTION_TIMER_SECONDS) * 100);
  const timerColorClass =
    timeLeftSec === 0
      ? 'text-rose-400 border-rose-500/80 bg-rose-950/70'
      : timeLeftSec <= 10
        ? 'text-amber-300 border-amber-500/80 bg-amber-950/60'
        : 'text-emerald-300 border-slate-700 bg-slate-900';

  const stageSummaryData = useMemo(() => {
    if (!stageSummaryRealm) return null;
    const realmDef = REALM_MAP[stageSummaryRealm];
    const realmIdx = REALMS.findIndex((r) => r.id === stageSummaryRealm);
    const nextRealm = realmIdx >= 0 && realmIdx < REALMS.length - 1 ? REALMS[realmIdx + 1] : null;
    const stageStats = computeStageBreakdown(stageSummaryRealm, session.attempts);
    const cumulativeRankings = computeTeamRankings(session.teams);
    return {
      realmDef,
      nextRealm,
      stageStats,
      cumulativeRankings,
    };
  }, [stageSummaryRealm, session.attempts, session.teams]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4 lg:p-5 gap-3 overflow-y-auto custom-scrollbar pointer-events-none">
      {/* TOP BAR: Title, 3-Stage Selector, Utilities */}
      <header className="w-full max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-xl bg-slate-950/92 border border-slate-700/85 pointer-events-auto shadow-lg">
        <div className="flex items-center gap-3 min-w-0">
          <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-display font-bold text-sm sm:text-base text-white truncate">
              พิชิตอาณาจักรเศษส่วนและทศนิยม · แข่งขัน 4 ทีม (3 ด่าน 15 ข้อ)
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              จับเวลาข้อละ 30 วินาที · คะแนนสะสมต่อเนื่องทั้ง 3 ด่าน
            </div>
          </div>
        </div>

        {/* 3 Stages Quick Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
          {REALMS.map((r) => {
            const isCurrent = (stageSummaryRealm ?? currentQ.realmId) === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleJumpToRealm(r.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700'
                }`}
              >
                ด่าน {r.order}: {r.title} (5 ข้อ)
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenHandbook}
            className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">คู่มือ ป.6</span>
          </button>
          <button
            type="button"
            onClick={onOpenTeacherReport}
            className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">รายงานครู</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
            aria-label={isMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
            title={isMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onReturnHome}
            className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">หน้าหลัก</span>
          </button>
        </div>
      </header>

      {/* REAL-TIME 4-TEAM SCOREBOARD (Always Visible Across All 3 Stages) */}
      <section
        aria-label="ตารางคะแนน 4 กลุ่มแบบเรียลไทม์"
        className="w-full max-w-[1440px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 pointer-events-auto"
      >
        {TEAM_ORDER.map((teamId) => {
          const def = TEAM_DEFINITIONS[teamId];
          const state = session.teams[teamId];
          const Icon = TEAM_ICON_MAP[teamId];
          const isSelected = selectedTeamId === teamId && stageSummaryRealm === null;
          const isCelebrating = celebratingTeam?.teamId === teamId;
          const pct = Math.min(100, Math.round((state.score / highestScore) * 100));

          return (
            <button
              key={teamId}
              type="button"
              onClick={() => handleSelectTeam(teamId)}
              className={`relative text-left rounded-xl p-3 sm:p-3.5 border transition-all cursor-pointer ${
                isSelected
                  ? `${def.activeRingClass} shadow-xl`
                  : 'bg-slate-950/90 hover:bg-slate-900/95 border-slate-700/85'
              }`}
            >
              {isCelebrating && (
                <div className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-md bg-emerald-500 text-slate-950 text-xs font-extrabold font-mono-num shadow-md flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />+{celebratingTeam.delta}
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${def.badgeBgClass}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className={`font-display font-bold text-sm sm:text-base truncate ${def.textClass}`}>
                      {def.name}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      ถูก {state.correctCount} · ผิด {state.wrongCount}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-2xl sm:text-3xl font-extrabold text-white font-mono-num leading-none">
                    {state.score.toLocaleString()}
                  </div>
                  <div className="mt-1 inline-flex items-center justify-end gap-1 text-[11px] text-amber-300 font-mono-num">
                    <Medal className="w-3 h-3" />
                    {state.medals} เหรียญ
                  </div>
                </div>
              </div>

              <div className="mt-2.5 h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${def.barClass}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {isSelected && (
                <div className="mt-1.5 text-[11px] font-semibold text-amber-200 flex items-center gap-1">
                  <Hand className="w-3 h-3" />
                  ได้สิทธิ์ตอบคำถามข้อนี้
                </div>
              )}
            </button>
          );
        })}
      </section>

      {/* MAIN STAGE: QUESTION OR PER-STAGE SUMMARY + TEACHER CONTROL PANEL */}
      <main className="w-full max-w-[1440px] mx-auto flex-1 grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch pointer-events-none">
        {/* LEFT / CENTER (8 cols) */}
        {stageSummaryData ? (
          /* PER-STAGE SUMMARY SCREEN AFTER COMPLETING 5 QUESTIONS */
          <section className="xl:col-span-8 flex flex-col justify-between rounded-2xl bg-slate-950/94 border border-amber-400/70 p-5 sm:p-7 gap-5 pointer-events-auto shadow-2xl">
            <div className="text-center space-y-2 pb-4 border-b border-slate-800">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/60 mx-auto">
                <Award className="w-8 h-8 text-amber-300" />
              </div>
              <div className={`text-sm font-bold ${stageSummaryData.realmDef.badgeColorClass}`}>
                จบด่านที่ {stageSummaryData.realmDef.order} ครบทั้ง 5 ข้อแล้ว!
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                สรุปคะแนนประจำด่าน: {stageSummaryData.realmDef.title}
              </h2>
              <p className="text-sm text-slate-300">
                คะแนนสะสมของทั้ง 4 ทีมจะถูกนำไปรวมต่อเนื่องในด่านถัดไปโดยไม่รีเซ็ต
              </p>
            </div>

            {/* Stage + Cumulative Score Comparison Table */}
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-950 text-slate-300 text-xs">
                    <tr>
                      <th className="py-3 px-4">อันดับปัจจุบัน</th>
                      <th className="py-3 px-4">กลุ่ม</th>
                      <th className="py-3 px-4 text-right">คะแนนที่ได้ในด่านนี้</th>
                      <th className="py-3 px-4 text-right">ถูก / ผิด (ด่านนี้)</th>
                      <th className="py-3 px-4 text-right">คะแนนสะสมรวม</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {stageSummaryData.cumulativeRankings.map((entry) => {
                      const st = stageSummaryData.stageStats[entry.definition.id];
                      return (
                        <tr key={entry.definition.id} className="hover:bg-slate-800/50">
                          <td className="py-3.5 px-4 font-mono-num font-extrabold text-amber-300 text-base">
                            #{entry.rank}
                          </td>
                          <td className={`py-3.5 px-4 font-bold text-base ${entry.definition.textClass}`}>
                            {entry.definition.name}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num font-bold text-emerald-300">
                            +{st.stageScore.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num text-slate-200">
                            <span className="text-emerald-400">ถูก {st.stageCorrect}</span>
                            {' · '}
                            <span className="text-rose-400">ผิด {st.stageWrong}</span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num font-extrabold text-white text-lg">
                            {entry.state.score.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Stage Transition Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStageSummaryRealm(null)}
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                ทบทวนคำถามด่านนี้
              </button>

              {stageSummaryData.nextRealm ? (
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="px-6 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base inline-flex items-center gap-2 cursor-pointer shadow-lg"
                >
                  ไปด่านที่ {stageSummaryData.nextRealm.order}: {stageSummaryData.nextRealm.title}
                  <ArrowRight className="w-5 h-5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleEndCompetition}
                  className="px-6 py-3.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-extrabold text-base inline-flex items-center gap-2 cursor-pointer shadow-lg"
                >
                  <Trophy className="w-5 h-5 text-amber-300" />
                  ดูตารางสรุปผลครบ 15 ข้อ & ประกาศผู้ชนะ
                </button>
              )}
            </div>
          </section>
        ) : (
          /* ACTIVE QUESTION STAGE */
          <section className="xl:col-span-8 flex flex-col justify-between rounded-2xl bg-slate-950/92 border border-slate-700/90 p-4 sm:p-6 gap-4 pointer-events-auto shadow-2xl">
            {/* Question Metadata Header + 30s Countdown Timer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="space-y-0.5">
                <div className={`text-xs sm:text-sm font-semibold ${currentRealm.badgeColorClass}`}>
                  ด่านที่ {currentRealm.order}: {currentRealm.title} · {currentRealm.npcName}
                </div>
                <div className="text-xs sm:text-sm text-slate-300 font-mono-num">
                  ข้อที่ {realmLocalIdx + 1}/{realmQuestions.length} (รวมข้อ {questionIdx + 1}/
                  {ALL_TEAM_BATTLE_QUESTIONS.length}) · {TOPIC_LABELS[currentQ.source.topic]} ·{' '}
                  <span className="text-amber-300 font-bold">+{currentQ.source.points} คะแนน</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                {/* Phase Label */}
                <div className="text-xs sm:text-sm font-semibold">
                  {phase === 'idle' && (
                    <span className="text-slate-300">รอครูกด &quot;เริ่มคำถาม&quot;</span>
                  )}
                  {phase === 'active' && timeLeftSec > 0 && (
                    <span className="text-emerald-300">กำลังจับเวลา 30 วินาที</span>
                  )}
                  {phase === 'active' && timeLeftSec === 0 && (
                    <span className="text-rose-300 font-bold">หมดเวลา 30 วินาที!</span>
                  )}
                  {phase === 'paused' && (
                    <span className="text-amber-300">หยุดเวลาชั่วคราว</span>
                  )}
                  {phase === 'resolved' && (
                    <span className="text-sky-300">บันทึกผลแล้ว</span>
                  )}
                  {phase === 'revealed' && (
                    <span className="text-purple-300">เปิดเฉลยแล้ว</span>
                  )}
                </div>

                {/* 30-Second Countdown Clock */}
                <div
                  className={`px-3.5 py-1.5 rounded-lg border text-base sm:text-lg font-mono-num font-extrabold inline-flex items-center gap-2 ${timerColorClass}`}
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>{formatCountdown(timeLeftSec)}</span>
                </div>

                {phase === 'active' && timeLeftSec === 0 && (
                  <button
                    type="button"
                    onClick={handleRestartTimer30}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold cursor-pointer"
                  >
                    เริ่ม 30 วิใหม่
                  </button>
                )}
              </div>
            </div>

            {/* 30s Timer Visual Progress Bar */}
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden -mt-2">
              <div
                className={`h-full transition-all duration-500 ${
                  timeLeftSec === 0
                    ? 'bg-rose-500'
                    : timeLeftSec <= 10
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
                style={{ width: `${timerPercent}%` }}
              />
            </div>

            {/* Question Prompt & Math Display */}
            <div className="rounded-xl bg-slate-900/95 border border-slate-800 p-5 sm:p-7 text-center space-y-4">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white leading-snug">
                {currentQ.source.prompt}
              </h2>

              {currentQ.source.promptMath && (
                <div className="py-2 flex items-center justify-center text-amber-300">
                  <div className="scale-110 sm:scale-125">
                    <MathDisplay value={currentQ.source.promptMath} size="xl" />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  {showHint ? 'ซ่อนคำใบ้ / ภาพประกอบ' : 'แสดงคำใบ้ / ภาพประกอบ'}
                </button>
              </div>

              {showHint && (
                <div className="pt-3 border-t border-slate-800 space-y-3 text-left max-w-2xl mx-auto">
                  <div className="text-sm sm:text-base text-sky-200 bg-sky-950/60 border border-sky-800/70 rounded-lg p-3.5">
                    <span className="font-bold text-sky-300">คำใบ้: </span>
                    {currentQ.source.hint}
                  </div>
                  {currentQ.source.visualFraction && (
                    <FractionVisualBar
                      numerator={currentQ.source.visualFraction.numerator}
                      denominator={currentQ.source.visualFraction.denominator}
                    />
                  )}
                </div>
              )}
            </div>

            {/* 4 Large Choice Cards: ก ข ค ง */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {currentQ.choices.map((choice, idx) => {
                const letter = THAI_CHOICE_LETTERS[idx];
                const isSelected = selectedChoiceId === choice.id;
                const isCorrectChoice = choice.id === currentQ.correctChoiceId;
                const showSolution = phase === 'resolved' || phase === 'revealed';

                let cardStyle =
                  'bg-slate-900 hover:bg-slate-800 border-slate-700 text-white';

                if (showSolution) {
                  if (isCorrectChoice) {
                    cardStyle = 'bg-emerald-950/85 border-emerald-400 text-emerald-50 shadow-lg';
                  } else if (isSelected && !isCorrectChoice) {
                    cardStyle = 'bg-rose-950/85 border-rose-400 text-rose-100';
                  } else {
                    cardStyle = 'bg-slate-900/60 border-slate-800 text-slate-400';
                  }
                } else if (isSelected) {
                  cardStyle = 'bg-amber-500/20 border-amber-400 text-white shadow-lg';
                }

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={phase !== 'active'}
                    onClick={() => handleSelectChoice(choice.id)}
                    className={`min-h-[76px] sm:min-h-[88px] p-4 rounded-xl border-2 flex items-center justify-between gap-4 transition-all ${
                      phase === 'active' ? 'cursor-pointer' : 'cursor-default'
                    } ${cardStyle}`}
                  >
                    <span
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-display font-extrabold text-xl shrink-0 ${
                        showSolution && isCorrectChoice
                          ? 'bg-emerald-400 text-slate-950'
                          : isSelected
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-amber-300'
                      }`}
                    >
                      {letter}
                    </span>

                    <span className="flex-1 flex items-center justify-center text-center">
                      {choice.math ? (
                        <MathDisplay value={choice.math} size="lg" />
                      ) : (
                        <span className="font-bold text-lg sm:text-xl leading-snug">
                          {choice.label}
                        </span>
                      )}
                    </span>

                    <span className="w-6 flex justify-end shrink-0">
                      {showSolution && isCorrectChoice && (
                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                      )}
                      {showSolution && isSelected && !isCorrectChoice && (
                        <XCircle className="w-6 h-6 text-rose-400" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Feedback & Step-by-Step Solution Banner */}
            {(phase === 'resolved' || phase === 'revealed') && (
              <div
                className={`p-4 sm:p-5 rounded-xl border space-y-2 ${
                  phase === 'revealed'
                    ? 'bg-sky-950/70 border-sky-500/70 text-sky-100'
                    : lastAttemptFeedback?.isCorrect
                      ? 'bg-emerald-950/75 border-emerald-500/80 text-emerald-50'
                      : 'bg-rose-950/75 border-rose-500/80 text-rose-50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-base sm:text-lg">
                    {phase === 'revealed' ? (
                      <>
                        <Eye className="w-5 h-5 text-sky-300 shrink-0" />
                        <span>
                          เฉลยคำตอบที่ถูกต้อง: ข้อ {currentQ.correctLetter} ({currentQ.correctDisplay})
                        </span>
                      </>
                    ) : lastAttemptFeedback?.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        <span>
                          {lastAttemptFeedback.teamName} ตอบถูกต้อง! ได้รับ{' '}
                          {lastAttemptFeedback.pointsAwarded} คะแนน
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                        <span>
                          {lastAttemptFeedback?.teamName ?? 'กลุ่มที่ตอบ'} ตอบไม่ถูกต้อง — เฉลยคือ ข้อ{' '}
                          {currentQ.correctLetter} ({currentQ.correctDisplay})
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {isLastQuestionOfCurrentStage
                      ? `สรุปคะแนนด่านที่ ${currentRealm.order}`
                      : 'ไปข้อถัดไป'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-sm sm:text-base font-mono-num bg-slate-950/70 border border-slate-800 rounded-lg px-3.5 py-2.5">
                  <span className="font-bold text-amber-300">วิธีคิด: </span>
                  {currentQ.source.explanation}
                </div>
              </div>
            )}
          </section>
        )}

        {/* RIGHT (4 cols): TEACHER CONTROL PANEL (All 10 Mandatory Controls) */}
        <aside className="xl:col-span-4 rounded-2xl bg-slate-950/94 border border-slate-700/90 p-4 sm:p-5 flex flex-col justify-between gap-4 pointer-events-auto shadow-2xl">
          <div className="space-y-4">
            <div className="pb-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-white">
                แผงควบคุมเกมสำหรับครู
              </h3>
              <span className="text-xs text-slate-400 font-mono-num">
                ตอบแล้ว {session.attempts.length}/15 ข้อ
              </span>
            </div>

            {/* 1 & 2. Start / Stop Question (30s Manual Timer) */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">
                1. ควบคุมคำถามและจับเวลา 30 วินาที
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={
                    stageSummaryRealm !== null ||
                    phase === 'active' ||
                    phase === 'resolved' ||
                    phase === 'revealed'
                  }
                  onClick={handleStartQuestion}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  เริ่มคำถาม
                </button>
                <button
                  type="button"
                  disabled={stageSummaryRealm !== null || phase !== 'active'}
                  onClick={handlePauseQuestion}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Pause className="w-4 h-4 fill-current" />
                  หยุดคำถาม
                </button>
              </div>
            </div>

            {/* 3. Select Team After Hand-Raising */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Hand className="w-3.5 h-3.5 text-amber-300" />
                2. เลือกกลุ่มที่ได้สิทธิ์ตอบ (ตามการยกมือ)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TEAM_ORDER.map((teamId) => {
                  const def = TEAM_DEFINITIONS[teamId];
                  const Icon = TEAM_ICON_MAP[teamId];
                  const active = selectedTeamId === teamId && stageSummaryRealm === null;
                  return (
                    <button
                      key={teamId}
                      type="button"
                      disabled={
                        stageSummaryRealm !== null || phase === 'resolved' || phase === 'revealed'
                      }
                      onClick={() => handleSelectTeam(teamId)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        active
                          ? `${def.activeRingClass} text-white`
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${def.textClass}`} />
                      <span className="truncate">{def.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Record Answer & 5. Reveal Solution */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">
                3. ตรวจและบันทึกคำตอบ (ตัวเลือก ก–ง)
              </div>

              {stageSummaryRealm === null && phase === 'idle' && (
                <div className="text-xs text-amber-200 bg-amber-950/40 border border-amber-800/60 rounded-lg px-3 py-2">
                  กดปุ่ม <span className="font-bold">เริ่มคำถาม</span> เพื่อเริ่มนับถอยหลัง 30 วินาที แล้วเลือกกลุ่ม + ตัวเลือก ก–ง
                </div>
              )}

              {stageSummaryRealm === null &&
                phase === 'active' &&
                (!selectedTeamId || !selectedChoiceId) && (
                  <div className="text-xs text-sky-200 bg-sky-950/40 border border-sky-800/60 rounded-lg px-3 py-2">
                    {!selectedTeamId && !selectedChoiceId
                      ? 'เลือกกลุ่มที่ยกมือตอบ และคลิกตัวเลือก ก/ข/ค/ง ที่กลุ่มตอบ'
                      : !selectedTeamId
                        ? 'กรุณาเลือกกลุ่มที่ได้สิทธิ์ตอบ'
                        : 'กรุณาคลิกตัวเลือก ก/ข/ค/ง ที่กลุ่มตอบ'}
                  </div>
                )}

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={!canRecordAnswer}
                  onClick={handleRecordAnswer}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  บันทึกคำตอบ
                </button>

                <button
                  type="button"
                  disabled={
                    stageSummaryRealm !== null || phase === 'resolved' || phase === 'revealed'
                  }
                  onClick={handleRevealAnswer}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-sky-200 border border-slate-700 font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-sky-400" />
                  เปิดเฉลย
                </button>
              </div>
            </div>

            {/* 6, 7, 8. Navigation: Back, Skip, Next */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">4. เลื่อนข้อคำถาม / ด่าน</div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={questionIdx === 0 && stageSummaryRealm === null}
                  onClick={handlePrevQuestion}
                  className="min-h-[42px] px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-100 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  ย้อนกลับ
                </button>

                <button
                  type="button"
                  disabled={stageSummaryRealm !== null}
                  onClick={handleSkipQuestion}
                  className="min-h-[42px] px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-amber-200 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  ข้ามคำถาม
                </button>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="min-h-[42px] px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-200 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  {stageSummaryRealm !== null
                    ? stageSummaryData?.nextRealm
                      ? 'ด่านถัดไป'
                      : 'สรุปผลรวม'
                    : isLastQuestionOfCurrentStage
                      ? 'สรุปด่านนี้'
                      : 'คำถามถัดไป'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 9 & 10. Reset Scores (with Confirmation) & End Competition */}
          <div className="pt-3 border-t border-slate-800 space-y-2.5">
            {!confirmReset ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-200 hover:text-rose-200 border border-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  รีเซ็ตคะแนน
                </button>

                <button
                  type="button"
                  onClick={handleEndCompetition}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-lg"
                >
                  <Flag className="w-4 h-4" />
                  จบการแข่งขัน
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-rose-950/75 border border-rose-600/80 space-y-2">
                <div className="text-xs font-semibold text-rose-100">
                  ยืนยันรีเซ็ตคะแนนทั้ง 4 กลุ่มและเริ่มด่านที่ 1 ข้อที่ 1 ใหม่?
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmResetScores}
                    className="flex-1 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                  >
                    ยืนยันรีเซ็ต
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
              <span>บันทึกอัตโนมัติในเบราว์เซอร์</span>
              <button
                type="button"
                onClick={onReturnHome}
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
                ออกสู่หน้าหลัก
              </button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
