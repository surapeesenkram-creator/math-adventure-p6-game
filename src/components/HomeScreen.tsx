import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Castle,
  ChevronDown,
  ChevronUp,
  Crown,
  Play,
  Sparkles,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { CharacterConfig, Gender, Outfit, StudentProfile } from '../types/game';
import { MathDisplay } from './MathDisplay';

interface HomeScreenProps {
  character: CharacterConfig;
  savedProfiles: StudentProfile[];
  isMuted: boolean;
  onChangeCharacter: (next: CharacterConfig) => void;
  onSelectExistingProfile: (profile: StudentProfile) => void;
  onStartAdventure: () => void;
  onStartTeamBattle: () => void;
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
  onStartTeamBattle,
  onOpenHandbook,
  onOpenTeacherReport,
  onToggleMute,
}: HomeScreenProps) {
  const [showSoloSetup, setShowSoloSetup] = useState(false);

  const setGender = (gender: Gender) => onChangeCharacter({ ...character, gender });
  const setOutfit = (outfit: Outfit) => onChangeCharacter({ ...character, outfit });

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 lg:p-8 overflow-y-auto custom-scrollbar pointer-events-none">
      {/* Top 3-Zone Bar */}
      <header className="w-full max-w-7xl mx-auto flex items-center justify-between gap-4 px-5 py-3 rounded-2xl bg-slate-950/88 border border-purple-500/40 pointer-events-auto shadow-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <Castle className="w-5 h-5 text-amber-300 shrink-0" />
          <span className="font-display font-bold text-sm sm:text-base text-white truncate">
            พิชิตอาณาจักรเศษส่วนและทศนิยม
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200">
          <button
            type="button"
            onClick={onOpenHandbook}
            className="hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
          >
            <BookOpen className="w-4 h-4 text-sky-400" />
            คู่มือคณิตศาสตร์ ป.6
          </button>
          <button
            type="button"
            onClick={onOpenTeacherReport}
            className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
          >
            <BarChart3 className="w-4 h-4 text-emerald-400" />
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
            onClick={onStartTeamBattle}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-105 text-slate-950 font-extrabold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer shadow-md"
          >
            เริ่มการแข่งขัน
          </button>
        </div>
      </header>

      {/* Main Hero Layout — Spacious, Vivid, Smart TV / Projector Readable */}
      <main className="w-full max-w-7xl mx-auto my-auto py-4 flex flex-col lg:flex-row items-center lg:items-end justify-between gap-6">
        {/* Left/Center Main Title & Primary CTA Card */}
        <div className="w-full max-w-2xl rounded-3xl bg-slate-950/90 border-2 border-purple-400/50 p-6 sm:p-8 space-y-6 pointer-events-auto shadow-2xl">
          {/* Colorful Theme Header */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-sky-300">
              <Sparkles className="w-4 h-4 text-pink-400 shrink-0" />
              <span>ผจญภัย 3 มิติในอาณาจักรเวทมนตร์</span>
              <span className="text-slate-500">·</span>
              <span className="text-amber-300">คณิตศาสตร์ ป.6</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold leading-[1.16] tracking-tight bg-gradient-to-r from-yellow-200 via-amber-300 to-pink-300 bg-clip-text text-transparent drop-shadow-[0_3px_14px_rgba(251,191,36,0.32)]">
              พิชิตอาณาจักรเศษส่วนและทศนิยม
            </h1>

            {/* Distinctive Creator Signature */}
            <div className="flex items-center gap-2.5 pt-0.5">
              <Wand2 className="w-5 h-5 text-pink-400 shrink-0" />
              <p className="font-signature text-xl sm:text-2xl font-bold bg-gradient-to-r from-sky-300 via-pink-300 to-amber-200 bg-clip-text text-transparent">
                By ครูญาตินันท์
              </p>
              <Crown className="w-5 h-5 text-amber-300 shrink-0" />
            </div>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              ร่วมผจญภัยข้าม 3 ด่าน 15 ข้อ ตะลุยปราสาทเวทมนตร์ แข่งขันสะสมคะแนนทั้ง 4 ทีม
              พร้อมจับเวลา 30 วินาทีควบคุมโดยคุณครู
            </p>
          </div>

          {/* Primary Prominent CTA Button: เริ่มการแข่งขัน */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={onStartTeamBattle}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400 hover:brightness-105 text-slate-950 font-display font-extrabold text-xl sm:text-2xl flex items-center justify-center gap-3 transition-all cursor-pointer shadow-[0_10px_30px_rgba(251,191,36,0.35)] border-2 border-yellow-200"
            >
              <Trophy className="w-7 h-7 text-purple-900 shrink-0" />
              <span>เริ่มการแข่งขัน</span>
              <Play className="w-6 h-6 fill-current text-slate-950 shrink-0" />
            </button>

            <div className="text-center text-xs sm:text-sm text-amber-200/90 font-medium">
              แข่งขัน 4 ทีม (ทีมอัศวิน · ทีมจอมเวท · ทีมนักธนู · ทีมผู้พิทักษ์)
            </div>
          </div>

          {/* Secondary Expandable Panel: Individual Adventure & Character Setup (Preserved 100%) */}
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <button
              type="button"
              onClick={() => setShowSoloSetup((v) => !v)}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-200 text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <User className="w-4 h-4 text-sky-400" />
                โหมดผจญภัยรายบุคคล / ปรับแต่งตัวละคร 3 มิติ
              </span>
              {showSoloSetup ? (
                <ChevronUp className="w-4 h-4 text-sky-300" />
              ) : (
                <ChevronDown className="w-4 h-4 text-sky-300" />
              )}
            </button>

            {showSoloSetup && (
              <div className="p-4 rounded-2xl bg-slate-900/95 border border-slate-700/80 space-y-3.5">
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
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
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
                      onChange={(e) =>
                        onChangeCharacter({ ...character, classroom: e.target.value })
                      }
                      placeholder="ป.6/1"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-xs text-slate-300 mb-1">ตัวละคร</div>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800">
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
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800">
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
                  <div>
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
                          <span className="text-slate-400 font-mono-num">
                            ({p.gemsCollected.length}/3)
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onStartAdventure}
                  className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  ออกผจญภัยรายบุคคลในโลก 3 มิติ
                </button>
              </div>
            )}

            {/* Mobile Quick Links */}
            <div className="grid grid-cols-2 gap-2 md:hidden">
              <button
                type="button"
                onClick={onOpenHandbook}
                className="py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-sky-400" />
                คู่มือ ป.6
              </button>
              <button
                type="button"
                onClick={onOpenTeacherReport}
                className="py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                รายงานครู
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Floating Magic Fraction/Decimal Emblems + Live 3D Hero Caption */}
        <div className="hidden lg:flex flex-col items-end gap-4 pointer-events-auto">
          {/* Magical Fraction & Decimal Symbols Card */}
          <div className="flex items-center gap-3 animate-float-slow">
            <div className="px-4 py-3 rounded-2xl bg-slate-950/88 border border-sky-400/60 shadow-xl flex items-center gap-2.5 text-sky-300">
              <MathDisplay value={{ numerator: 1, denominator: 2 }} size="md" />
              <span className="text-slate-400 font-bold">=</span>
              <span className="text-amber-300">
                <MathDisplay value={{ decimal: '0.5' }} size="md" />
              </span>
            </div>

            <div className="px-4 py-3 rounded-2xl bg-slate-950/88 border border-pink-400/60 shadow-xl flex items-center gap-2.5 text-pink-300">
              <MathDisplay value={{ numerator: 3, denominator: 4 }} size="md" />
              <span className="text-slate-400 font-bold">=</span>
              <span className="text-yellow-300">
                <MathDisplay value={{ decimal: '0.75' }} size="md" />
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end text-right space-y-1 px-4 py-3 rounded-2xl bg-slate-950/82 border border-purple-500/40 shadow-lg">
            <div className="flex items-center gap-1.5 text-xs text-amber-300 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-pink-400" />
              ตัวละครผจญภัย 3 มิติแบบเรียลไทม์
            </div>
            <div className="text-sm font-semibold text-white">
              {character.name || 'นักผจญภัยน้อย'} · {character.classroom || 'ป.6'}
            </div>
            <div className="text-xs text-sky-200">
              {character.gender === 'boy' ? 'นักผจญภัยชาย' : 'นักผจญภัยหญิง'} ·{' '}
              {character.outfit === 'student' ? 'ชุดนักเรียน' : 'ชุดนักผจญภัย'}
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-7xl mx-auto text-center text-xs text-slate-200/85 pointer-events-none">
        พิชิตอาณาจักรเศษส่วนและทศนิยม · By ครูญาตินันท์ · สื่อการเรียนรู้คณิตศาสตร์ 3 มิติ ชั้น ป.6
      </footer>
    </div>
  );
}
