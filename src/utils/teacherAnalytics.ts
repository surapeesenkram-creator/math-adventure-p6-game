import { REALMS } from '../data/realms';
import { QUESTION_BANK } from '../data/questionBank';
import {
  MathDisplayValue,
  MathQuestion,
  QuestionAttempt,
  RealmId,
  StudentProfile,
  TopicCategory,
} from '../types/game';

export const PASS_SKILL_THRESHOLD = 70; // เกณฑ์ผ่านทักษะ (%)

export const TOPIC_LABELS: Record<TopicCategory, string> = {
  fraction_to_decimal: 'เปลี่ยนเศษส่วนเป็นทศนิยม',
  decimal_to_fraction: 'เปลี่ยนทศนิยมเป็นเศษส่วนอย่างต่ำ',
  mixed_improper: 'เศษส่วนเกินและจำนวนคละ',
  word_problem: 'โจทย์ปัญหาประยุกต์ ป.6',
};

export interface RealmBreakdownStat {
  realmId: RealmId;
  order: number;
  title: string;
  bestScore: number;
  stars: number;
  unlocked: boolean;
  completed: boolean;
  attemptsCount: number; // จำนวนครั้งที่เข้าเล่น
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number;
}

export interface SkillAnalysisStat {
  topic: TopicCategory;
  label: string;
  total: number;
  correct: number;
  wrong: number;
  accuracy: number;
  status: 'unassessed' | 'needs_support' | 'developing' | 'mastered';
  statusLabel: string;
}

export interface EnrichedMistakeItem {
  attempt: QuestionAttempt;
  realmTitle: string;
  topicLabel: string;
  fullPrompt: string;
  promptMathText: string;
  correctAnswerDisplay: string;
  hint: string;
  explanation: string;
}

export interface RemediationRecommendation {
  topic: TopicCategory;
  topicLabel: string;
  accuracy: number;
  wrongCount: number;
  diagnosis: string;
  activities: string[];
  practiceExamples: string[];
}

const QUESTION_MAP: Record<string, MathQuestion> = QUESTION_BANK.reduce(
  (acc, q) => {
    acc[q.id] = q;
    return acc;
  },
  {} as Record<string, MathQuestion>,
);

export function formatMathDisplayText(math?: MathDisplayValue): string {
  if (!math) return '';
  if (math.decimal !== undefined && math.numerator === undefined) {
    return math.decimal;
  }
  if (math.numerator !== undefined && math.denominator !== undefined) {
    if (math.whole !== undefined && math.whole > 0) {
      return `${math.whole} ${math.numerator}/${math.denominator}`;
    }
    return `${math.numerator}/${math.denominator}`;
  }
  return math.text ?? '';
}

/**
 * Computes the authoritative total score as the exact sum of the 4 realms' best scores.
 * Prevents double-counting across replays or coin bonuses.
 */
export function computeAuthoritativeTotalScore(profile: StudentProfile): number {
  return REALMS.reduce((sum, realm) => {
    const prog = profile.realmProgress?.[realm.id];
    return sum + (prog?.bestScore ?? 0);
  }, 0);
}

/**
 * Computes per-realm breakdown (score, stars, correct/wrong question counts, accuracy)
 * strictly from the student's existing attempts and realmProgress without mutating history.
 */
export function computeRealmBreakdown(profile: StudentProfile): RealmBreakdownStat[] {
  return REALMS.map((realm) => {
    const prog = profile.realmProgress?.[realm.id];
    const realmAttempts = (profile.attempts ?? []).filter((a) => a.realmId === realm.id);
    const totalQuestions = realmAttempts.length;
    const correctCount = realmAttempts.filter((a) => a.isCorrect).length;
    const wrongCount = totalQuestions - correctCount;
    const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    return {
      realmId: realm.id,
      order: realm.order,
      title: realm.title,
      bestScore: prog?.bestScore ?? 0,
      stars: prog?.stars ?? 0,
      unlocked: prog?.unlocked ?? realm.id === 'valley',
      completed: prog?.completed ?? false,
      attemptsCount: prog?.attemptsCount ?? 0,
      totalQuestions,
      correctCount,
      wrongCount,
      accuracy,
    };
  });
}

/**
 * Analyzes student mastery across all 4 Grade 6 math skills.
 */
export function analyzeStudentSkills(attempts: QuestionAttempt[]): SkillAnalysisStat[] {
  return (Object.keys(TOPIC_LABELS) as TopicCategory[]).map((topic) => {
    const tAttempts = attempts.filter((a) => a.topic === topic);
    const total = tAttempts.length;
    const correct = tAttempts.filter((a) => a.isCorrect).length;
    const wrong = total - correct;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

    let status: SkillAnalysisStat['status'] = 'unassessed';
    let statusLabel = 'ยังไม่ได้ประเมิน';

    if (total > 0) {
      if (accuracy < PASS_SKILL_THRESHOLD) {
        status = 'needs_support';
        statusLabel = 'ยังไม่ผ่านเกณฑ์ (< 70%)';
      } else if (accuracy < 80) {
        status = 'developing';
        statusLabel = 'ผ่านเกณฑ์ขั้นต้น (70–79%)';
      } else {
        status = 'mastered';
        statusLabel = 'ผ่านเกณฑ์ดี (≥ 80%)';
      }
    }

    return {
      topic,
      label: TOPIC_LABELS[topic],
      total,
      correct,
      wrong,
      accuracy,
      status,
      statusLabel,
    };
  });
}

/**
 * Enriches recorded mistakes with full question prompt, math value, hint, and step-by-step explanation.
 */
export function getEnrichedMistakes(attempts: QuestionAttempt[]): EnrichedMistakeItem[] {
  const realmTitleMap = REALMS.reduce(
    (acc, r) => {
      acc[r.id] = `ด่าน ${r.order}: ${r.title}`;
      return acc;
    },
    {} as Record<RealmId, string>,
  );

  return attempts
    .filter((a) => !a.isCorrect)
    .map((att) => {
      const q = QUESTION_MAP[att.questionId];
      const mathStr = q?.promptMath ? formatMathDisplayText(q.promptMath) : '';
      return {
        attempt: att,
        realmTitle: realmTitleMap[att.realmId] ?? att.realmId,
        topicLabel: TOPIC_LABELS[att.topic] ?? att.topic,
        fullPrompt: q?.prompt ?? att.prompt,
        promptMathText: mathStr,
        correctAnswerDisplay: q?.correctDisplay ?? att.correctAnswer,
        hint: q?.hint ?? '',
        explanation:
          q?.explanation ?? `คำตอบที่ถูกต้องคือ ${att.correctAnswer}`,
      };
    });
}

const REMEDIATION_GUIDES: Record<
  TopicCategory,
  {
    diagnosis: string;
    activities: string[];
    practiceExamples: string[];
  }
> = {
  fraction_to_decimal: {
    diagnosis:
      'นักเรียนยังมีข้อผิดพลาดในการขยายตัวส่วนให้เป็น 10, 100 หรือ 1,000 รวมถึงการทอนเศษส่วนก่อนแปลง',
    activities: [
      'กิจกรรมจับคู่ตัวประกอบฐานสิบ: ฝึกเกมจับคู่ (2 × 5 = 10), (4 × 25 = 100), (20 × 5 = 100), (8 × 125 = 1,000)',
      'ใช้ตารางร้อย (10×10 Grid) ให้นักเรียนระบายสีเศษส่วน เช่น 3/4 แล้วนับช่องที่ระบายสีเป็น 75/100 = 0.75',
      'ย้ำการทอนเศษส่วนก่อนแปลงเมื่อตัวส่วนไม่ใช่ตัวประกอบของ 100 โดยตรง เช่น 6/15 → 2/5 → 0.4',
    ],
    practiceExamples: ['3/5 = 6/10 = 0.6', '7/20 = 35/100 = 0.35', '3/8 = 375/1000 = 0.375'],
  },
  decimal_to_fraction: {
    diagnosis:
      'นักเรียนมักสับสนจำนวนตำแหน่งทศนิยมกับตัวส่วน (เช่น 0.08 เขียนเป็น 8/10 แทน 8/100) หรือยังไม่ได้ทอนเป็นเศษส่วนอย่างต่ำ',
    activities: [
      'ฝึกอ่านค่าประจำหลักทศนิยม (หลักส่วนสิบ = /10, ส่วนร้อย = /100, ส่วนพัน = /1,000) โดยนับจำนวนเลขหลังจุด',
      'ทำกิจกรรม "บันไดทอนเศษส่วน" ฝึกหา ห.ร.ม. หรือตัวหารร่วม (เช่น ÷2, ÷4, ÷5, ÷25, ÷125) จนกว่าจะหารต่อไม่ได้',
      'ตรวจซ้ำทุกครั้งว่าตัวเศษและตัวส่วนมีตัวหารร่วมมากกว่า 1 หรือไม่ก่อนส่งคำตอบ',
    ],
    practiceExamples: ['0.6 = 6/10 = 3/5', '0.08 = 8/100 = 2/25', '0.125 = 125/1000 = 1/8'],
  },
  mixed_improper: {
    diagnosis:
      'นักเรียนยังสับสนระหว่างเศษส่วนเกินกับจำนวนคละ หรือลืมนำจำนวนเต็มหน้าจุดมารวมกับส่วนทศนิยม',
    activities: [
      'ฝึกแยก "ส่วนจำนวนเต็ม + ส่วนเศษส่วน/ทศนิยม" เป็นสองส่วนชัดเจนก่อนแปลงทุกครั้ง เช่น 2.35 = 2 + 0.35',
      'ใช้เส้นจำนวน (Number Line) แสดงตำแหน่งของเศษส่วนเกินเทียบกับจำนวนคละและทศนิยมระหว่าง 1 ถึง 5',
      'ฝึกแปลงเศษส่วนเกินเป็นจำนวนคละด้วยวิธีหารยาว แล้วจึงแปลงเฉพาะเศษส่วนแท้ที่เหลือเป็นทศนิยม',
    ],
    practiceExamples: ['9/4 = 2 1/4 = 2.25', '3 3/5 = 3 + 0.6 = 3.6', '4.08 = 4 + 8/100 = 4 2/25'],
  },
  word_problem: {
    diagnosis:
      'นักเรียนสามารถคำนวณเฉพาะตัวเลขได้ แต่ยังติดขัดเมื่อต้องตีความโจทย์ปัญหาและเปรียบเทียบหน่วยที่มีทั้งเศษส่วนและทศนิยมปนกัน',
    activities: [
      'ใช้เทคนิค K-W-D-L: วิเคราะห์สิ่งที่โจทย์กำหนด หน่วยวัด และรูปแบบคำตอบที่โจทย์ต้องการ (เศษส่วนหรือทศนิยม)',
      'ฝึกสถานการณ์จำลองชั่ง ตวง วัด (กิโลกรัม, ลิตร, เมตร) โดยแปลงข้อมูลทุกค่าให้อยู่ในรูปทศนิยมก่อนเปรียบเทียบ',
      'ให้นักเรียนขีดเส้นใต้คำสำคัญ เช่น "เท่ากันหรือไม่", "หนักกว่าเท่าใด" แล้วตรวจสอบความสมเหตุสมผลของคำตอบ',
    ],
    practiceExamples: [
      '2 3/4 กก. = 2.75 กก.',
      'แป้ง 1 2/5 กก. (1.40) เทียบน้ำตาล 1.25 กก. → ต่าง 0.15 กก.',
    ],
  },
};

/**
 * Generates concrete, actionable remediation suggestions for teachers based on weak skills (< 70%).
 */
export function buildTeacherRecommendations(
  skills: SkillAnalysisStat[],
): RemediationRecommendation[] {
  return skills
    .filter((s) => s.status === 'needs_support' || s.status === 'developing')
    .sort((a, b) => a.accuracy - b.accuracy)
    .map((s) => {
      const guide = REMEDIATION_GUIDES[s.topic];
      return {
        topic: s.topic,
        topicLabel: s.label,
        accuracy: s.accuracy,
        wrongCount: s.wrong,
        diagnosis: guide.diagnosis,
        activities: guide.activities,
        practiceExamples: guide.practiceExamples,
      };
    });
}
