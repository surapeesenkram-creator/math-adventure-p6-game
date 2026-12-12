import { REALMS } from '../data/realms';
import {
  CharacterConfig,
  QuestionAttempt,
  RealmId,
  RealmProgress,
  StudentProfile,
  TeamBattleMatchSummary,
  TeamBattleSession,
} from '../types/game';
import {
  analyzeStudentSkills,
  computeAuthoritativeTotalScore,
  computeRealmBreakdown,
  getEnrichedMistakes,
} from './teacherAnalytics';
import {
  computeTeamRankings,
  createFreshTeamBattleSession,
} from './teamBattle';

const PROFILES_KEY = 'math_adventure_3d_profiles_v1';
const ACTIVE_ID_KEY = 'math_adventure_3d_active_id_v1';

export function createInitialRealmProgress(): Record<RealmId, RealmProgress> {
  return {
    valley: {
      realmId: 'valley',
      unlocked: true,
      completed: false,
      gemCollected: false,
      bestScore: 0,
      stars: 0,
      bestAccuracy: 0,
      attemptsCount: 0,
    },
    bridge: {
      realmId: 'bridge',
      unlocked: false,
      completed: false,
      gemCollected: false,
      bestScore: 0,
      stars: 0,
      bestAccuracy: 0,
      attemptsCount: 0,
    },
    citadel: {
      realmId: 'citadel',
      unlocked: false,
      completed: false,
      gemCollected: false,
      bestScore: 0,
      stars: 0,
      bestAccuracy: 0,
      attemptsCount: 0,
    },
  };
}

function sanitizeProfile(raw: StudentProfile): StudentProfile {
  const baseProgress = createInitialRealmProgress();
  const validRealmIds = new Set<RealmId>(['valley', 'bridge', 'citadel']);
  const nextProgress: Record<RealmId, RealmProgress> = {
    valley: { ...baseProgress.valley, ...(raw.realmProgress?.valley ?? {}), realmId: 'valley', unlocked: true },
    bridge: { ...baseProgress.bridge, ...(raw.realmProgress?.bridge ?? {}), realmId: 'bridge' },
    citadel: { ...baseProgress.citadel, ...(raw.realmProgress?.citadel ?? {}), realmId: 'citadel' },
  };
  const filteredGems = (raw.gemsCollected ?? []).filter((g): g is RealmId => validRealmIds.has(g));
  return {
    ...raw,
    gemsCollected: filteredGems,
    realmProgress: nextProgress,
  };
}

export function loadAllProfiles(): StudentProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StudentProfile[];
    return Array.isArray(parsed) ? parsed.map(sanitizeProfile) : [];
  } catch {
    return [];
  }
}

export function saveAllProfiles(profiles: StudentProfile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // ignore storage quota errors
  }
}

export function getActiveProfileId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_ID_KEY);
  } catch {
    return null;
  }
}

export function setActiveProfileId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_ID_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // ignore
  }
}

export function createOrSelectProfile(character: CharacterConfig): StudentProfile {
  const profiles = loadAllProfiles();
  const cleanName = character.name.trim() || 'นักผจญภัยน้อย';
  const cleanClass = character.classroom.trim() || 'ป.6';

  const existing = profiles.find(
    (p) =>
      p.character.name.trim().toLowerCase() === cleanName.toLowerCase() &&
      p.character.classroom.trim().toLowerCase() === cleanClass.toLowerCase(),
  );

  if (existing) {
    existing.character = { ...character, name: cleanName, classroom: cleanClass };
    existing.lastPlayedAt = Date.now();
    saveAllProfiles(profiles);
    setActiveProfileId(existing.id);
    return existing;
  }

  const newProfile: StudentProfile = {
    id: `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    character: { ...character, name: cleanName, classroom: cleanClass },
    totalScore: 0,
    totalCoins: 0,
    gemsCollected: [],
    realmProgress: createInitialRealmProgress(),
    attempts: [],
    bossDefeated: false,
    createdAt: Date.now(),
    lastPlayedAt: Date.now(),
  };

  const nextProfiles = [newProfile, ...profiles];
  saveAllProfiles(nextProfiles);
  setActiveProfileId(newProfile.id);
  return newProfile;
}

export function saveProfileUpdate(updated: StudentProfile): StudentProfile[] {
  const profiles = loadAllProfiles();
  const idx = profiles.findIndex((p) => p.id === updated.id);
  const next = [...profiles];
  if (idx >= 0) {
    next[idx] = { ...updated, lastPlayedAt: Date.now() };
  } else {
    next.unshift({ ...updated, lastPlayedAt: Date.now() });
  }
  saveAllProfiles(next);
  return next;
}

export function recordRealmResult(
  profile: StudentProfile,
  realmId: RealmId,
  sessionScore: number,
  sessionAttempts: QuestionAttempt[],
  passed: boolean,
): { updatedProfile: StudentProfile; newlyUnlockedRealm: RealmId | null } {
  const correctCount = sessionAttempts.filter((a) => a.isCorrect).length;
  const accuracy =
    sessionAttempts.length > 0 ? Math.round((correctCount / sessionAttempts.length) * 100) : 0;

  let stars = 0;
  if (passed) {
    if (accuracy >= 90) stars = 3;
    else if (accuracy >= 70) stars = 2;
    else stars = 1;
  }

  const prevProg = profile.realmProgress[realmId];
  const nextRealmProgress: Record<RealmId, RealmProgress> = {
    ...profile.realmProgress,
    [realmId]: {
      ...prevProg,
      completed: prevProg.completed || passed,
      gemCollected: prevProg.gemCollected || passed,
      bestScore: Math.max(prevProg.bestScore, sessionScore),
      stars: Math.max(prevProg.stars, stars),
      bestAccuracy: Math.max(prevProg.bestAccuracy, accuracy),
      attemptsCount: prevProg.attemptsCount + 1,
    },
  };

  let newlyUnlockedRealm: RealmId | null = null;
  if (passed) {
    const order: RealmId[] = ['valley', 'bridge', 'citadel'];
    const currentIdx = order.indexOf(realmId);
    if (currentIdx >= 0 && currentIdx < order.length - 1) {
      const nextId = order[currentIdx + 1];
      if (!nextRealmProgress[nextId].unlocked) {
        nextRealmProgress[nextId] = {
          ...nextRealmProgress[nextId],
          unlocked: true,
        };
        newlyUnlockedRealm = nextId;
      }
    }
  }

  const nextGems = new Set<RealmId>(profile.gemsCollected);
  if (passed) nextGems.add(realmId);

  // Authoritative totalScore = exact sum of all 3 realms' bestScore (no double-counting on replay)
  const authoritativeTotal = REALMS.reduce(
    (sum, r) => sum + (nextRealmProgress[r.id]?.bestScore ?? 0),
    0,
  );

  const updatedProfile: StudentProfile = {
    ...profile,
    totalScore: authoritativeTotal,
    gemsCollected: Array.from(nextGems),
    realmProgress: nextRealmProgress,
    attempts: [...profile.attempts, ...sessionAttempts],
    bossDefeated: profile.bossDefeated || (realmId === 'citadel' && passed),
    lastPlayedAt: Date.now(),
  };

  saveProfileUpdate(updatedProfile);
  return { updatedProfile, newlyUnlockedRealm };
}

export function clearAllProfiles(): void {
  try {
    localStorage.removeItem(PROFILES_KEY);
    localStorage.removeItem(ACTIVE_ID_KEY);
  } catch {
    // ignore
  }
}

function escapeCsvCell(val: string | number): string {
  return `"${String(val).replace(/"/g, '""')}"`;
}

export function exportProfilesToCSV(profiles: StudentProfile[]): string {
  const headers = [
    'ชื่อนักเรียน',
    'ชั้นเรียน',
    'เพศตัวละคร',
    'ชุด',
    'คะแนนด่าน 1 (ผจญภัยเริ่มต้น)',
    'ถูก/ผิด ด่าน 1',
    'คะแนนด่าน 2 (พิชิตความท้าทาย)',
    'ถูก/ผิด ด่าน 2',
    'คะแนนด่าน 3 (ดินแดนสุดท้าย)',
    'ถูก/ผิด ด่าน 3',
    'คะแนนรวม (ผลรวม 3 ด่าน)',
    'เหรียญทองสะสม',
    'อัญมณีที่เก็บได้ (จาก 3)',
    'สถานะปราบบอส',
    'จำนวนข้อที่ทำทั้งหมด',
    'ตอบถูก (ข้อ)',
    'ตอบผิด (ข้อ)',
    'ความแม่นยำรวม (%)',
    'ทักษะที่ยังไม่ผ่านเกณฑ์ (<70%)',
    'อัปเดตล่าสุด',
  ];

  const rows = profiles.map((p) => {
    const realmBreakdown = computeRealmBreakdown(p);
    const totalScoreSum = computeAuthoritativeTotalScore(p);
    const totalQ = p.attempts.length;
    const correctQ = p.attempts.filter((a) => a.isCorrect).length;
    const wrongQ = totalQ - correctQ;
    const acc = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;
    const skills = analyzeStudentSkills(p.attempts);
    const weakSkills = skills
      .filter((s) => s.status === 'needs_support')
      .map((s) => `${s.label} (${s.accuracy}%)`)
      .join('; ');
    const dateStr = new Date(p.lastPlayedAt).toLocaleString('th-TH');

    const cells: Array<string | number> = [
      p.character.name,
      p.character.classroom,
      p.character.gender === 'boy' ? 'ชาย' : 'หญิง',
      p.character.outfit === 'student' ? 'ชุดนักเรียน' : 'ชุดนักผจญภัย',
    ];

    realmBreakdown.forEach((rb) => {
      cells.push(rb.bestScore);
      cells.push(`ถูก ${rb.correctCount} / ผิด ${rb.wrongCount}`);
    });

    cells.push(
      totalScoreSum,
      p.totalCoins,
      p.gemsCollected.length,
      p.bossDefeated ? 'สำเร็จ' : 'ยังไม่ผ่าน',
      totalQ,
      correctQ,
      wrongQ,
      acc,
      weakSkills || 'ผ่านเกณฑ์ทุกทักษะที่ประเมินแล้ว',
      dateStr,
    );

    return cells.map(escapeCsvCell).join(',');
  });

  // UTF-8 BOM so Thai characters open cleanly in Microsoft Excel
  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function exportMistakesToCSV(profiles: StudentProfile[]): string {
  const headers = [
    'ชื่อนักเรียน',
    'ชั้นเรียน',
    'ด่าน',
    'ทักษะ',
    'โจทย์',
    'คำตอบของนักเรียน',
    'เฉลยที่ถูกต้อง',
    'วิธีคิดที่ถูกต้อง',
    'วันเวลาที่ทำ',
  ];

  const rows: string[] = [];
  profiles.forEach((p) => {
    const mistakes = getEnrichedMistakes(p.attempts);
    mistakes.forEach((m) => {
      const promptWithMath = m.promptMathText
        ? `${m.fullPrompt} (${m.promptMathText})`
        : m.fullPrompt;
      rows.push(
        [
          p.character.name,
          p.character.classroom,
          m.realmTitle,
          m.topicLabel,
          promptWithMath,
          m.attempt.userAnswer,
          m.correctAnswerDisplay,
          m.explanation,
          new Date(m.attempt.timestamp).toLocaleString('th-TH'),
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    });
  });

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

// ==========================================================
// TEAM BATTLE STORAGE & CSV EXPORT (Teacher-Controlled Mode)
// ==========================================================

const TEAM_BATTLE_SESSION_KEY = 'math_adventure_3d_team_session_v1';
const TEAM_BATTLE_HISTORY_KEY = 'math_adventure_3d_team_history_v1';

export function loadTeamBattleSession(): TeamBattleSession {
  try {
    const raw = localStorage.getItem(TEAM_BATTLE_SESSION_KEY);
    if (!raw) return createFreshTeamBattleSession();
    const parsed = JSON.parse(raw) as TeamBattleSession;
    if (!parsed || !parsed.teams || !parsed.teams.knight) {
      return createFreshTeamBattleSession();
    }
    const validRealms = new Set<RealmId>(['valley', 'bridge', 'citadel']);
    const safeRealm: RealmId = validRealms.has(parsed.currentRealmId)
      ? parsed.currentRealmId
      : 'valley';
    const safeIdx = Math.max(0, Math.min(14, parsed.currentQuestionIndex ?? 0));
    return {
      ...parsed,
      currentRealmId: safeRealm,
      currentQuestionIndex: safeIdx,
    };
  } catch {
    return createFreshTeamBattleSession();
  }
}

export function saveTeamBattleSession(session: TeamBattleSession): void {
  try {
    localStorage.setItem(TEAM_BATTLE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function clearTeamBattleSession(): TeamBattleSession {
  const fresh = createFreshTeamBattleSession();
  saveTeamBattleSession(fresh);
  return fresh;
}

export function loadTeamBattleHistory(): TeamBattleMatchSummary[] {
  try {
    const raw = localStorage.getItem(TEAM_BATTLE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TeamBattleMatchSummary[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTeamBattleMatch(summary: TeamBattleMatchSummary): TeamBattleMatchSummary[] {
  const history = loadTeamBattleHistory();
  const next = [summary, ...history].slice(0, 30);
  try {
    localStorage.setItem(TEAM_BATTLE_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearTeamBattleHistory(): void {
  try {
    localStorage.removeItem(TEAM_BATTLE_HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function exportTeamBattleToCSV(matches: TeamBattleMatchSummary[]): string {
  const headers = [
    'รหัสการแข่งขัน',
    'วันเวลาที่จบการแข่งขัน',
    'อันดับ',
    'ชื่อกลุ่ม',
    'คะแนนรวม',
    'ตอบถูก (ข้อ)',
    'ตอบผิด (ข้อ)',
    'ความแม่นยำ (%)',
    'เหรียญรางวัลสะสม',
    'รางวัลที่ได้รับ',
  ];

  const rows: string[] = [];
  matches.forEach((m) => {
    const rankings = computeTeamRankings(m.teams);
    const endedStr = new Date(m.endedAt).toLocaleString('th-TH');
    rankings.forEach((r) => {
      rows.push(
        [
          m.id,
          endedStr,
          r.rank,
          r.definition.name,
          r.state.score,
          r.state.correctCount,
          r.state.wrongCount,
          r.accuracy,
          r.state.medals,
          r.awardLabel,
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    });
  });

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

