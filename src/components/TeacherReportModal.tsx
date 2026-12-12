import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Gem,
  Printer,
  Search,
  Star,
  Trash2,
  Trophy,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { REALM_MAP } from '../data/realms';
import { QUESTION_BANK } from '../data/questionBank';
import {
  StudentProfile,
  TeamBattleMatchSummary,
  TopicCategory,
} from '../types/game';
import {
  exportMistakesToCSV,
  exportProfilesToCSV,
  exportTeamBattleToCSV,
} from '../utils/storage';
import {
  analyzeStudentSkills,
  buildTeacherRecommendations,
  computeAuthoritativeTotalScore,
  computeRealmBreakdown,
  getEnrichedMistakes,
  PASS_SKILL_THRESHOLD,
  TOPIC_LABELS,
} from '../utils/teacherAnalytics';
import { computeTeamRankings } from '../utils/teamBattle';
import { PrintableStudentReportA4 } from './PrintableStudentReportA4';

interface TeacherReportModalProps {
  profiles: StudentProfile[];
  teamMatches?: TeamBattleMatchSummary[];
  initialTab?: 'individual' | 'team';
  onClearAllData: () => void;
  onClearTeamHistory?: () => void;
  onClose: () => void;
}

export function TeacherReportModal({
  profiles,
  teamMatches = [],
  initialTab = 'individual',
  onClearAllData,
  onClearTeamHistory,
  onClose,
}: TeacherReportModalProps) {
  const [activeTab, setActiveTab] = useState<'individual' | 'team'>(initialTab);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(
    teamMatches[0]?.id ?? null,
  );
  const [confirmClearTeams, setConfirmClearTeams] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    profiles[0]?.id ?? null,
  );
  const [confirmClear, setConfirmClear] = useState(false);
  const [printPreviewStudent, setPrintPreviewStudent] = useState<StudentProfile | null>(null);

  const classrooms = useMemo(() => {
    const set = new Set<string>();
    profiles.forEach((p) => {
      if (p.character.classroom) set.add(p.character.classroom);
    });
    return Array.from(set).sort();
  }, [profiles]);

  const filteredProfiles = useMemo(() => {
    return profiles
      .filter((p) => {
        const matchClass = selectedClass === 'ALL' || p.character.classroom === selectedClass;
        const q = searchQuery.trim().toLowerCase();
        const matchQuery =
          !q ||
          p.character.name.toLowerCase().includes(q) ||
          p.character.classroom.toLowerCase().includes(q);
        return matchClass && matchQuery;
      })
      .sort((a, b) => computeAuthoritativeTotalScore(b) - computeAuthoritativeTotalScore(a));
  }, [profiles, selectedClass, searchQuery]);

  const summary = useMemo(() => {
    const allAttempts = filteredProfiles.flatMap((p) => p.attempts);
    const totalAttempts = allAttempts.length;
    const correctAttempts = allAttempts.filter((a) => a.isCorrect).length;
    const wrongAttempts = totalAttempts - correctAttempts;
    const avgAccuracy =
      totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;
    const bossClearedCount = filteredProfiles.filter((p) => p.bossDefeated).length;

    const topicStats = (Object.keys(TOPIC_LABELS) as TopicCategory[]).map((topic) => {
      const tAttempts = allAttempts.filter((a) => a.topic === topic);
      const tCorrect = tAttempts.filter((a) => a.isCorrect).length;
      const accuracy = tAttempts.length > 0 ? Math.round((tCorrect / tAttempts.length) * 100) : 0;
      return {
        topic,
        label: TOPIC_LABELS[topic],
        total: tAttempts.length,
        correct: tCorrect,
        wrong: tAttempts.length - tCorrect,
        accuracy,
        belowThreshold: tAttempts.length > 0 && accuracy < PASS_SKILL_THRESHOLD,
      };
    });

    return {
      studentCount: filteredProfiles.length,
      totalAttempts,
      correctAttempts,
      wrongAttempts,
      avgAccuracy,
      bossClearedCount,
      topicStats,
    };
  }, [filteredProfiles]);

  const inspectedStudent =
    filteredProfiles.find((p) => p.id === selectedStudentId) ?? filteredProfiles[0] ?? null;

  const inspectedAnalytics = useMemo(() => {
    if (!inspectedStudent) return null;
    const totalScoreSum = computeAuthoritativeTotalScore(inspectedStudent);
    const realmBreakdown = computeRealmBreakdown(inspectedStudent);
    const skills = analyzeStudentSkills(inspectedStudent.attempts);
    const weakSkills = skills.filter((s) => s.status === 'needs_support');
    const mistakes = getEnrichedMistakes(inspectedStudent.attempts);
    const recommendations = buildTeacherRecommendations(skills);
    const totalQ = inspectedStudent.attempts.length;
    const correctQ = inspectedStudent.attempts.filter((a) => a.isCorrect).length;
    const wrongQ = totalQ - correctQ;
    return {
      totalScoreSum,
      realmBreakdown,
      skills,
      weakSkills,
      mistakes,
      recommendations,
      totalQ,
      correctQ,
      wrongQ,
    };
  }, [inspectedStudent]);

  const triggerDownload = (csvContent: string, filename: string) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCSV = () => {
    if (filteredProfiles.length === 0) return;
    const csv = exportProfilesToCSV(filteredProfiles);
    triggerDownload(
      csv,
      `math-adventure-3d-summary-${new Date().toISOString().slice(0, 10)}.csv`,
    );
  };

  const handleDownloadMistakesCSV = () => {
    if (filteredProfiles.length === 0) return;
    const csv = exportMistakesToCSV(filteredProfiles);
    triggerDownload(
      csv,
      `math-adventure-3d-mistakes-${new Date().toISOString().slice(0, 10)}.csv`,
    );
  };

  const handleDownloadTeamCSV = () => {
    if (teamMatches.length === 0) return;
    const csv = exportTeamBattleToCSV(teamMatches);
    triggerDownload(
      csv,
      `math-adventure-3d-team-battle-${new Date().toISOString().slice(0, 10)}.csv`,
    );
  };

  const inspectedMatch =
    teamMatches.find((m) => m.id === selectedMatchId) ?? teamMatches[0] ?? null;

  const inspectedMatchRankings = useMemo(
    () => (inspectedMatch ? computeTeamRankings(inspectedMatch.teams) : []),
    [inspectedMatch],
  );

  const inspectedMatchMistakes = useMemo(() => {
    if (!inspectedMatch) return [];
    const qMap = new Map(QUESTION_BANK.map((q) => [q.id, q]));
    return inspectedMatch.attempts
      .filter((a) => !a.isCorrect)
      .map((a) => {
        const q = qMap.get(a.questionId);
        return {
          attempt: a,
          realmTitle: REALM_MAP[a.realmId]?.title ?? a.realmId,
          topicLabel: TOPIC_LABELS[a.topic] ?? a.topic,
          explanation: q?.explanation ?? '',
        };
      });
  }, [inspectedMatch]);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 print:hidden">
        <div className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/70">
            <div className="flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  รายงานผลการเรียนรู้สำหรับครู (ป.6)
                </h2>
                <p className="text-xs text-slate-400">
                  คะแนนรวมคำนวณจากผลรวม 3 ด่านอย่างถูกต้อง · ไม่นับซ้ำจากการเล่นซ้ำ
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeTab === 'individual' ? (
                <>
                  <button
                    type="button"
                    disabled={filteredProfiles.length === 0}
                    onClick={handleDownloadCSV}
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    ดาวน์โหลด CSV สรุปผล
                  </button>

                  <button
                    type="button"
                    disabled={summary.wrongAttempts === 0}
                    onClick={handleDownloadMistakesCSV}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="ส่งออกรายละเอียดข้อที่นักเรียนตอบผิดพร้อมวิธีคิด"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-sky-400" />
                    CSV ข้อผิดพลาด
                  </button>

                  {profiles.length > 0 && !confirmClear && (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-900/70 text-slate-300 hover:text-rose-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      ล้างข้อมูล
                    </button>
                  )}

                  {confirmClear && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950 border border-rose-700">
                      <span className="text-xs text-rose-200">ยืนยันลบทั้งหมด?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearAllData();
                          setConfirmClear(false);
                          setSelectedStudentId(null);
                        }}
                        className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                      >
                        ลบ
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="px-2 py-1 rounded bg-slate-800 text-slate-200 text-xs cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={teamMatches.length === 0}
                    onClick={handleDownloadTeamCSV}
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    ดาวน์โหลด CSV แข่งขันกลุ่ม
                  </button>

                  {teamMatches.length > 0 && onClearTeamHistory && !confirmClearTeams && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearTeams(true)}
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-900/70 text-slate-300 hover:text-rose-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      ล้างประวัติกลุ่ม
                    </button>
                  )}

                  {confirmClearTeams && onClearTeamHistory && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950 border border-rose-700">
                      <span className="text-xs text-rose-200">ยืนยันลบประวัติกลุ่ม?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearTeamHistory();
                          setConfirmClearTeams(false);
                          setSelectedMatchId(null);
                        }}
                        className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                      >
                        ลบ
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearTeams(false)}
                        className="px-2 py-1 rounded bg-slate-800 text-slate-200 text-xs cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="ปิดรายงาน"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Report Mode Tabs */}
          <div className="px-6 pt-3 pb-0 border-b border-slate-800 bg-slate-950/40 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('individual')}
              className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'individual'
                  ? 'border-amber-400 text-amber-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              รายงานรายบุคคล ({profiles.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('team')}
              className={`px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'team'
                  ? 'border-purple-400 text-purple-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              รายงานแข่งขันกลุ่ม 4 ทีม ({teamMatches.length})
            </button>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar space-y-6">
            {activeTab === 'team' ? (
              teamMatches.length === 0 ? (
                <div className="py-14 text-center space-y-3 rounded-xl bg-slate-950 border border-slate-800">
                  <Trophy className="w-10 h-10 text-purple-400 mx-auto" />
                  <h3 className="text-lg font-bold text-white">
                    ยังไม่มีประวัติการแข่งขันแบบกลุ่ม (Team Battle)
                  </h3>
                  <p className="text-sm text-slate-400 max-w-md mx-auto">
                    เมื่อครูเปิดโหมดแข่งขันกลุ่ม 4 ทีมและกด &quot;จบการแข่งขัน&quot; สรุปคะแนน อันดับ เหรียญรางวัล และข้อผิดพลาดจะถูกบันทึกและแสดงที่นี่
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Match Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm font-bold text-white">
                      ประวัติการแข่งขันแบบกลุ่มทั้งหมด ({teamMatches.length} รอบ)
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {teamMatches.map((m, idx) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMatchId(m.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                            inspectedMatch?.id === m.id
                              ? 'bg-purple-500 text-white font-bold'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          รอบ #{teamMatches.length - idx} ·{' '}
                          {new Date(m.endedAt).toLocaleTimeString('th-TH', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </button>
                      ))}
                    </div>
                  </div>

                  {inspectedMatch && (
                    <>
                      {/* 4-Team Match Rankings */}
                      <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-bold text-white">
                            ตารางอันดับและคะแนน 4 กลุ่ม
                          </div>
                          <div className="text-xs text-slate-400 font-mono-num">
                            จบการแข่งขันเมื่อ {new Date(inspectedMatch.endedAt).toLocaleString('th-TH')}
                          </div>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="bg-slate-900 text-slate-400 text-xs">
                              <tr>
                                <th className="py-2.5 px-4">อันดับ</th>
                                <th className="py-2.5 px-4">กลุ่ม</th>
                                <th className="py-2.5 px-4 text-right">คะแนนรวม</th>
                                <th className="py-2.5 px-4 text-right">ตอบถูก</th>
                                <th className="py-2.5 px-4 text-right">ตอบผิด</th>
                                <th className="py-2.5 px-4 text-right">ความแม่นยำ</th>
                                <th className="py-2.5 px-4 text-right">เหรียญ</th>
                                <th className="py-2.5 px-4">รางวัล</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/80">
                              {inspectedMatchRankings.map((r) => (
                                <tr key={r.definition.id} className="hover:bg-slate-900/60">
                                  <td className="py-3 px-4 font-mono-num font-bold text-amber-300">
                                    #{r.rank}
                                  </td>
                                  <td className={`py-3 px-4 font-bold ${r.definition.textClass}`}>
                                    {r.definition.name}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono-num font-bold text-white">
                                    {r.state.score.toLocaleString()}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono-num text-emerald-400">
                                    {r.state.correctCount}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono-num text-rose-400">
                                    {r.state.wrongCount}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono-num text-sky-300">
                                    {r.accuracy}%
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono-num text-amber-300">
                                    {r.state.medals}
                                  </td>
                                  <td className="py-3 px-4 text-slate-200 text-xs">
                                    {r.awardLabel}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Team Battle Mistakes Log */}
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
                        <div className="text-sm font-bold text-white">
                          ข้อที่ตอบผิดในรอบนี้ พร้อมเฉลยและวิธีคิด ({inspectedMatchMistakes.length} ข้อ)
                        </div>
                        {inspectedMatchMistakes.length === 0 ? (
                          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs text-emerald-300">
                            ยอดเยี่ยม! ไม่มีข้อที่ตอบผิดในรอบการแข่งขันนี้
                          </div>
                        ) : (
                          <div className="max-h-72 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                            {inspectedMatchMistakes.map((m) => (
                              <div
                                key={m.attempt.id}
                                className="p-3 rounded-lg bg-slate-900 border border-rose-900/50 text-xs space-y-1.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                                  <span className="font-semibold text-amber-300">
                                    {m.attempt.teamName}
                                  </span>
                                  <span>
                                    {m.realmTitle} · {m.topicLabel}
                                  </span>
                                </div>
                                <div className="text-slate-100 font-medium">{m.attempt.prompt}</div>
                                <div className="flex flex-wrap items-center gap-4 font-mono-num">
                                  <span className="inline-flex items-center gap-1 text-rose-300">
                                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                                    ตอบ: {m.attempt.selectedLabel}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    เฉลย: {m.attempt.correctDisplay}
                                  </span>
                                </div>
                                {m.explanation && (
                                  <div className="text-[11px] text-sky-200 bg-slate-950/90 border border-slate-800 rounded px-2.5 py-1.5 font-mono-num">
                                    วิธีคิด: {m.explanation}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            ) : profiles.length === 0 ? (
              <div className="py-14 text-center space-y-3 rounded-xl bg-slate-950 border border-slate-800">
                <Users className="w-10 h-10 text-slate-500 mx-auto" />
                <h3 className="text-lg font-bold text-white">ยังไม่มีบันทึกผลการเล่นของนักเรียน</h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  เมื่อนักเรียนสร้างตัวละครและเข้าทำภารกิจในดินแดนต่าง ๆ คะแนน ความแม่นยำ และข้อผิดพลาดจะถูกบันทึกและแสดงผลที่นี่โดยอัตโนมัติ
                </p>
              </div>
            ) : (
              <>
                {/* Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ค้นหาชื่อนักเรียน หรือห้องเรียน..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedClass('ALL')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                        selectedClass === 'ALL'
                          ? 'bg-amber-400 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      ทุกห้อง
                    </button>
                    {classrooms.map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setSelectedClass(cls)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                          selectedClass === cls
                            ? 'bg-amber-400 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>
                </div>

                {/* KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">นักเรียนทั้งหมด</div>
                    <div className="text-2xl font-bold text-white font-mono-num mt-1">
                      {summary.studentCount} คน
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">ทำโจทย์สะสม (ถูก / ผิด)</div>
                    <div className="text-2xl font-bold text-sky-300 font-mono-num mt-1">
                      {summary.totalAttempts} ข้อ
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                      ถูก {summary.correctAttempts} · ผิด {summary.wrongAttempts}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">ความแม่นยำเฉลี่ย</div>
                    <div className="text-2xl font-bold text-emerald-400 font-mono-num mt-1">
                      {summary.avgAccuracy}%
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-xs text-slate-400">พิชิตราชาปีศาจแล้ว</div>
                    <div className="text-2xl font-bold text-amber-300 font-mono-num mt-1">
                      {summary.bossClearedCount} คน
                    </div>
                  </div>
                </div>

                {/* Class-Wide Topic Breakdown */}
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">
                      ภาพรวมความเข้าใจแยกตามสาระการเรียนรู้ (เกณฑ์ผ่าน ≥ {PASS_SKILL_THRESHOLD}%)
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {summary.topicStats.map((st) => (
                      <div key={st.topic} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-slate-200 font-medium inline-flex items-center gap-1.5">
                            {st.belowThreshold && (
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            )}
                            {st.label}
                          </span>
                          <span
                            className={`font-mono-num ${
                              st.belowThreshold ? 'text-rose-300 font-semibold' : 'text-slate-400'
                            }`}
                          >
                            {st.total > 0
                              ? `${st.accuracy}% (ถูก ${st.correct} / ผิด ${st.wrong})`
                              : 'ยังไม่มีข้อมูล'}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              st.belowThreshold ? 'bg-rose-500' : 'bg-amber-400'
                            }`}
                            style={{ width: `${st.accuracy}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Table + Individual Drill-Down */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left: Student Table */}
                  <div className="lg:col-span-5 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-800 text-sm font-bold text-white">
                      ตารางคะแนนนักเรียนรายบุคคล (คลิกเพื่อดูวิเคราะห์รายคน)
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead className="bg-slate-900 text-slate-400 text-xs">
                          <tr>
                            <th className="py-2.5 px-3">ชื่อนักเรียน</th>
                            <th className="py-2.5 px-3">ห้อง</th>
                            <th className="py-2.5 px-3 text-right">คะแนนรวม</th>
                            <th className="py-2.5 px-3 text-right">อัญมณี</th>
                            <th className="py-2.5 px-3 text-right">แม่นยำ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                          {filteredProfiles.map((stu) => {
                            const totalQ = stu.attempts.length;
                            const correctQ = stu.attempts.filter((a) => a.isCorrect).length;
                            const acc = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;
                            const stuTotalScore = computeAuthoritativeTotalScore(stu);
                            const isSelected = inspectedStudent?.id === stu.id;

                            return (
                              <tr
                                key={stu.id}
                                onClick={() => setSelectedStudentId(stu.id)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected ? 'bg-slate-800/90' : 'hover:bg-slate-900/80'
                                }`}
                              >
                                <td className="py-2.5 px-3 font-medium text-white">
                                  <div className="flex items-center gap-1.5">
                                    <span>{stu.character.name}</span>
                                    {stu.bossDefeated && (
                                      <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-slate-300">
                                  {stu.character.classroom}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-num font-bold text-amber-300">
                                  {stuTotalScore.toLocaleString()}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-num text-purple-300">
                                  {stu.gemsCollected.length}/3
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-num text-emerald-400">
                                  {totalQ > 0 ? `${acc}%` : '-'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Right: Comprehensive Individual Student Analytics */}
                  <div className="lg:col-span-7 rounded-xl bg-slate-950 border border-slate-800 p-4 sm:p-5 space-y-5">
                    {inspectedStudent && inspectedAnalytics ? (
                      <>
                        {/* Student Header + A4 Print Button */}
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-base sm:text-lg font-bold text-white">
                                {inspectedStudent.character.name}
                              </h4>
                              <span className="text-xs text-slate-400">
                                · {inspectedStudent.character.classroom}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 font-mono-num mt-1">
                              <span className="text-amber-300 font-bold">
                                คะแนนรวม {inspectedAnalytics.totalScoreSum.toLocaleString()}
                              </span>
                              <span className="text-yellow-300">
                                เหรียญทอง {inspectedStudent.totalCoins}
                              </span>
                              <span className="text-purple-300 inline-flex items-center gap-1">
                                <Gem className="w-3.5 h-3.5" />
                                {inspectedStudent.gemsCollected.length}/3 อัญมณี
                              </span>
                              <span>
                                ถูก {inspectedAnalytics.correctQ} / ผิด {inspectedAnalytics.wrongQ}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setPrintPreviewStudent(inspectedStudent)}
                            className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Printer className="w-4 h-4" />
                            รายงานรายบุคคล (A4)
                          </button>
                        </div>

                        {/* 1. Verified 4-Realm Sum & Per-Realm Correct/Wrong */}
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs font-bold text-white">
                              ผลคะแนนและจำนวนข้อถูก-ผิดแยกตามด่าน (3 ดินแดน)
                            </div>
                            <div className="text-[11px] font-mono-num text-emerald-300">
                              {inspectedAnalytics.realmBreakdown
                                .map((rb) => rb.bestScore)
                                .join(' + ')}{' '}
                              = {inspectedAnalytics.totalScoreSum.toLocaleString()} คะแนน
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {inspectedAnalytics.realmBreakdown.map((rb) => (
                              <div
                                key={rb.realmId}
                                className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="text-xs font-semibold text-white truncate">
                                    ด่าน {rb.order}: {rb.title}
                                  </div>
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    {[1, 2, 3].map((s) => (
                                      <Star
                                        key={s}
                                        className={`w-3 h-3 ${
                                          s <= rb.stars
                                            ? 'text-amber-400 fill-amber-400'
                                            : 'text-slate-700'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </div>

                                <div className="flex items-center justify-between text-xs font-mono-num">
                                  <span className="text-amber-300 font-bold">
                                    {rb.bestScore.toLocaleString()} คะแนน
                                  </span>
                                  <span className="text-slate-300">
                                    {rb.totalQuestions > 0 ? (
                                      <>
                                        <span className="text-emerald-400">
                                          ถูก {rb.correctCount}
                                        </span>
                                        {' · '}
                                        <span className="text-rose-400">ผิด {rb.wrongCount}</span>
                                        {` (${rb.accuracy}%)`}
                                      </>
                                    ) : (
                                      <span className="text-slate-500">ยังไม่เคยเข้าทำ</span>
                                    )}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 2. Skill Gap Analysis */}
                        <div className="space-y-2.5">
                          <div className="text-xs font-bold text-white">
                            วิเคราะห์ทักษะรายด้าน (เกณฑ์ผ่าน ≥ {PASS_SKILL_THRESHOLD}%)
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {inspectedAnalytics.skills.map((sk) => (
                              <div
                                key={sk.topic}
                                className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                                  sk.status === 'needs_support'
                                    ? 'bg-rose-950/50 border-rose-700/70 text-rose-100'
                                    : sk.status === 'mastered'
                                      ? 'bg-emerald-950/40 border-emerald-800/70 text-emerald-100'
                                      : 'bg-slate-900 border-slate-800 text-slate-300'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-semibold truncate">{sk.label}</div>
                                  <div className="text-[11px] opacity-85 inline-flex items-center gap-1 mt-0.5">
                                    {sk.status === 'needs_support' && (
                                      <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />
                                    )}
                                    {sk.status === 'mastered' && (
                                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                                    )}
                                    <span>{sk.statusLabel}</span>
                                  </div>
                                </div>
                                <div className="text-right font-mono-num shrink-0">
                                  <div className="font-bold">
                                    {sk.total > 0 ? `${sk.accuracy}%` : '-'}
                                  </div>
                                  {sk.total > 0 && (
                                    <div className="text-[10px] opacity-80">
                                      {sk.correct}/{sk.total} ข้อ
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 3. Teacher Remediation Recommendations */}
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                            <BookOpenCheck className="w-4 h-4 shrink-0" />
                            <span>คำแนะนำสำหรับครูในการจัดกิจกรรมซ่อมเสริม</span>
                          </div>
                          {inspectedAnalytics.recommendations.length === 0 ? (
                            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs text-emerald-300">
                              {inspectedAnalytics.totalQ === 0
                                ? 'นักเรียนยังไม่ได้เริ่มทำแบบทดสอบ เมื่อมีผลคะแนนแล้ว ระบบจะวิเคราะห์แนวทางซ่อมเสริมให้อัตโนมัติ'
                                : 'นักเรียนผ่านเกณฑ์ดีทุกทักษะที่ประเมินแล้ว สามารถส่งเสริมด้วยโจทย์ท้าทายเพิ่มเติมได้'}
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {inspectedAnalytics.recommendations.map((rec) => (
                                <div
                                  key={rec.topic}
                                  className="p-3 rounded-lg bg-slate-900 border border-sky-900/60 text-xs space-y-1.5"
                                >
                                  <div className="font-bold text-white">
                                    เสริมทักษะ: {rec.topicLabel}{' '}
                                    <span className="font-mono-num text-amber-300">
                                      ({rec.accuracy}% · ผิด {rec.wrongCount} ข้อ)
                                    </span>
                                  </div>
                                  <p className="text-slate-300">{rec.diagnosis}</p>
                                  <ul className="list-disc pl-4 space-y-1 text-slate-200">
                                    {rec.activities.map((act, idx) => (
                                      <li key={idx}>{act}</li>
                                    ))}
                                  </ul>
                                  <div className="pt-1 text-[11px] font-mono-num text-sky-300">
                                    ตัวอย่างโจทย์ฝึกเพิ่ม: {rec.practiceExamples.join('  |  ')}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* 4. Detailed Mistake Log with Solutions & Explanations */}
                        <div className="space-y-2.5">
                          <div className="text-xs font-bold text-white">
                            รายละเอียดข้อผิดพลาด พร้อมเฉลยและวิธีคิดที่ถูกต้อง (
                            {inspectedAnalytics.mistakes.length} ข้อ)
                          </div>
                          {inspectedAnalytics.mistakes.length === 0 ? (
                            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs text-emerald-300">
                              {inspectedAnalytics.totalQ === 0
                                ? 'ยังไม่มีประวัติการตอบคำถาม'
                                : 'ยอดเยี่ยม! ยังไม่มีข้อที่ตอบผิด'}
                            </div>
                          ) : (
                            <div className="max-h-64 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                              {inspectedAnalytics.mistakes
                                .slice()
                                .reverse()
                                .map((m, i) => (
                                  <div
                                    key={`${m.attempt.questionId}-${m.attempt.timestamp}-${i}`}
                                    className="p-3 rounded-lg bg-slate-900 border border-rose-900/50 text-xs space-y-1.5"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                                      <span>{m.realmTitle}</span>
                                      <span>{m.topicLabel}</span>
                                    </div>
                                    <div className="text-slate-100 font-medium">
                                      {m.fullPrompt}
                                      {m.promptMathText && (
                                        <span className="ml-2 font-mono-num font-bold text-amber-300">
                                          [{m.promptMathText}]
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-4 font-mono-num">
                                      <span className="inline-flex items-center gap-1 text-rose-300">
                                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                                        ตอบ: {m.attempt.userAnswer}
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                        เฉลย: {m.correctAnswerDisplay}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-sky-200 bg-slate-950/90 border border-slate-800 rounded px-2.5 py-1.5 font-mono-num">
                                      วิธีคิด: {m.explanation}
                                    </div>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Individual A4 Print Preview & Print Layer */}
      {printPreviewStudent && (
        <PrintableStudentReportA4
          student={printPreviewStudent}
          onClose={() => setPrintPreviewStudent(null)}
        />
      )}
    </>
  );
}
