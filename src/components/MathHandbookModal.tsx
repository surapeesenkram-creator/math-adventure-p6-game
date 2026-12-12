import { useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { FractionVisualBar, MathDisplay } from './MathDisplay';

interface MathHandbookModalProps {
  onClose: () => void;
}

const CONVERSION_PAIRS = [
  { den: 2, mult: 5, target: 10, label: 'ส่วน 2 → คูณ 5 ได้ส่วน 10' },
  { den: 5, mult: 2, target: 10, label: 'ส่วน 5 → คูณ 2 ได้ส่วน 10' },
  { den: 4, mult: 25, target: 100, label: 'ส่วน 4 → คูณ 25 ได้ส่วน 100' },
  { den: 20, mult: 5, target: 100, label: 'ส่วน 20 → คูณ 5 ได้ส่วน 100' },
  { den: 25, mult: 4, target: 100, label: 'ส่วน 25 → คูณ 4 ได้ส่วน 100' },
  { den: 8, mult: 125, target: 1000, label: 'ส่วน 8 → คูณ 125 ได้ส่วน 1,000' },
];

export function MathHandbookModal({ onClose }: MathHandbookModalProps) {
  const [selectedPairIdx, setSelectedPairIdx] = useState(2); // default den=4
  const [numerator, setNumerator] = useState(3);

  const pair = CONVERSION_PAIRS[selectedPairIdx];
  const clampedNum = Math.min(numerator, pair.den);
  const scaledNum = clampedNum * pair.mult;
  const decimalValue = (clampedNum / pair.den).toString();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/82">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="text-lg sm:text-xl font-bold text-white">
              คู่มือคณิตศาสตร์ ป.6 · เศษส่วนและทศนิยม
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="ปิดคู่มือ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar space-y-6">
          {/* Interactive Explorer */}
          <section className="space-y-4">
            <h3 className="text-base font-semibold text-amber-300">
              ห้องทดลองแปลงเศษส่วนเป็นทศนิยมแบบเห็นภาพ
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CONVERSION_PAIRS.map((p, idx) => (
                <button
                  key={p.den}
                  type="button"
                  onClick={() => {
                    setSelectedPairIdx(idx);
                    if (numerator > p.den) setNumerator(1);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-medium text-left transition-colors cursor-pointer ${
                    selectedPairIdx === idx
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="num-slider" className="text-sm text-slate-300">
                  ปรับตัวเศษ: <span className="font-mono-num font-bold text-white">{clampedNum}</span> / {pair.den}
                </label>
                <input
                  id="num-slider"
                  type="range"
                  min={1}
                  max={pair.den}
                  value={clampedNum}
                  onChange={(e) => setNumerator(Number(e.target.value))}
                  className="w-44 accent-amber-400 cursor-pointer"
                />
              </div>

              <FractionVisualBar numerator={clampedNum} denominator={pair.den} />

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-white">
                <MathDisplay value={{ numerator: clampedNum, denominator: pair.den }} size="lg" />
                <span className="text-slate-400 text-lg">=</span>
                <span className="text-sm sm:text-base font-mono-num text-sky-300">
                  ({clampedNum} × {pair.mult}) / ({pair.den} × {pair.mult})
                </span>
                <span className="text-slate-400 text-lg">=</span>
                <MathDisplay value={{ numerator: scaledNum, denominator: pair.target }} size="lg" />
                <span className="text-slate-400 text-lg">=</span>
                <span className="text-2xl sm:text-3xl font-mono-num font-bold text-amber-400">
                  {decimalValue}
                </span>
              </div>
            </div>
          </section>

          {/* Two Core Principles */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/80 space-y-2">
              <h4 className="font-semibold text-emerald-300">
                1. เศษส่วน → ทศนิยม
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed">
                ทำตัวส่วนให้เป็น 10, 100 หรือ 1,000 โดยนำจำนวนเดียวกันมาคูณทั้งตัวเศษและตัวส่วน:
              </p>
              <ul className="text-xs sm:text-sm text-slate-200 space-y-1 font-mono-num">
                <li>• ส่วน 10 → ทศนิยม 1 ตำแหน่ง (3/10 = 0.3)</li>
                <li>• ส่วน 100 → ทศนิยม 2 ตำแหน่ง (25/100 = 0.25)</li>
                <li>• ส่วน 1,000 → ทศนิยม 3 ตำแหน่ง (125/1000 = 0.125)</li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/70 border border-slate-700/80 space-y-2">
              <h4 className="font-semibold text-sky-300">
                2. ทศนิยม → เศษส่วนอย่างต่ำ
              </h4>
              <p className="text-sm text-slate-300 leading-relaxed">
                เขียนทศนิยมเป็นเศษส่วนที่มีส่วนเป็น 10, 100, 1,000 แล้วทอนให้เป็นเศษส่วนอย่างต่ำ:
              </p>
              <ul className="text-xs sm:text-sm text-slate-200 space-y-1 font-mono-num">
                <li>• 0.6 = 6/10 = (6÷2)/(10÷2) = 3/5</li>
                <li>• 0.75 = 75/100 = (75÷25)/(100÷25) = 3/4</li>
                <li>• 2.5 = 2 5/10 = 2 1/2</li>
              </ul>
            </div>
          </section>
        </div>

        <div className="px-6 py-3 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            เข้าใจแล้ว กลับไปผจญภัย
          </button>
        </div>
      </div>
    </div>
  );
}
