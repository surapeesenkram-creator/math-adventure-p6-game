import {
  Award,
  BarChart3,
  CheckCircle2,
  Crown,
  Home,
  Medal,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { TeamBattleMatchSummary } from '../types/game';
import { computeTeamRankings } from '../utils/teamBattle';

interface TeamVictoryScreenProps {
  match: TeamBattleMatchSummary;
  onPlayAgain: () => void;
  onOpenTeacherReport: () => void;
  onReturnHome: () => void;
}

export function TeamVictoryScreen({
  match,
  onPlayAgain,
  onOpenTeacherReport,
  onReturnHome,
}: TeamVictoryScreenProps) {
  const rankings = computeTeamRankings(match.teams);
  const topScore = rankings[0]?.state.score ?? 0;
  const winners = rankings.filter((r) => r.rank === 1 && r.state.score > 0);
  const totalCorrect = rankings.reduce((sum, r) => sum + r.state.correctCount, 0);
  const totalWrong = rankings.reduce((sum, r) => sum + r.state.wrongCount, 0);
  const totalAnswered = totalCorrect + totalWrong;
  const overallAccuracy =
    totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-slate-950/84 overflow-y-auto custom-scrollbar">
      <div className="w-full max-w-5xl my-auto rounded-2xl bg-slate-900/96 border border-slate-700 shadow-2xl overflow-hidden">
        {/* Victory Hero Banner */}
        <div className="px-6 py-6 sm:px-8 sm:py-7 border-b border-slate-800 bg-slate-950/90 text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/60 mx-auto">
            {winners.length > 0 ? (
              <Crown className="w-9 h-9 text-amber-300" />
            ) : (
              <Trophy className="w-9 h-9 text-sky-300" />
            )}
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-300">
              <Sparkles className="w-4 h-4" />
              สรุปผลการแข่งขันครบทั้ง 3 ด่าน (15 ข้อ) · คะแนนสะสมรวม
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
              {winners.length === 0
                ? 'สิ้นสุดการแข่งขัน — ขอบคุณทุกทีมที่ร่วมผจญภัย!'
                : winners.length === 1
                  ? `ขอแสดงความยินดี! ทีมชนะเลิศคือ ${winners[0].definition.name}`
                  : `ทีมชนะเลิศร่วมกัน: ${winners.map((w) => w.definition.name).join(' และ ')}`}
            </h2>
            {winners.length > 0 && (
              <p className="text-sm sm:text-base text-slate-300 font-mono-num">
                คะแนนสูงสุด {topScore.toLocaleString()} คะแนน · บันทึกคำตอบ {totalAnswered} ข้อ
                · ความแม่นยำรวม {overallAccuracy}%
              </p>
            )}
          </div>
        </div>

        {/* Ranking Table Sorted Highest -> Lowest Score + Spotlight Cards */}
        <div className="p-5 sm:p-7 space-y-6">
          {/* Sorted Summary Table */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white">
                ตารางสรุปคะแนนทั้ง 4 ทีม (เรียงลำดับจากคะแนนมากไปน้อย)
              </h3>
              <span className="text-xs text-slate-400 font-mono-num">
                รวมทั้งหมด 3 ด่าน (15 ข้อ)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-900 text-slate-300 text-xs">
                  <tr>
                    <th className="py-3 px-4">อันดับ</th>
                    <th className="py-3 px-4">ชื่อทีม</th>
                    <th className="py-3 px-4 text-right">คะแนนรวม</th>
                    <th className="py-3 px-4 text-right">ตอบถูก</th>
                    <th className="py-3 px-4 text-right">ตอบผิด</th>
                    <th className="py-3 px-4 text-right">ความแม่นยำ</th>
                    <th className="py-3 px-4 text-right">เหรียญรางวัล</th>
                    <th className="py-3 px-4">เกียรติยศ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {rankings.map((entry) => {
                    const isWinner = entry.rank === 1 && entry.state.score > 0;
                    return (
                      <tr
                        key={entry.definition.id}
                        className={isWinner ? 'bg-amber-950/35' : 'hover:bg-slate-900/60'}
                      >
                        <td className="py-3.5 px-4 font-mono-num font-extrabold text-amber-300 text-base">
                          #{entry.rank}
                        </td>
                        <td className={`py-3.5 px-4 font-bold text-base ${entry.definition.textClass}`}>
                          {entry.definition.name}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num font-extrabold text-white text-lg">
                          {entry.state.score.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-emerald-400 font-semibold">
                          {entry.state.correctCount} ข้อ
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-rose-400 font-semibold">
                          {entry.state.wrongCount} ข้อ
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-sky-300">
                          {entry.accuracy}%
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-amber-300">
                          {entry.state.medals} เหรียญ
                        </td>
                        <td className="py-3.5 px-4 text-amber-100 text-xs font-medium">
                          {entry.awardLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4-Team Spotlight Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {rankings.map((entry) => {
              const isWinner = entry.rank === 1 && entry.state.score > 0;
              return (
                <div
                  key={entry.definition.id}
                  className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                    isWinner
                      ? 'bg-amber-950/45 border-amber-400 shadow-lg'
                      : 'bg-slate-950/90 border-slate-800'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono-num font-bold text-amber-300">
                        อันดับที่ {entry.rank}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-mono-num text-amber-300">
                        <Medal className="w-3.5 h-3.5" />
                        {entry.state.medals} เหรียญ
                      </span>
                    </div>

                    <h4 className={`text-lg font-extrabold ${entry.definition.textClass}`}>
                      {entry.definition.name}
                    </h4>

                    <div className="text-2xl font-extrabold text-white font-mono-num">
                      {entry.state.score.toLocaleString()} คะแนน
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2.5 border-t border-slate-800/80 text-xs">
                    <div className="flex items-center justify-between font-mono-num">
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        ถูก {entry.state.correctCount}
                      </span>
                      <span className="inline-flex items-center gap-1 text-rose-300">
                        <XCircle className="w-3.5 h-3.5" />
                        ผิด {entry.state.wrongCount}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-amber-200 font-semibold">
                      <Award className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                      <span className="truncate">{entry.awardLabel}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenTeacherReport}
              className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <BarChart3 className="w-4 h-4" />
              ดูรายงานวิเคราะห์สำหรับครู
            </button>

            <button
              type="button"
              onClick={onPlayAgain}
              className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              เริ่มการแข่งขันรอบใหม่
            </button>

            <button
              type="button"
              onClick={onReturnHome}
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Home className="w-4 h-4" />
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
