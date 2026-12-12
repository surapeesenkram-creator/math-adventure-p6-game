import { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Coins,
  Gem,
  Home,
  Lock,
  Navigation,
  Sparkles,
  Star,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { REALMS, REALM_MAP } from '../data/realms';
import { VirtualInputState } from '../three/FantasySceneCanvas';
import { RealmId, StudentProfile } from '../types/game';
import { computeAuthoritativeTotalScore } from '../utils/teacherAnalytics';

interface ExploreHUDProps {
  profile: StudentProfile;
  nearRealmId: RealmId | null;
  isMuted: boolean;
  virtualInputRef: React.MutableRefObject<VirtualInputState>;
  onWarpToRealm: (realmId: RealmId) => void;
  onStartRealmChallenge: (realmId: RealmId) => void;
  onOpenHandbook: () => void;
  onOpenTeacherReport: () => void;
  onReturnHome: () => void;
  onToggleMute: () => void;
}

export function ExploreHUD({
  profile,
  nearRealmId,
  isMuted,
  virtualInputRef,
  onWarpToRealm,
  onStartRealmChallenge,
  onOpenHandbook,
  onOpenTeacherReport,
  onReturnHome,
  onToggleMute,
}: ExploreHUDProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(
    typeof window !== 'undefined' && window.innerWidth < 1024,
  );

  const nearRealm = nearRealmId ? REALM_MAP[nearRealmId] : null;
  const nearRealmUnlocked = nearRealmId ? profile.realmProgress[nearRealmId].unlocked : false;
  const authoritativeScore = computeAuthoritativeTotalScore(profile);

  const setMove = (x: number, z: number) => {
    virtualInputRef.current.moveX = x;
    virtualInputRef.current.moveZ = z;
  };
  const stopMove = () => {
    virtualInputRef.current.moveX = 0;
    virtualInputRef.current.moveZ = 0;
  };
  const triggerJump = () => {
    virtualInputRef.current.jumpPressed = true;
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar — Compact, High Contrast, No Backdrop Blur */}
      <header className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700/80 pointer-events-auto shadow-lg">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onReturnHome}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer shrink-0"
            title="กลับหน้าหลัก"
            aria-label="กลับหน้าหลัก"
          >
            <Home className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white truncate">
              {profile.character.name} · {profile.character.classroom}
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300 font-mono-num">
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                {authoritativeScore.toLocaleString()} คะแนน
              </span>
              <span className="inline-flex items-center gap-1 text-yellow-300">
                <Coins className="w-3.5 h-3.5" />
                {profile.totalCoins} เหรียญ
              </span>
              <span className="inline-flex items-center gap-1 text-purple-300">
                <Gem className="w-3.5 h-3.5" />
                {profile.gemsCollected.length}/4 อัญมณี
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowTouchPad((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              showTouchPad
                ? 'bg-sky-500 text-white'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            ปุ่มบังคับ
          </button>
          <button
            type="button"
            onClick={onOpenHandbook}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">คู่มือ ป.6</span>
          </button>
          <button
            type="button"
            onClick={onOpenTeacherReport}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">รายงานครู</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors cursor-pointer"
            aria-label={isMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Center Proximity Prompt + Optional Touch Controls */}
      <div className="relative flex-1 w-full max-w-6xl mx-auto">
        {nearRealm && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto">
            <div className="px-4 py-2.5 rounded-xl bg-slate-950/94 border border-amber-400/70 shadow-2xl flex items-center gap-3">
              <div>
                <div className="text-xs text-amber-300 font-medium">{nearRealm.npcName}</div>
                <div className="text-sm font-bold text-white whitespace-nowrap">
                  {nearRealm.title}
                </div>
              </div>
              {nearRealmUnlocked ? (
                <button
                  type="button"
                  onClick={() => onStartRealmChallenge(nearRealm.id)}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Swords className="w-4 h-4" />
                  เริ่มภารกิจ (E)
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-xs inline-flex items-center gap-1 whitespace-nowrap">
                  <Lock className="w-3.5 h-3.5" />
                  ต้องผ่านด่านก่อนหน้า
                </span>
              )}
            </div>
          </div>
        )}

        {/* Touch D-Pad & Jump for Tablet/Mobile */}
        {showTouchPad && (
          <>
            <div className="absolute bottom-3 left-1 pointer-events-auto grid grid-cols-3 gap-1 w-32 h-32">
              <div />
              <button
                type="button"
                onPointerDown={() => setMove(0, -1)}
                onPointerUp={stopMove}
                onPointerLeave={stopMove}
                onPointerCancel={stopMove}
                className="rounded-lg bg-slate-900/90 active:bg-amber-400 active:text-slate-950 border border-slate-700 text-white flex items-center justify-center"
                aria-label="เดินหน้า"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => setMove(-1, 0)}
                onPointerUp={stopMove}
                onPointerLeave={stopMove}
                onPointerCancel={stopMove}
                className="rounded-lg bg-slate-900/90 active:bg-amber-400 active:text-slate-950 border border-slate-700 text-white flex items-center justify-center"
                aria-label="ซ้าย"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="rounded-lg bg-slate-950/60 border border-slate-800" />
              <button
                type="button"
                onPointerDown={() => setMove(1, 0)}
                onPointerUp={stopMove}
                onPointerLeave={stopMove}
                onPointerCancel={stopMove}
                className="rounded-lg bg-slate-900/90 active:bg-amber-400 active:text-slate-950 border border-slate-700 text-white flex items-center justify-center"
                aria-label="ขวา"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => setMove(0, 1)}
                onPointerUp={stopMove}
                onPointerLeave={stopMove}
                onPointerCancel={stopMove}
                className="rounded-lg bg-slate-900/90 active:bg-amber-400 active:text-slate-950 border border-slate-700 text-white flex items-center justify-center"
                aria-label="ถอยหลัง"
              >
                <ArrowDown className="w-5 h-5" />
              </button>
              <div />
            </div>

            <button
              type="button"
              onPointerDown={triggerJump}
              className="absolute bottom-6 right-2 pointer-events-auto w-16 h-16 rounded-full bg-amber-400/95 active:bg-amber-300 text-slate-950 font-bold text-xs shadow-xl border-2 border-amber-200 flex items-center justify-center"
            >
              กระโดด
            </button>
          </>
        )}
      </div>

      {/* Collapsible Bottom Realm Dock */}
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center pointer-events-auto">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="px-3.5 py-1 rounded-t-lg bg-slate-950/92 border border-b-0 border-slate-700/80 text-xs text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              แสดงแผนที่ 4 ดินแดน
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              ซ่อนแถบดินแดน (เดิน: WASD · กระโดด: Space)
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full p-2.5 rounded-xl bg-slate-950/92 border border-slate-700/80 shadow-2xl grid grid-cols-2 md:grid-cols-4 gap-2">
            {REALMS.map((realm) => {
              const prog = profile.realmProgress[realm.id];
              const isUnlocked = prog.unlocked;
              return (
                <div
                  key={realm.id}
                  className={`p-2.5 rounded-lg border flex flex-col justify-between gap-2 transition-colors ${
                    isUnlocked
                      ? 'bg-slate-900/95 border-slate-700'
                      : 'bg-slate-950/80 border-slate-800/80 opacity-65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <div className={`text-[11px] font-medium ${realm.badgeColorClass} truncate`}>
                        ด่าน {realm.order} · {realm.npcName}
                      </div>
                      <div className="text-xs font-bold text-white truncate">{realm.title}</div>
                    </div>
                    {!isUnlocked ? (
                      <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    ) : (
                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= prog.stars
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onWarpToRealm(realm.id)}
                      className="flex-1 py-1.5 px-2 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="วาร์ปตัวละครไปยังดินแดนนี้"
                    >
                      <Navigation className="w-3 h-3" />
                      วาร์ป
                    </button>
                    <button
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => onStartRealmChallenge(realm.id)}
                      className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-bold inline-flex items-center justify-center gap-1 ${
                        isUnlocked
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Swords className="w-3 h-3" />
                      ท้าทาย
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
