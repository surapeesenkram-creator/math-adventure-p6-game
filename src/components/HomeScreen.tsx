import { BarChart3, BookOpen, Play, Sparkles, User, Volume2, VolumeX } from 'lucide-react';
import { CharacterConfig, Gender, Outfit, StudentProfile } from '../types/game';

interface HomeScreenProps {
  character: CharacterConfig;
  savedProfiles: StudentProfile[];
  isMuted: boolean;
  onChangeCharacter: (next: CharacterConfig) => void;
  onSelectExistingProfile: (profile: StudentProfile) => void;
  onStartAdventure: () => void;
  onOpenHandbook: () => void;
  onOpenTeacherReport: () => void;
  onToggleMute: () => void;
}

export function HomeScreen({
  character,
  savedProfiles,
  isMuted,
  onChangeCharacter,
  onSelectExistingProfile,
  onStartAdventure,
  onOpenHandbook,
  onOpenTeacherReport,
  onToggleMute,
}: HomeScreenProps) {
  const setGender = (gender: Gender) => onChangeCharacter({ ...character, gender });
  const setOutfit = (outfit: Outfit) => onChangeCharacter({ ...character, outfit });

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 lg:p-8 pointer-events-none">
      {/* Top 3-Zone Bar */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4 px-5 py-3 rounded-xl bg-slate-950/86 border border-slate-700/80 pointer-events-auto">
        <div className="font-display font-bold text-base sm:text-lg text-white whitespace-nowrap shrink-0">
          MATH ADVENTURE 3D
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200">
          <button
            type="button"
            onClick={onOpenHandbook}
            className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
          >
            <BookOpen className="w-4 h-4" />
            คู่มือคณิตศาสตร์ ป.6
          </button>
          <button
            type="button"
            onClick={onOpenTeacherReport}
            className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
          >
            <BarChart3 className="w-4 h-4" />
            รายงานผลสำหรับครู
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
            aria-label={isMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
            title={isMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onStartAdventure}
            className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            เริ่มผจญภัย
          </button>
        </div>
      </header>

      {/* Main Content Grid — Left Panel leaves Center/Right open to admire live 3D Hero */}
      <main className="w-full max-w-6xl mx-auto my-auto flex flex-col lg:flex-row items-center lg:items-end justify-between gap-6">
        <div className="w-full max-w-md rounded-2xl bg-slate-950/90 border border-slate-700/90 p-5 sm:p-6 space-y-5 pointer-events-auto shadow-2xl">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-amber-300">
              คณิตศาสตร์ ป.6 · เศษส่วนและทศนิยม
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              พิชิตอาณาจักรเศษส่วนและทศนิยม
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              ผจญภัยข้าม 4 ดินแดน 3 มิติ รวบรวมอัญมณีแห่งความรู้ และปราบราชาปีศาจแห่งความผิดพลาด
            </p>
          </div>

          {/* Character Customization */}
          <div className="space-y-3 pt-1 border-t border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label htmlFor="hero-name" className="block text-xs text-slate-300 mb-1">
                  ชื่อนักผจญภัย
                </label>
                <input
                  id="hero-name"
                  type="text"
                  maxLength={24}
                  value={character.name}
                  onChange={(e) => onChangeCharacter({ ...character, name: e.target.value })}
                  placeholder="กรอกชื่อเล่นหรือชื่อจริง"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label htmlFor="hero-class" className="block text-xs text-slate-300 mb-1">
                  ห้องเรียน
                </label>
                <input
                  id="hero-class"
                  type="text"
                  maxLength={12}
                  value={character.classroom}
                  onChange={(e) => onChangeCharacter({ ...character, classroom: e.target.value })}
                  placeholder="ป.6/1"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="text-xs text-slate-300 mb-1">ตัวละคร</div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setGender('boy')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      character.gender === 'boy'
                        ? 'bg-sky-500 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    ชาย
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('girl')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      character.gender === 'girl'
                        ? 'bg-pink-500 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    หญิง
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-300 mb-1">เครื่องแต่งกาย</div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setOutfit('student')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      character.outfit === 'student'
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    นักเรียน
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutfit('adventurer')}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      character.outfit === 'adventurer'
                        ? 'bg-purple-500 text-white font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    นักผจญภัย
                  </button>
                </div>
              </div>
            </div>

            {savedProfiles.length > 0 && (
              <div className="pt-1">
                <div className="text-xs text-slate-400 mb-1.5">ผู้เล่นที่บันทึกไว้</div>
                <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto custom-scrollbar">
                  {savedProfiles.slice(0, 6).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectExistingProfile(p)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition-colors cursor-pointer"
                    >
                      <User className="w-3 h-3 text-amber-300" />
                      <span>{p.character.name}</span>
                      <span className="text-slate-400 font-mono-num">({p.gemsCollected.length}/4)</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={onStartAdventure}
              className="w-full py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
            >
              <Play className="w-5 h-5 fill-current" />
              ออกผจญภัยในโลก 3 มิติ
            </button>

            <div className="grid grid-cols-2 gap-2 md:hidden">
              <button
                type="button"
                onClick={onOpenHandbook}
                className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-sky-400" />
                คู่มือ ป.6
              </button>
              <button
                type="button"
                onClick={onOpenTeacherReport}
                className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                รายงานครู
              </button>
            </div>
          </div>
        </div>

        {/* Right Side Subtle 3D Preview Caption */}
        <div className="hidden lg:flex flex-col items-end text-right space-y-1 px-4 py-3 rounded-xl bg-slate-950/75 border border-slate-800/80 pointer-events-auto">
          <div className="flex items-center gap-1.5 text-xs text-amber-300 font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            ตัวอย่างตัวละคร 3 มิติแบบเรียลไทม์
          </div>
          <div className="text-sm font-semibold text-white">
            {character.name || 'นักผจญภัยน้อย'} · {character.classroom || 'ป.6'}
          </div>
          <div className="text-xs text-slate-300">
            {character.gender === 'boy' ? 'นักผจญภัยชาย' : 'นักผจญภัยหญิง'} ·{' '}
            {character.outfit === 'student' ? 'ชุดนักเรียน' : 'ชุดนักผจญภัย'}
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto text-center text-xs text-slate-300/80 pointer-events-none">
        เกมการเรียนรู้คณิตศาสตร์ ชั้นประถมศึกษาปีที่ 6 · ควบคุมด้วย WASD / ปุ่มลูกศร หรือปุ่มสัมผัสบนหน้าจอ
      </footer>
    </div>
  );
}
