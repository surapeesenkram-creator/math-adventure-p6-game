import { QUESTION_BANK } from '../data/questionBank';
import { REALMS } from '../data/realms';
import {
  ChoiceOption,
  MathDisplayValue,
  MathQuestion,
  RealmId,
  TeamBattleAttempt,
  TeamBattleMatchSummary,
  TeamBattleSession,
  TeamDefinition,
  TeamId,
  TeamScoreState,
} from '../types/game';

export const THAI_CHOICE_LETTERS = ['ก', 'ข', 'ค', 'ง'] as const;

export const TEAM_ORDER: TeamId[] = ['knight', 'mage', 'archer', 'guardian'];

export const TEAM_DEFINITIONS: Record<TeamId, TeamDefinition> = {
  knight: {
    id: 'knight',
    name: 'ทีมอัศวิน',
    shortName: 'อัศวิน',
    roleTitle: 'อัศวินแห่งอาณาจักรตัวเลข',
    accentHex: '#f59e0b',
    badgeBgClass: 'bg-amber-500/20 text-amber-200 border-amber-500/60',
    borderClass: 'border-amber-500/70',
    activeRingClass: 'ring-2 ring-amber-400 border-amber-400 bg-amber-950/60',
    textClass: 'text-amber-300',
    barClass: 'bg-amber-400',
  },
  mage: {
    id: 'mage',
    name: 'ทีมจอมเวท',
    shortName: 'จอมเวท',
    roleTitle: 'จอมเวทแห่งจุดทศนิยม',
    accentHex: '#38bdf8',
    badgeBgClass: 'bg-sky-500/20 text-sky-200 border-sky-500/60',
    borderClass: 'border-sky-500/70',
    activeRingClass: 'ring-2 ring-sky-400 border-sky-400 bg-sky-950/60',
    textClass: 'text-sky-300',
    barClass: 'bg-sky-400',
  },
  archer: {
    id: 'archer',
    name: 'ทีมนักธนู',
    shortName: 'นักธนู',
    roleTitle: 'นักธนูแห่งความแม่นยำ',
    accentHex: '#10b981',
    badgeBgClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/60',
    borderClass: 'border-emerald-500/70',
    activeRingClass: 'ring-2 ring-emerald-400 border-emerald-400 bg-emerald-950/60',
    textClass: 'text-emerald-300',
    barClass: 'bg-emerald-400',
  },
  guardian: {
    id: 'guardian',
    name: 'ทีมผู้พิทักษ์',
    shortName: 'ผู้พิทักษ์',
    roleTitle: 'ผู้พิทักษ์แห่งหอคอยเศษส่วน',
    accentHex: '#a855f7',
    badgeBgClass: 'bg-purple-500/20 text-purple-200 border-purple-500/60',
    borderClass: 'border-purple-500/70',
    activeRingClass: 'ring-2 ring-purple-400 border-purple-400 bg-purple-950/60',
    textClass: 'text-purple-300',
    barClass: 'bg-purple-400',
  },
};

export interface TeamBattleQuestion {
  source: MathQuestion;
  id: string;
  realmId: RealmId;
  choices: ChoiceOption[];
  correctChoiceId: string;
  correctLetter: string;
  correctDisplay: string;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let state = hashSeed(seedStr) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatDecimalStr(num: number): string {
  const rounded = Number(num.toFixed(4));
  return String(rounded);
}

function buildDecimalChoices(q: MathQuestion): {
  choices: ChoiceOption[];
  correctChoiceId: string;
} {
  const targetVal = q.numericValue;
  const targetStr = formatDecimalStr(Number(q.correctAnswer) || targetVal);

  const candidates: Array<{ str: string; val: number }> = [];
  const pushCand = (val: number) => {
    if (!Number.isFinite(val) || val <= 0) return;
    const rounded = Number(val.toFixed(4));
    if (Math.abs(rounded - targetVal) < 1e-4) return;
    const str = formatDecimalStr(rounded);
    if (str === targetStr) return;
    if (candidates.some((c) => Math.abs(c.val - rounded) < 1e-4 || c.str === str)) return;
    candidates.push({ str, val: rounded });
  };

  // Pedagogical decimal distractors based on question numbers
  if (q.promptMath?.numerator !== undefined && q.promptMath?.denominator !== undefined) {
    const n = q.promptMath.numerator;
    const d = q.promptMath.denominator;
    const w = q.promptMath.whole ?? 0;
    // Common mistake: combining numerator/denominator digits directly as decimals
    if (n < 10 && d < 10) {
      pushCand(Number(`${w}.${n}${d}`));
    }
    // Common mistake: placing numerator directly after whole point
    if (n < 100) {
      pushCand(Number(`${w}.${n}`));
    }
  }

  // Place-value shift mistakes (x10 or /10)
  if (targetVal < 1) {
    pushCand(targetVal * 10);
  }
  if (targetVal >= 0.1 && targetVal < 10) {
    const tenths = Math.floor(targetVal);
    const fracPart = targetVal - tenths;
    if (fracPart > 0 && fracPart < 0.1) {
      pushCand(tenths + fracPart * 10);
    } else if (fracPart >= 0.1) {
      pushCand(tenths + fracPart / 10);
    }
  }

  // Realistic near-value offsets
  const offsets = [0.1, -0.1, 0.25, -0.15, 0.05, -0.05, 0.2, 0.125, -0.125];
  for (const off of offsets) {
    if (candidates.length >= 6) break;
    pushCand(targetVal + off);
  }

  const picked = seededShuffle(candidates, `${q.id}_dec`).slice(0, 3);
  const rawOptions = [
    { isCorrect: true, label: targetStr, math: { decimal: targetStr } as MathDisplayValue },
    ...picked.map((p) => ({
      isCorrect: false,
      label: p.str,
      math: { decimal: p.str } as MathDisplayValue,
    })),
  ];

  const shuffled = seededShuffle(rawOptions, `${q.id}_order`);
  const ids = ['a', 'b', 'c', 'd'];
  let correctChoiceId = 'a';

  const choices: ChoiceOption[] = shuffled.map((item, idx) => {
    const id = ids[idx];
    if (item.isCorrect) correctChoiceId = id;
    return {
      id,
      label: item.label,
      math: item.math,
    };
  });

  return { choices, correctChoiceId };
}

function buildFractionChoices(q: MathQuestion): {
  choices: ChoiceOption[];
  correctChoiceId: string;
} {
  const exp = q.expectedFraction ?? { whole: 0, numerator: 1, denominator: 2 };
  const targetVal = q.numericValue;
  const targetLabel =
    exp.whole > 0
      ? `${exp.whole} ${exp.numerator}/${exp.denominator}`
      : `${exp.numerator}/${exp.denominator}`;

  interface FracItem {
    whole: number;
    numerator: number;
    denominator: number;
    label: string;
    val: number;
  }

  const candidates: FracItem[] = [];
  const pushFrac = (w: number, n: number, d: number, simplify = true) => {
    if (d <= 1 || n <= 0) return;
    let finalN = n;
    let finalD = d;
    if (simplify) {
      const g = gcd(finalN, finalD);
      finalN = finalN / g;
      finalD = finalD / g;
    }
    if (finalN >= finalD) return;
    const val = w + finalN / finalD;
    if (Math.abs(val - targetVal) < 1e-4) return;
    const label = w > 0 ? `${w} ${finalN}/${finalD}` : `${finalN}/${finalD}`;
    if (candidates.some((c) => Math.abs(c.val - val) < 1e-4 || c.label === label)) return;
    candidates.push({ whole: w, numerator: finalN, denominator: finalD, label, val });
  };

  // Pedagogical fraction misconceptions:
  // 1. Confusing /10 vs /100 (e.g., 0.08 -> 8/10 = 4/5)
  if (exp.denominator === 25) {
    pushFrac(exp.whole, exp.numerator * 2, 10);
    pushFrac(exp.whole, Math.max(1, exp.numerator - 1), 25);
    pushFrac(exp.whole, exp.numerator + 1, 25);
    pushFrac(exp.whole, exp.numerator, 20);
    pushFrac(exp.whole, exp.numerator, 5);
  } else if (exp.denominator === 20) {
    pushFrac(exp.whole, exp.numerator, 25);
    pushFrac(exp.whole, Math.max(1, exp.numerator - 2), 20);
    pushFrac(exp.whole, exp.numerator + 2, 20);
    pushFrac(exp.whole, Math.min(9, Math.max(1, Math.round(exp.numerator / 2))), 10);
  } else if (exp.denominator === 8) {
    pushFrac(exp.whole, exp.numerator, 4);
    pushFrac(exp.whole, Math.max(1, exp.numerator - 2), 8);
    pushFrac(exp.whole, Math.min(7, exp.numerator + 2), 8);
    pushFrac(exp.whole, exp.numerator, 10);
    pushFrac(exp.whole, Math.max(1, exp.numerator - 1), 8);
  } else {
    pushFrac(exp.whole, exp.numerator, exp.denominator + 1);
    pushFrac(exp.whole, Math.max(1, exp.numerator - 1), exp.denominator);
    pushFrac(exp.whole, exp.numerator + 1, exp.denominator);
    pushFrac(exp.whole, exp.numerator, exp.denominator * 2);
  }

  // Extra safe fallbacks to guarantee >= 3 distinct options
  const fallbackPairs: Array<[number, number]> = [
    [1, 5],
    [3, 10],
    [2, 5],
    [3, 8],
    [7, 25],
    [3, 4],
    [9, 20],
  ];
  for (const [fn, fd] of fallbackPairs) {
    if (candidates.length >= 5) break;
    pushFrac(exp.whole, fn, fd);
  }

  const picked = seededShuffle(candidates, `${q.id}_frac`).slice(0, 3);
  const rawOptions = [
    {
      isCorrect: true,
      label: targetLabel,
      math: {
        whole: exp.whole > 0 ? exp.whole : undefined,
        numerator: exp.numerator,
        denominator: exp.denominator,
      } as MathDisplayValue,
    },
    ...picked.map((p) => ({
      isCorrect: false,
      label: p.label,
      math: {
        whole: p.whole > 0 ? p.whole : undefined,
        numerator: p.numerator,
        denominator: p.denominator,
      } as MathDisplayValue,
    })),
  ];

  const shuffled = seededShuffle(rawOptions, `${q.id}_order`);
  const ids = ['a', 'b', 'c', 'd'];
  let correctChoiceId = 'a';

  const choices: ChoiceOption[] = shuffled.map((item, idx) => {
    const id = ids[idx];
    if (item.isCorrect) correctChoiceId = id;
    return {
      id,
      label: item.label,
      math: item.math,
    };
  });

  return { choices, correctChoiceId };
}

export function toTeamBattleQuestion(q: MathQuestion): TeamBattleQuestion {
  if (q.inputMode === 'choice' && q.choices && q.choices.length === 4) {
    const idx = q.choices.findIndex((c) => c.id === q.correctAnswer);
    const safeIdx = idx >= 0 ? idx : 0;
    return {
      source: q,
      id: q.id,
      realmId: q.realmId,
      choices: q.choices,
      correctChoiceId: q.correctAnswer,
      correctLetter: THAI_CHOICE_LETTERS[safeIdx],
      correctDisplay: q.correctDisplay,
    };
  }

  const built =
    q.inputMode === 'fraction-input'
      ? buildFractionChoices(q)
      : buildDecimalChoices(q);

  const idx = built.choices.findIndex((c) => c.id === built.correctChoiceId);
  const safeIdx = idx >= 0 ? idx : 0;

  return {
    source: q,
    id: q.id,
    realmId: q.realmId,
    choices: built.choices,
    correctChoiceId: built.correctChoiceId,
    correctLetter: THAI_CHOICE_LETTERS[safeIdx],
    correctDisplay: q.correctDisplay,
  };
}

export const ALL_TEAM_BATTLE_QUESTIONS: TeamBattleQuestion[] = REALMS.flatMap((realm) =>
  QUESTION_BANK.filter((q) => q.realmId === realm.id).map(toTeamBattleQuestion),
);

export function getTeamBattleQuestionsByRealm(realmId: RealmId): TeamBattleQuestion[] {
  return ALL_TEAM_BATTLE_QUESTIONS.filter((q) => q.realmId === realmId);
}

export function createInitialTeamsState(): Record<TeamId, TeamScoreState> {
  return {
    knight: { teamId: 'knight', score: 0, correctCount: 0, wrongCount: 0, medals: 0 },
    mage: { teamId: 'mage', score: 0, correctCount: 0, wrongCount: 0, medals: 0 },
    archer: { teamId: 'archer', score: 0, correctCount: 0, wrongCount: 0, medals: 0 },
    guardian: { teamId: 'guardian', score: 0, correctCount: 0, wrongCount: 0, medals: 0 },
  };
}

export function createFreshTeamBattleSession(): TeamBattleSession {
  const now = Date.now();
  return {
    id: `tb_${now}_${Math.random().toString(36).slice(2, 7)}`,
    startedAt: now,
    updatedAt: now,
    currentRealmId: 'valley',
    currentQuestionIndex: 0,
    teams: createInitialTeamsState(),
    attempts: [],
    resolvedQuestionIds: [],
    skippedQuestionIds: [],
  };
}

export interface RankedTeamEntry {
  rank: number;
  definition: TeamDefinition;
  state: TeamScoreState;
  totalAnswered: number;
  accuracy: number;
  awardLabel: string;
}

export function computeTeamRankings(
  teams: Record<TeamId, TeamScoreState>,
): RankedTeamEntry[] {
  const sorted = TEAM_ORDER.map((id) => ({
    definition: TEAM_DEFINITIONS[id],
    state: teams[id],
    totalAnswered: teams[id].correctCount + teams[id].wrongCount,
    accuracy:
      teams[id].correctCount + teams[id].wrongCount > 0
        ? Math.round(
            (teams[id].correctCount / (teams[id].correctCount + teams[id].wrongCount)) * 100,
          )
        : 0,
  })).sort((a, b) => {
    if (b.state.score !== a.state.score) return b.state.score - a.state.score;
    if (b.state.correctCount !== a.state.correctCount) {
      return b.state.correctCount - a.state.correctCount;
    }
    return a.state.wrongCount - b.state.wrongCount;
  });

  const ranked: RankedTeamEntry[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const prev = i > 0 ? sorted[i - 1] : null;
    const isTieWithPrev =
      prev !== null &&
      prev.state.score === sorted[i].state.score &&
      prev.state.correctCount === sorted[i].state.correctCount &&
      prev.state.wrongCount === sorted[i].state.wrongCount;

    const rank = isTieWithPrev ? ranked[i - 1].rank : i + 1;
    const awardLabel =
      sorted[i].state.score === 0 && sorted[i].totalAnswered === 0
        ? 'รางวัลร่วมสนุก'
        : rank === 1
          ? 'เหรียญทอง · แชมป์เปี้ยน'
          : rank === 2
            ? 'เหรียญเงิน · รองชนะเลิศอันดับ 1'
            : rank === 3
              ? 'เหรียญทองแดง · รองชนะเลิศอันดับ 2'
              : 'รางวัลนักสู้คณิตศาสตร์';

    ranked.push({
      rank,
      definition: sorted[i].definition,
      state: sorted[i].state,
      totalAnswered: sorted[i].totalAnswered,
      accuracy: sorted[i].accuracy,
      awardLabel,
    });
  }

  return ranked;
}

export function buildTeamBattleMatchSummary(
  session: TeamBattleSession,
): TeamBattleMatchSummary {
  const ranked = computeTeamRankings(session.teams);
  const topRank = ranked[0]?.rank ?? 1;
  const winnerTeamIds = ranked
    .filter((r) => r.rank === topRank && r.state.score > 0)
    .map((r) => r.definition.id);

  return {
    id: `match_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    startedAt: session.startedAt,
    endedAt: Date.now(),
    totalQuestionsAttempted: session.attempts.length,
    teams: session.teams,
    attempts: session.attempts,
    winnerTeamIds,
  };
}

export const QUESTION_TIMER_SECONDS = 30;

export interface StageTeamStat {
  teamId: TeamId;
  stageScore: number;
  stageCorrect: number;
  stageWrong: number;
}

export function computeStageBreakdown(
  realmId: RealmId,
  attempts: TeamBattleAttempt[],
): Record<TeamId, StageTeamStat> {
  const stats: Record<TeamId, StageTeamStat> = {
    knight: { teamId: 'knight', stageScore: 0, stageCorrect: 0, stageWrong: 0 },
    mage: { teamId: 'mage', stageScore: 0, stageCorrect: 0, stageWrong: 0 },
    archer: { teamId: 'archer', stageScore: 0, stageCorrect: 0, stageWrong: 0 },
    guardian: { teamId: 'guardian', stageScore: 0, stageCorrect: 0, stageWrong: 0 },
  };
  for (const a of attempts) {
    if (a.realmId !== realmId) continue;
    const entry = stats[a.teamId];
    if (!entry) continue;
    entry.stageScore += a.pointsAwarded;
    if (a.isCorrect) entry.stageCorrect += 1;
    else entry.stageWrong += 1;
  }
  return stats;
}

export function summarizeAttemptsByTeam(
  attempts: TeamBattleAttempt[],
): Record<TeamId, { correct: number; wrong: number }> {
  const map: Record<TeamId, { correct: number; wrong: number }> = {
    knight: { correct: 0, wrong: 0 },
    mage: { correct: 0, wrong: 0 },
    archer: { correct: 0, wrong: 0 },
    guardian: { correct: 0, wrong: 0 },
  };
  for (const a of attempts) {
    if (a.isCorrect) map[a.teamId].correct += 1;
    else map[a.teamId].wrong += 1;
  }
  return map;
}
