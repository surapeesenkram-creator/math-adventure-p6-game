import { useCallback, useMemo, useRef, useState } from 'react';
import { ChallengeModal } from './components/ChallengeModal';
import { ExploreHUD } from './components/ExploreHUD';
import { HomeScreen } from './components/HomeScreen';
import { MathHandbookModal } from './components/MathHandbookModal';
import { TeacherReportModal } from './components/TeacherReportModal';
import { FantasySceneCanvas, VirtualInputState } from './three/FantasySceneCanvas';
import {
  CharacterConfig,
  PlayerAnimState,
  QuestionAttempt,
  RealmId,
  StudentProfile,
} from './types/game';
import { soundEngine } from './utils/soundEngine';
import {
  clearAllProfiles,
  createInitialRealmProgress,
  createOrSelectProfile,
  getActiveProfileId,
  loadAllProfiles,
  recordRealmResult,
  saveProfileUpdate,
  setActiveProfileId,
} from './utils/storage';

const DEFAULT_CHARACTER: CharacterConfig = {
  name: '',
  classroom: 'ป.6/1',
  gender: 'boy',
  outfit: 'adventurer',
};

export default function App() {
  const [savedProfiles, setSavedProfiles] = useState<StudentProfile[]>(() => loadAllProfiles());
  const [activeProfile, setActiveProfile] = useState<StudentProfile | null>(() => {
    const profiles = loadAllProfiles();
    const activeId = getActiveProfileId();
    return profiles.find((p) => p.id === activeId) ?? null;
  });

  const [characterDraft, setCharacterDraft] = useState<CharacterConfig>(() =>
    activeProfile ? activeProfile.character : DEFAULT_CHARACTER,
  );

  const [screenMode, setScreenMode] = useState<'home' | 'explore'>('home');
  const [activeChallengeRealm, setActiveChallengeRealm] = useState<RealmId | null>(null);
  const [showHandbook, setShowHandbook] = useState(false);
  const [showTeacherReport, setShowTeacherReport] = useState(false);
  const [isMuted, setIsMuted] = useState(() => soundEngine.isMuted());

  const [nearRealmId, setNearRealmId] = useState<RealmId | null>(null);
  const [heroAnimOverride, setHeroAnimOverride] = useState<PlayerAnimState | null>(null);
  const [warpTrigger, setWarpTrigger] = useState<{ realmId: RealmId; nonce: number } | null>(null);

  const virtualInputRef = useRef<VirtualInputState>({
    moveX: 0,
    moveZ: 0,
    jumpPressed: false,
  });

  const unlockedRealms = useMemo<Record<RealmId, boolean>>(() => {
    const prog = activeProfile?.realmProgress ?? createInitialRealmProgress();
    return {
      valley: prog.valley.unlocked,
      bridge: prog.bridge.unlocked,
      island: prog.island.unlocked,
      citadel: prog.citadel.unlocked,
    };
  }, [activeProfile]);

  const completedRealms = useMemo<Record<RealmId, boolean>>(() => {
    const prog = activeProfile?.realmProgress ?? createInitialRealmProgress();
    return {
      valley: prog.valley.completed,
      bridge: prog.bridge.completed,
      island: prog.island.completed,
      citadel: prog.citadel.completed,
    };
  }, [activeProfile]);

  const handleToggleMute = useCallback(() => {
    const muted = soundEngine.toggleMute();
    setIsMuted(muted);
  }, []);

  const handleSelectExistingProfile = useCallback((profile: StudentProfile) => {
    soundEngine.playClick();
    setCharacterDraft(profile.character);
    setActiveProfile(profile);
    setActiveProfileId(profile.id);
  }, []);

  const handleStartAdventure = useCallback(() => {
    const profile = createOrSelectProfile(characterDraft);
    setActiveProfile(profile);
    setSavedProfiles(loadAllProfiles());
    soundEngine.playStartGame();
    setScreenMode('explore');
    setWarpTrigger((prev) => ({
      realmId: 'valley',
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, [characterDraft]);

  const handleCoinCollected = useCallback((deltaCoins: number) => {
    setActiveProfile((prev) => {
      if (!prev) return prev;
      const updated: StudentProfile = {
        ...prev,
        totalCoins: prev.totalCoins + deltaCoins,
      };
      const nextList = saveProfileUpdate(updated);
      setSavedProfiles(nextList);
      return updated;
    });
  }, []);

  const handleWarpToRealm = useCallback((realmId: RealmId) => {
    soundEngine.playClick();
    setWarpTrigger((prev) => ({
      realmId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleStartRealmChallenge = useCallback(
    (realmId: RealmId) => {
      if (!unlockedRealms[realmId]) return;
      soundEngine.playClick();
      setWarpTrigger((prev) => ({
        realmId,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      setActiveChallengeRealm(realmId);
    },
    [unlockedRealms],
  );

  const handleCompleteRealm = useCallback(
    (
      realmId: RealmId,
      sessionScore: number,
      attempts: QuestionAttempt[],
      passed: boolean,
    ) => {
      if (!activeProfile) return { newlyUnlockedRealm: null };
      const res = recordRealmResult(activeProfile, realmId, sessionScore, attempts, passed);
      setActiveProfile(res.updatedProfile);
      setSavedProfiles(loadAllProfiles());
      return { newlyUnlockedRealm: res.newlyUnlockedRealm };
    },
    [activeProfile],
  );

  const handleClearAllData = useCallback(() => {
    clearAllProfiles();
    setSavedProfiles([]);
    setActiveProfile(null);
    setCharacterDraft(DEFAULT_CHARACTER);
    setScreenMode('home');
    setActiveChallengeRealm(null);
  }, []);

  const sceneMode = activeChallengeRealm
    ? 'challenge'
    : showTeacherReport
      ? 'report'
      : screenMode;

  const displayCharacter =
    screenMode === 'home' ? characterDraft : activeProfile?.character ?? characterDraft;

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 print:overflow-visible print:bg-white print:h-auto">
      <div className="w-full h-full print:hidden">
        {/* Persistent 3D Fantasy Canvas */}
        <FantasySceneCanvas
          mode={sceneMode}
          character={displayCharacter}
          activeRealmId={activeChallengeRealm ?? 'valley'}
          unlockedRealms={unlockedRealms}
          completedRealms={completedRealms}
          playerAnimOverride={heroAnimOverride}
          warpTrigger={warpTrigger}
          virtualInputRef={virtualInputRef}
          onCoinCollected={handleCoinCollected}
          onNearRealmChange={setNearRealmId}
          onSelectRealmPortal={handleStartRealmChallenge}
        />

        {/* Home Screen */}
        {screenMode === 'home' && (
          <HomeScreen
            character={characterDraft}
            savedProfiles={savedProfiles}
            isMuted={isMuted}
            onChangeCharacter={setCharacterDraft}
            onSelectExistingProfile={handleSelectExistingProfile}
            onStartAdventure={handleStartAdventure}
            onOpenHandbook={() => {
              soundEngine.playClick();
              setShowHandbook(true);
            }}
            onOpenTeacherReport={() => {
              soundEngine.playClick();
              setSavedProfiles(loadAllProfiles());
              setShowTeacherReport(true);
            }}
            onToggleMute={handleToggleMute}
          />
        )}

        {/* 3D Exploration HUD */}
        {screenMode === 'explore' && activeProfile && !activeChallengeRealm && (
          <ExploreHUD
            profile={activeProfile}
            nearRealmId={nearRealmId}
            isMuted={isMuted}
            virtualInputRef={virtualInputRef}
            onWarpToRealm={handleWarpToRealm}
            onStartRealmChallenge={handleStartRealmChallenge}
            onOpenHandbook={() => {
              soundEngine.playClick();
              setShowHandbook(true);
            }}
            onOpenTeacherReport={() => {
              soundEngine.playClick();
              setSavedProfiles(loadAllProfiles());
              setShowTeacherReport(true);
            }}
            onReturnHome={() => {
              soundEngine.playClick();
              setScreenMode('home');
            }}
            onToggleMute={handleToggleMute}
          />
        )}

        {/* Interactive Math Challenge & Boss Battle */}
        {activeChallengeRealm && (
          <ChallengeModal
            realmId={activeChallengeRealm}
            onTriggerHeroAnim={setHeroAnimOverride}
            onCompleteRealm={handleCompleteRealm}
            onClose={() => {
              setHeroAnimOverride(null);
              setActiveChallengeRealm(null);
            }}
          />
        )}

        {/* Grade 6 Math Handbook Modal */}
        {showHandbook && <MathHandbookModal onClose={() => setShowHandbook(false)} />}
      </div>

      {/* Teacher Report Modal */}
      {showTeacherReport && (
        <TeacherReportModal
          profiles={savedProfiles}
          onClearAllData={handleClearAllData}
          onClose={() => setShowTeacherReport(false)}
        />
      )}
    </div>
  );
}
