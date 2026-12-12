export type Gender = 'boy' | 'girl';
export type Outfit = 'student' | 'adventurer';

export type RealmId = 'valley' | 'bridge' | 'island' | 'citadel';

export type TopicCategory =
  | 'fraction_to_decimal'
  | 'decimal_to_fraction'
  | 'mixed_improper'
  | 'word_problem';

export type QuestionInputMode = 'choice' | 'decimal-input' | 'fraction-input';

export type PlayerAnimState = 'idle' | 'walk' | 'jump' | 'happy' | 'sad' | 'victory';

export interface CharacterConfig {
  name: string;
  classroom: string;
  gender: Gender;
  outfit: Outfit;
}

export interface MathDisplayValue {
  whole?: number;
  numerator?: number;
  denominator?: number;
  decimal?: string;
  text?: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
  math?: MathDisplayValue;
}

export interface MathQuestion {
  id: string;
  realmId: RealmId;
  topic: TopicCategory;
  inputMode: QuestionInputMode;
  prompt: string;
  promptMath?: MathDisplayValue;
  /** Visual helper bars/segments (0..1 or numerator/denominator) */
  visualFraction?: { numerator: number; denominator: number };
  choices?: ChoiceOption[];
  /** For 'choice': option id; for 'decimal-input': canonical numeric string; for 'fraction-input': "whole|num/den" or "num/den" */
  correctAnswer: string;
  /** Canonical Thai human-readable answer */
  correctDisplay: string;
  /** Numeric value for mathematical equivalence checks */
  numericValue: number;
  /** Expected simplified fraction parts if fraction-input */
  expectedFraction?: {
    whole: number;
    numerator: number;
    denominator: number;
  };
  hint: string;
  explanation: string;
  points: number;
}

export interface QuestionAttempt {
  questionId: string;
  realmId: RealmId;
  topic: TopicCategory;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  timeSpentSec: number;
  timestamp: number;
}

export interface RealmProgress {
  realmId: RealmId;
  unlocked: boolean;
  completed: boolean;
  gemCollected: boolean;
  bestScore: number;
  stars: number; // 0..3
  bestAccuracy: number; // 0..100
  attemptsCount: number;
}

export interface StudentProfile {
  id: string;
  character: CharacterConfig;
  totalScore: number;
  totalCoins: number;
  gemsCollected: RealmId[];
  realmProgress: Record<RealmId, RealmProgress>;
  attempts: QuestionAttempt[];
  bossDefeated: boolean;
  createdAt: number;
  lastPlayedAt: number;
}

export interface RealmDefinition {
  id: RealmId;
  order: number;
  title: string;
  subtitle: string;
  npcName: string;
  npcRole: string;
  npcKey: 'guardian' | 'mage' | 'dragon' | 'boss';
  gemName: string;
  accentHex: string;
  badgeColorClass: string;
  description: string;
  learningFocus: string;
  position: { x: number; y: number; z: number };
  questionCount: number;
  isBoss?: boolean;
}
