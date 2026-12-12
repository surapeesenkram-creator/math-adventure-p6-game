import { Printer, X } from 'lucide-react';
import { StudentProfile } from '../types/game';
import {
  analyzeStudentSkills,
  buildTeacherRecommendations,
  computeAuthoritativeTotalScore,
  computeRealmBreakdown,
  getEnrichedMistakes,
  PASS_SKILL_THRESHOLD,
} from '../utils/teacherAnalytics';

interface PrintableStudentReportA4Props {
  student: StudentProfile;
  onClose: () => void;
}

export function PrintableStudentReportA4({
  student,
  onClose,
}: PrintableStudentReportA4Props) {
  const realmBreakdown = computeRealmBreakdown(student);
  const totalScore = computeAuthoritativeTotalScore(student);
  const totalQ = student.attempts.length;
  const correctQ = student.attempts.filter((a) => a.isCorrect).length;
  const wrongQ = totalQ - correctQ;
  const accuracy = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;

  const skills = analyzeStudentSkills(student.attempts);
  const weakSkills = skills.filter((s) => s.status === 'needs_support');
  const mistakes = getEnrichedMistakes(student.attempts);
  const recommendations = buildTeacherRecommendations(skills);
  const printDateStr = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/92 print:static print:inset-auto print:bg-white overflow-y-auto custom-scrollbar">
      {/* Screen-only toolbar */}
      <div className="sticky top-0 z-10 px-5 py-3 bg-slate-900 border-b border-slate-700 flex items-center justify-between gap-3 print:hidden">
        <div className="text-sm font-bold text-white">
          ตัวอย่างรายงานรายบุคคลขนาด A4 · {student.character.name}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            สั่งพิมพ์กระดาษ A4
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
            ปิดตัวอย่าง
          </button>
        </div>
      </div>

      {/* A4 Paper Sheet */}
      <div className="my-6 mx-auto w-full max-w-[210mm] bg-white text-slate-900 p-8 sm:p-10 shadow-2xl print:my-0 print:p-0 print:shadow-none print:max-w-none">
        {/* Header */}
        <header className="border-b-2 border-slate-800 pb-4 mb-5 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-slate-600">
              รายงานผลการเรียนรู้รายบุคคล · กลุ่มสาระการเรียนรู้คณิตศาสตร์ ชั้นประถมศึกษาปีที่ 6
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-0.5">
              MATH ADVENTURE 3D: พิชิตอาณาจักรเศษส่วนและทศนิยม
            </h1>
            <div className="text-xs text-slate-600 mt-1">
              เรื่อง การเปลี่ยนเศษส่วนให้อยู่ในรูปทศนิยม และการเปลี่ยนทศนิยมให้อยู่ในรูปเศษส่วน
            </div>
          </div>
          <div className="text-right text-xs text-slate-600 shrink-0">
            <div>วันที่ออกรายงาน</div>
            <div className="font-semibold text-slate-900">{printDateStr}</div>
          </div>
        </header>

        {/* Student Info & Summary */}
        <section className="grid grid-cols-4 gap-3 mb-5 p-3.5 rounded-lg border border-slate-300 bg-slate-50 print-avoid-break">
          <div>
            <div className="text-[11px] text-slate-500">ชื่อนักเรียน</div>
            <div className="text-sm font-bold text-slate-900">{student.character.name}</div>
            <div className="text-xs text-slate-600">ชั้น {student.character.classroom}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">คะแนนรวม (ผลรวม 3 ด่าน)</div>
            <div className="text-lg font-bold text-slate-900 font-mono-num">
              {totalScore.toLocaleString()} คะแนน
            </div>
            <div className="text-[11px] text-slate-600 font-mono-num">
              เหรียญทอง {student.totalCoins} เหรียญ
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">ความแม่นยำในการทำโจทย์</div>
            <div className="text-lg font-bold text-slate-900 font-mono-num">{accuracy}%</div>
            <div className="text-[11px] text-slate-600 font-mono-num">
              ถูก {correctQ} / ผิด {wrongQ} (รวม {totalQ} ข้อ)
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">ความก้าวหน้าการผจญภัย</div>
            <div className="text-sm font-bold text-slate-900 font-mono-num">
              อัญมณี {student.gemsCollected.length}/3
            </div>
            <div className="text-[11px] text-slate-600">
              {student.bossDefeated ? 'พิชิตราชาปีศาจสำเร็จ' : 'กำลังผจญภัย'}
            </div>
          </div>
        </section>

        {/* 1. Per-Realm Table */}
        <section className="mb-5 print-avoid-break">
          <h2 className="text-sm font-bold text-slate-900 mb-2">
            1. สรุปผลคะแนนและจำนวนข้อถูก-ผิดแยกตามด่าน (3 ดินแดน)
          </h2>
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th className="border border-slate-300 py-1.5 px-2 text-left">ด่าน / ดินแดน</th>
                <th className="border border-slate-300 py-1.5 px-2 text-center">สถานะ</th>
                <th className="border border-slate-300 py-1.5 px-2 text-right">จำนวนข้อที่ทำ</th>
                <th className="border border-slate-300 py-1.5 px-2 text-right">ตอบถูก</th>
                <th className="border border-slate-300 py-1.5 px-2 text-right">ตอบผิด</th>
                <th className="border border-slate-300 py-1.5 px-2 text-right">ความแม่นยำ</th>
                <th className="border border-slate-300 py-1.5 px-2 text-right">คะแนนด่าน</th>
              </tr>
            </thead>
            <tbody>
              {realmBreakdown.map((rb) => (
                <tr key={rb.realmId}>
                  <td className="border border-slate-300 py-1.5 px-2 font-medium">
                    ด่าน {rb.order}: {rb.title}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2 text-center">
                    {rb.completed ? `ผ่าน (${rb.stars} ดาว)` : rb.unlocked ? 'ยังไม่ผ่าน' : 'ล็อก'}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                    {rb.totalQuestions}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num text-emerald-700 font-semibold">
                    {rb.correctCount}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num text-rose-700 font-semibold">
                    {rb.wrongCount}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                    {rb.totalQuestions > 0 ? `${rb.accuracy}%` : '-'}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num font-bold">
                    {rb.bestScore.toLocaleString()}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-100 font-bold">
                <td colSpan={2} className="border border-slate-300 py-1.5 px-2">
                  รวมทั้งหมด 3 ด่าน (ไม่นับซ้ำจากการเล่นซ้ำ)
                </td>
                <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                  {totalQ}
                </td>
                <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num text-emerald-700">
                  {correctQ}
                </td>
                <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num text-rose-700">
                  {wrongQ}
                </td>
                <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                  {totalQ > 0 ? `${accuracy}%` : '-'}
                </td>
                <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                  {totalScore.toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* 2. Skill Analysis */}
        <section className="mb-5 print-avoid-break">
          <h2 className="text-sm font-bold text-slate-900 mb-2">
            2. การวิเคราะห์ทักษะรายตัวชี้วัด (เกณฑ์ผ่านทักษะ ≥ {PASS_SKILL_THRESHOLD}%)
          </h2>
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th className="border border-slate-300 py-1.5 px-2 text-left">ทักษะคณิตศาสตร์ ป.6</th>
                <th className="border border-slate-300 py-1.5 px-2 text-right">ถูก / ทำทั้งหมด</th>
                <th className="border border-slate-300 py-1.5 px-2 text-right">ความแม่นยำ</th>
                <th className="border border-slate-300 py-1.5 px-2 text-left">ผลการประเมิน</th>
              </tr>
            </thead>
            <tbody>
              {skills.map((sk) => (
                <tr key={sk.topic}>
                  <td className="border border-slate-300 py-1.5 px-2 font-medium">{sk.label}</td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num">
                    {sk.total > 0 ? `${sk.correct}/${sk.total} ข้อ` : '-'}
                  </td>
                  <td className="border border-slate-300 py-1.5 px-2 text-right font-mono-num font-bold">
                    {sk.total > 0 ? `${sk.accuracy}%` : '-'}
                  </td>
                  <td
                    className={`border border-slate-300 py-1.5 px-2 font-semibold ${
                      sk.status === 'needs_support'
                        ? 'text-rose-700'
                        : sk.status === 'mastered'
                          ? 'text-emerald-700'
                          : 'text-slate-700'
                    }`}
                  >
                    {sk.statusLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {weakSkills.length > 0 && (
            <div className="mt-2 p-2.5 rounded border border-rose-300 bg-rose-50 text-xs text-rose-900">
              <span className="font-bold">ทักษะที่ยังไม่ผ่านเกณฑ์: </span>
              {weakSkills.map((w) => `${w.label} (${w.accuracy}%)`).join(', ')}
            </div>
          )}
        </section>

        {/* 3. Teacher Remediation Recommendations */}
        <section className="mb-5 print-avoid-break">
          <h2 className="text-sm font-bold text-slate-900 mb-2">
            3. คำแนะนำสำหรับครูในการจัดกิจกรรมซ่อมเสริม
          </h2>
          {recommendations.length === 0 ? (
            <div className="p-3 rounded border border-emerald-300 bg-emerald-50 text-xs text-emerald-900">
              {totalQ === 0
                ? 'นักเรียนยังไม่ได้เริ่มทำแบบทดสอบ สามารถให้เริ่มทำภารกิจจากด่านที่ 1 ได้เลย'
                : 'นักเรียนผ่านเกณฑ์ทุกทักษะที่ประเมินแล้ว (≥ 80%) ครูสามารถมอบหมายโจทย์ปัญหาประยุกต์เพิ่มเติมเพื่อพัฒนาต่อยอดได้'}
            </div>
          ) : (
            <div className="space-y-2.5">
              {recommendations.map((rec) => (
                <div
                  key={rec.topic}
                  className="p-3 rounded border border-slate-300 bg-slate-50 text-xs space-y-1.5"
                >
                  <div className="font-bold text-slate-900">
                    ทักษะ: {rec.topicLabel} (ความแม่นยำ {rec.accuracy}% · ผิด {rec.wrongCount} ข้อ)
                  </div>
                  <div className="text-slate-700">ข้อสังเกต: {rec.diagnosis}</div>
                  <ul className="list-disc pl-5 space-y-0.5 text-slate-800">
                    {rec.activities.map((act, idx) => (
                      <li key={idx}>{act}</li>
                    ))}
                  </ul>
                  <div className="text-[11px] text-slate-600 font-mono-num">
                    ตัวอย่างฝึกซ่อมเสริม: {rec.practiceExamples.join('  |  ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. Mistake Log with Correct Solutions */}
        <section className="mb-6">
          <h2 className="text-sm font-bold text-slate-900 mb-2">
            4. รายละเอียดข้อผิดพลาด พร้อมเฉลยและวิธีคิดที่ถูกต้อง ({mistakes.length} ข้อ)
          </h2>
          {mistakes.length === 0 ? (
            <div className="p-3 rounded border border-slate-300 text-xs text-slate-700">
              ไม่พบข้อผิดพลาดในประวัติการทำโจทย์
            </div>
          ) : (
            <table className="w-full text-[11px] border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-slate-800">
                  <th className="border border-slate-300 py-1.5 px-2 text-left w-28">ด่าน / ทักษะ</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-left">โจทย์</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-center w-20">ตอบ</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-center w-20">เฉลย</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-left">วิธีคิดที่ถูกต้อง</th>
                </tr>
              </thead>
              <tbody>
                {mistakes.slice(-20).map((m, idx) => (
                  <tr key={`${m.attempt.questionId}-${idx}`} className="print-avoid-break">
                    <td className="border border-slate-300 py-1.5 px-2 align-top">
                      <div className="font-semibold">{m.realmTitle}</div>
                      <div className="text-slate-600">{m.topicLabel}</div>
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2 align-top">
                      <div>{m.fullPrompt}</div>
                      {m.promptMathText && (
                        <div className="font-mono-num font-bold mt-0.5">{m.promptMathText}</div>
                      )}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num text-rose-700 font-semibold align-top">
                      {m.attempt.userAnswer}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num text-emerald-700 font-bold align-top">
                      {m.correctAnswerDisplay}
                    </td>
                    <td className="border border-slate-300 py-1.5 px-2 font-mono-num align-top">
                      {m.explanation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Signature Block */}
        <footer className="grid grid-cols-2 gap-8 pt-6 border-t border-slate-300 text-xs text-slate-700 print-avoid-break">
          <div className="text-center space-y-6">
            <div>ลงชื่อ ...................................................... ครูผู้สอน</div>
            <div>(......................................................)</div>
          </div>
          <div className="text-center space-y-6">
            <div>ลงชื่อ ...................................................... ผู้ปกครอง</div>
            <div>(......................................................)</div>
          </div>
        </footer>
      </div>
    </div>
  );
}
