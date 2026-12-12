import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Delete,
  Gem,
  Heart,
  HelpCircle,
  RotateCcw,
  Shield,
  Skull,
  Star,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { getQuestionsForRealm } from '../data/questionBank';
import { REALM_MAP } from '../data/realms';
import {
  MathQuestion,
  PlayerAnimState,
  QuestionAttempt,
  RealmId,
} from '../types/game';
import { ValidationResult, validateAnswer } from '../utils/mathValidator';
import { soundEngine } from '../utils/soundEngine';
import { FractionVisualBar, MathDisplay } from './MathDisplay';

interface ChallengeModalProps {
  realmId: RealmId;
  onTriggerHeroAnim: (anim: PlayerAnimState | null) => void;
  onCompleteRealm: (
    realmId: RealmId,
    sessionScore: number,
    attempts: QuestionAttempt[],
    passed: boolean,
  ) => { newlyUnlockedRealm: RealmId | null };
  onClose: () => void;
}

export function ChallengeModal({
  realmId,
  onTriggerHeroAnim,
  onCompleteRealm,
  onClose,
}: ChallengeModalProps) {
  const realm = REALM_MAP[realmId];
  const [runNonce, setRunNonce] = useState(0);
  const questions = useMemo(
    () => getQuestionsForRealm(realmId, realm.questionCount),
    [realmId, realm.questionCount, runNonce],
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string>('');
  const [decimalInput, setDecimalInput] = useState<string>('');
  const [fracWhole, setFracWhole] = useState<string>('');
  const [fracNum, setFracNum] = useState<string>('');
  const [fracDen, setFracDen] = useState<string>('');

  const [showHint, setShowHint] = useState(false);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [streak, setStreak] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [baseScore, setBaseScore] = useState(0);
  const [bonusScore, setBonusScore] = useState(0);
  const [attempts, setAttempts] = useState<QuestionAttempt[]>([]);
  const [playerHp, setPlayerHp] = useState(realm.isBoss ? 4 : 5);
  const [bossHp, setBossHp] = useState(realm.questionCount);
  const [finished, setFinished] = useState(false);
  const [unlockedNext, setUnlockedNext] = useState<RealmId | null>(null);

  const questionStartRef = useRef<number>(Date.now());
  const hasRecordedRunRef = useRef<boolean>(false);
  const currentQ: MathQuestion | undefined = questions[currentIdx];

  const resetInputs = () => {
    setSelectedChoice('');
    setDecimalInput('');
    setFracWhole('');
    setFracNum('');
    setFracDen('');
    setShowHint(false);
    setValidation(null);
    questionStartRef.current = Date.now();
  };

  const handleSubmit = (overrideChoiceId?: string) => {
    if (!currentQ || validation) return;

    let rawInput: string | { whole?: string; numerator: string; denominator: string } = '';
    if (currentQ.inputMode === 'choice') {
      rawInput = overrideChoiceId ?? selectedChoice;
      if (!rawInput) return;
      setSelectedChoice(rawInput);
    } else if (currentQ.inputMode === 'decimal-input') {
      if (!decimalInput.trim()) return;
      rawInput = decimalInput;
    } else {
      if (!fracNum.trim() || !fracDen.trim()) return;
      rawInput = {
        whole: fracWhole,
        numerator: fracNum,
        denominator: fracDen,
      };
    }

    const res = validateAnswer(currentQ, rawInput);
    setValidation(res);

    const timeSpentSec = Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000));
    const nextAttempt: QuestionAttempt = {
      questionId: currentQ.id,
      realmId,
      topic: currentQ.topic,
      prompt: currentQ.prompt,
      userAnswer: res.formattedUserAnswer,
      correctAnswer: currentQ.correctDisplay,
      isCorrect: res.isCorrect,
      timeSpentSec,
      timestamp: Date.now(),
    };
    setAttempts((prev) => [...prev, nextAttempt]);

    if (res.isCorrect) {
      soundEngine.playCorrect();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      const streakBonus = nextStreak >= 3 ? 30 : nextStreak === 2 ? 15 : 0;
      const hintPenalty = showHint ? 20 : 0;
      const qBase = Math.max(50, currentQ.points - hintPenalty);
      const earned = qBase + streakBonus;
      setBaseScore((b) => b + qBase);
      setBonusScore((bn) => bn + streakBonus);
      setSessionScore((s) => s + earned);
      if (realm.isBoss) {
        setBossHp((hp) => Math.max(0, hp - 1));
      }
      onTriggerHeroAnim('happy');
    } else {
      soundEngine.playWrong();
      setStreak(0);
      setPlayerHp((hp) => Math.max(0, hp - 1));
      onTriggerHeroAnim('sad');
    }
  };

  const handleNext = () => {
    onTriggerHeroAnim(null);
    const outOfHp = playerHp <= 0;
    const isLast = currentIdx >= questions.length - 1;

    if (outOfHp || isLast) {
      if (hasRecordedRunRef.current) return;
      hasRecordedRunRef.current = true;

      const correctCount = attempts.filter((a) => a.isCorrect).length;
      const passThreshold = Math.ceil(questions.length * 0.6);
      const passed = !outOfHp && correctCount >= passThreshold;

      if (passed) {
        if (realm.isBoss) soundEngine.playBossVictory();
        else soundEngine.playUnlockRealm();
        onTriggerHeroAnim('victory');
      }

      const result = onCompleteRealm(realmId, sessionScore, attempts, passed);
      setUnlockedNext(result.newlyUnlockedRealm);
      setFinished(true);
      return;
    }

    setCurrentIdx((i) => i + 1);
    resetInputs();
  };

  const handleRetry = () => {
    onTriggerHeroAnim(null);
    hasRecordedRunRef.current = false;
    setRunNonce((n) => n + 1);
    setCurrentIdx(0);
    setStreak(0);
    setSessionScore(0);
    setBaseScore(0);
    setBonusScore(0);
    setAttempts([]);
    setPlayerHp(realm.isBoss ? 4 : 5);
    setBossHp(realm.questionCount);
    setFinished(false);
    setUnlockedNext(null);
    resetInputs();
  };

  const handleClose = () => {
    onTriggerHeroAnim(null);
    onClose();
  };

  const appendKeypad = (char: string) => {
    if (validation) return;
    if (char === 'DEL') {
      setDecimalInput((v) => v.slice(0, -1));
      return;
    }
    if (char === '.' && decimalInput.includes('.')) return;
    if (decimalInput.length >= 8) return;
    setDecimalInput((v) => v + char);
  };

  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const accuracy = attempts.length > 0 ? Math.round((correctCount / attempts.length) * 100) : 0;
  const passedSummary = playerHp > 0 && correctCount >= Math.ceil(questions.length * 0.6);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-slate-950/78">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-950/60">
          <div className="min-w-0">
            <div className={`text-xs font-medium ${realm.badgeColorClass}`}>
              {realm.subtitle} · {realm.npcName}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white truncate">{realm.title}</h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right font-mono-num">
              <div className="text-xs text-slate-400">คะแนนด่าน</div>
              <div className="text-sm font-bold text-amber-300">{sessionScore}</div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="ออกจากด่าน"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {finished ? (
          <div className="p-6 overflow-y-auto custom-scrollbar text-center space-y-5">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 mx-auto">
              {passedSummary ? (
                <Trophy className="w-9 h-9 text-amber-400" />
              ) : (
                <Shield className="w-9 h-9 text-sky-400" />
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="text-2xl font-extrabold text-white">
                {passedSummary
                  ? realm.isBoss
                    ? 'พิชิตราชาปีศาจแห่งความผิดพลาดสำเร็จ!'
                    : 'ผ่านภารกิจประจำดินแดนสำเร็จ!'
                  : 'เกือบผ่านแล้ว! ลองฝึกใหม่อีกครั้งนะ'}
              </h3>
              <p className="text-sm text-slate-300">
                {passedSummary
                  ? `ได้รับ ${realm.gemName}`
                  : 'ต้องตอบถูกอย่างน้อย 60% และรักษาพลังชีวิตไว้เพื่อผ่านด่าน'}
              </p>
            </div>

            {passedSummary && (
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3].map((s) => {
                  const earnedStars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
                  return (
                    <Star
                      key={s}
                      className={`w-8 h-8 ${
                        s <= earnedStars
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-700'
                      }`}
                    />
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-xs text-slate-400">คะแนนที่ได้</div>
                <div className="text-xl font-bold text-amber-300 font-mono-num">{sessionScore}</div>
                <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                  พื้นฐาน {baseScore} + โบนัส {bonusScore}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-xs text-slate-400">ตอบถูก</div>
                <div className="text-xl font-bold text-emerald-400 font-mono-num">
                  {correctCount}/{attempts.length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="text-xs text-slate-400">ความแม่นยำ</div>
                <div className="text-xl font-bold text-sky-300 font-mono-num">{accuracy}%</div>
              </div>
            </div>

            {unlockedNext && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/70 text-emerald-200 text-sm inline-flex items-center gap-2">
                <Gem className="w-4 h-4 text-emerald-300" />
                ปลดล็อกดินแดนใหม่แล้ว: {REALM_MAP[unlockedNext].title}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleRetry}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                เล่นด่านนี้อีกครั้ง
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                กลับสู่แผนที่ 3 มิติ
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          currentQ && (
            <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar space-y-5">
              {/* Status Bar: Progress, Hearts, Boss HP */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs text-slate-300 font-mono-num">
                  <span>
                    ข้อที่ {currentIdx + 1}/{questions.length}
                  </span>
                  {streak >= 2 && (
                    <span className="text-amber-300 font-semibold">
                      · คอมโบต่อเนื่อง {streak} ข้อ!
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  {/* Player HP Hearts */}
                  <div className="flex items-center gap-1" title="พลังชีวิตผู้เล่น">
                    {Array.from({ length: realm.isBoss ? 4 : 5 }).map((_, i) => (
                      <Heart
                        key={i}
                        className={`w-4 h-4 ${
                          i < playerHp ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Boss HP Bar */}
                  {realm.isBoss && (
                    <div className="flex items-center gap-2">
                      <Skull className="w-4 h-4 text-purple-400" />
                      <div className="w-24 h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                        <div
                          className="h-full bg-rose-500 transition-all duration-300"
                          style={{ width: `${(bossHp / questions.length) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Question Card */}
              <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-4 text-center">
                <p className="text-base sm:text-lg font-semibold text-white leading-relaxed">
                  {currentQ.prompt}
                </p>

                {currentQ.promptMath && (
                  <div className="py-2 flex items-center justify-center text-amber-300">
                    <MathDisplay value={currentQ.promptMath} size="xl" />
                  </div>
                )}

                {showHint && (
                  <div className="pt-2 space-y-3 border-t border-slate-800 text-left">
                    <div className="text-xs sm:text-sm text-sky-200 bg-sky-950/60 border border-sky-800/70 rounded-lg p-3">
                      <span className="font-bold text-sky-300">คำใบ้: </span>
                      {currentQ.hint}
                    </div>
                    {currentQ.visualFraction && (
                      <FractionVisualBar
                        numerator={currentQ.visualFraction.numerator}
                        denominator={currentQ.visualFraction.denominator}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Input Area by Mode */}
              {currentQ.inputMode === 'choice' && currentQ.choices && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQ.choices.map((choice, idx) => {
                    const isSelected = selectedChoice === choice.id;
                    const isCorrectChoice = choice.id === currentQ.correctAnswer;
                    let cardStyle =
                      'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-white';

                    if (validation) {
                      if (isCorrectChoice) {
                        cardStyle = 'bg-emerald-900/70 border-emerald-400 text-emerald-100';
                      } else if (isSelected && !validation.isCorrect) {
                        cardStyle = 'bg-rose-900/70 border-rose-400 text-rose-100';
                      } else {
                        cardStyle = 'bg-slate-900 border-slate-800 text-slate-500';
                      }
                    } else if (isSelected) {
                      cardStyle = 'bg-amber-400/20 border-amber-400 text-white';
                    }

                    return (
                      <button
                        key={choice.id}
                        type="button"
                        disabled={Boolean(validation)}
                        onClick={() => handleSubmit(choice.id)}
                        className={`p-3.5 rounded-xl border-2 flex items-center justify-between gap-3 transition-colors cursor-pointer ${cardStyle}`}
                      >
                        <span className="text-xs font-mono-num font-bold text-slate-400">
                          {['ก', 'ข', 'ค', 'ง'][idx]}.
                        </span>
                        <span className="flex-1 flex items-center justify-center">
                          {choice.math ? (
                            <MathDisplay value={choice.math} size="md" />
                          ) : (
                            <span className="font-semibold text-sm sm:text-base">{choice.label}</span>
                          )}
                        </span>
                        <span className="w-4" />
                      </button>
                    );
                  })}
                </div>
              )}

              {currentQ.inputMode === 'decimal-input' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 max-w-sm mx-auto">
                    <input
                      type="text"
                      inputMode="decimal"
                      disabled={Boolean(validation)}
                      value={decimalInput}
                      onChange={(e) => setDecimalInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSubmit();
                      }}
                      placeholder="พิมพ์คำตอบทศนิยม เช่น 0.75"
                      className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border-2 border-slate-700 text-center text-xl font-mono-num font-bold text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* Tablet/Mobile friendly numeric keypad */}
                  {!validation && (
                    <div className="grid grid-cols-6 gap-1.5 max-w-sm mx-auto">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '.', 'DEL'].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => appendKeypad(k)}
                          className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-mono-num font-semibold text-sm flex items-center justify-center cursor-pointer"
                        >
                          {k === 'DEL' ? <Delete className="w-4 h-4" /> : k}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {currentQ.inputMode === 'fraction-input' && (
                <div className="flex flex-col items-center gap-3">
                  <div className="text-xs text-slate-300">
                    กรอกคำตอบในรูป <span className="text-amber-300 font-semibold">เศษส่วนอย่างต่ำ</span>
                    {currentQ.expectedFraction && currentQ.expectedFraction.whole > 0
                      ? ' (ใส่จำนวนเต็มในช่องหน้าด้วย)'
                      : ''}
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    {currentQ.expectedFraction && currentQ.expectedFraction.whole > 0 && (
                      <div className="flex flex-col items-center">
                        <input
                          type="text"
                          inputMode="numeric"
                          disabled={Boolean(validation)}
                          value={fracWhole}
                          onChange={(e) => setFracWhole(e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="เต็ม"
                          className="w-16 h-12 rounded-xl bg-slate-950 border-2 border-slate-700 text-center text-xl font-mono-num font-bold text-white focus:outline-none focus:border-amber-400"
                        />
                        <span className="text-[11px] text-slate-400 mt-1">จำนวนเต็ม</span>
                      </div>
                    )}

                    <div className="flex flex-col items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        disabled={Boolean(validation)}
                        value={fracNum}
                        onChange={(e) => setFracNum(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="เศษ"
                        className="w-24 h-11 rounded-xl bg-slate-950 border-2 border-slate-700 text-center text-lg font-mono-num font-bold text-white focus:outline-none focus:border-amber-400"
                      />
                      <div className="w-28 h-0.5 bg-slate-400" />
                      <input
                        type="text"
                        inputMode="numeric"
                        disabled={Boolean(validation)}
                        value={fracDen}
                        onChange={(e) => setFracDen(e.target.value.replace(/[^0-9]/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSubmit();
                        }}
                        placeholder="ส่วน"
                        className="w-24 h-11 rounded-xl bg-slate-950 border-2 border-slate-700 text-center text-lg font-mono-num font-bold text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Validation Feedback Banner */}
              {validation && (
                <div
                  className={`p-4 rounded-xl border space-y-1 ${
                    validation.isCorrect
                      ? 'bg-emerald-950/70 border-emerald-600/80 text-emerald-100'
                      : 'bg-rose-950/70 border-rose-600/80 text-rose-100'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm sm:text-base">
                    {validation.isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                    )}
                    <span>{validation.feedbackTitle}</span>
                  </div>
                  <p className="text-xs sm:text-sm opacity-90 pl-7 font-mono-num">
                    วิธีคิด: {validation.feedbackDetail}
                  </p>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  disabled={Boolean(validation)}
                  onClick={() => setShowHint((v) => !v)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-sky-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  {showHint ? 'ซ่อนคำใบ้' : 'ขอคำใบ้'}
                </button>

                {!validation ? (
                  currentQ.inputMode !== 'choice' && (
                    <button
                      type="button"
                      onClick={() => handleSubmit()}
                      className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
                    >
                      ตรวจคำตอบ
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {playerHp <= 0 || currentIdx >= questions.length - 1
                      ? 'ดูสรุปผลด่านนี้'
                      : 'ข้อถัดไป'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
