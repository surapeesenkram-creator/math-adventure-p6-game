import { MathQuestion } from '../types/game';

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function simplifyFraction(numerator: number, denominator: number): {
  numerator: number;
  denominator: number;
} {
  if (denominator === 0) return { numerator: 0, denominator: 1 };
  const divisor = gcd(numerator, denominator);
  const sign = denominator < 0 ? -1 : 1;
  return {
    numerator: (numerator * sign) / divisor,
    denominator: Math.abs(denominator) / divisor,
  };
}

export interface ValidationResult {
  isCorrect: boolean;
  feedbackTitle: string;
  feedbackDetail: string;
  isAlmostLowestTerms?: boolean;
  formattedUserAnswer: string;
}

export function validateAnswer(
  question: MathQuestion,
  rawAnswer: string | { whole?: string; numerator: string; denominator: string },
): ValidationResult {
  if (question.inputMode === 'choice') {
    const selectedId = typeof rawAnswer === 'string' ? rawAnswer : '';
    const chosen = question.choices?.find((c) => c.id === selectedId);
    const isCorrect = selectedId === question.correctAnswer;
    return {
      isCorrect,
      feedbackTitle: isCorrect ? 'ยอดเยี่ยม! คำตอบถูกต้อง' : 'ยังไม่ถูกนะ ลองดูวิธีคิดกัน',
      feedbackDetail: question.explanation,
      formattedUserAnswer: chosen ? chosen.label : selectedId || '-',
    };
  }

  if (question.inputMode === 'decimal-input') {
    const str = (typeof rawAnswer === 'string' ? rawAnswer : '').trim().replace(/,/g, '');
    const parsed = Number(str);
    if (!str || Number.isNaN(parsed)) {
      return {
        isCorrect: false,
        feedbackTitle: 'กรุณากรอกตัวเลขทศนิยมที่ถูกต้อง',
        feedbackDetail: 'ตัวอย่างเช่น 0.5 หรือ 1.25',
        formattedUserAnswer: str || '-',
      };
    }

    const isCorrect = Math.abs(parsed - question.numericValue) < 1e-6;
    return {
      isCorrect,
      feedbackTitle: isCorrect ? 'ถูกต้องแม่นยำ!' : `เกือบแล้ว! คำตอบที่ถูกคือ ${question.correctDisplay}`,
      feedbackDetail: question.explanation,
      formattedUserAnswer: str,
    };
  }

  // fraction-input
  const frac =
    typeof rawAnswer === 'object'
      ? rawAnswer
      : { whole: '', numerator: '', denominator: '' };

  const wholeNum = frac.whole && frac.whole.trim() !== '' ? parseInt(frac.whole.trim(), 10) : 0;
  const num = parseInt((frac.numerator || '').trim(), 10);
  const den = parseInt((frac.denominator || '').trim(), 10);

  if (Number.isNaN(wholeNum) || Number.isNaN(num) || Number.isNaN(den) || den <= 0 || num < 0) {
    return {
      isCorrect: false,
      feedbackTitle: 'รูปแบบเศษส่วนไม่สมบูรณ์',
      feedbackDetail: 'กรุณากรอกตัวเศษและตัวส่วน (ตัวส่วนต้องมากกว่า 0)',
      formattedUserAnswer: '-',
    };
  }

  const userTotalNumeric = wholeNum + num / den;
  const userText = wholeNum > 0 ? `${wholeNum} ${num}/${den}` : `${num}/${den}`;
  const isValueMatch = Math.abs(userTotalNumeric - question.numericValue) < 1e-6;

  if (!isValueMatch) {
    return {
      isCorrect: false,
      feedbackTitle: `ยังไม่ตรงค่า ลองดูวิธีคิด (${question.correctDisplay})`,
      feedbackDetail: question.explanation,
      formattedUserAnswer: userText,
    };
  }

  // Check if lowest terms and proper fraction part
  const isProperPart = num < den;
  const isLowest = gcd(num, den) === 1;

  if (!isProperPart || !isLowest) {
    // Allow teacher/pedagogy note or mark as needing lowest terms?
    // Let's check expectedFraction if specified:
    const exp = question.expectedFraction;
    if (exp && exp.whole > 0 && wholeNum === 0) {
      return {
        isCorrect: false,
        isAlmostLowestTerms: true,
        feedbackTitle: 'ค่าเท่ากันแล้ว! แต่ข้อนี้ต้องการรูปจำนวนคละอย่างต่ำ',
        feedbackDetail: `เช่น ${userText} สามารถเขียนเป็นจำนวนคละอย่างต่ำได้คือ ${question.correctDisplay}`,
        formattedUserAnswer: userText,
      };
    }

    return {
      isCorrect: false,
      isAlmostLowestTerms: true,
      feedbackTitle: 'ค่าเท่ากันแล้ว! แต่ยังไม่ได้ทอนเป็นเศษส่วนอย่างต่ำ',
      feedbackDetail: `ลองนำตัวหารร่วมมากมาหารทั้งตัวเศษและตัวส่วน จะได้ ${question.correctDisplay}`,
      formattedUserAnswer: userText,
    };
  }

  return {
    isCorrect: true,
    feedbackTitle: 'สุดยอด! ตอบเป็นเศษส่วนอย่างต่ำได้ถูกต้อง',
    feedbackDetail: question.explanation,
    formattedUserAnswer: userText,
  };
}
