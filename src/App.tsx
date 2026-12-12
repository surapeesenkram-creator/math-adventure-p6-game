import { useCallback, useMemo, useRef, useState } from 'react';
import { ChallengeModal } from './components/ChallengeModal';
import { ExploreHUD } from './components/ExploreHUD';
import { HomeScreen } from './components/HomeScreen';
import { MathHandbookModal } from './components/MathHandbookModal';
import { TeacherReportModal } from './components/TeacherReportModal';
import { TeamBattleScreen } from './components/TeamBattleScreen';
import { TeamVictoryScreen } from './components/TeamVictoryScreen';
import { FantasySceneCanvas, VirtualInputState } from './three/FantasySceneCanvas';
import {
  CharacterConfig,
  PlayerAnimState,
  QuestionAttempt,
  RealmId,
  StudentProfile,
  TeamBattleMatchSummary,
  TeamBattleSession,
} from './types/game';
import { soundEngine } from './utils/soundEngine';
import {
  clearAllProfiles,
  clearTeamBattleHistory,
  clearTeamBattleSession,
  createInitialRealmProgress,
  createOrSelectProfile,
  getActiveProfileId,
  loadAllProfiles,
  loadTeamBattleHistory,
  loadTeamBattleSession,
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

  const [screenMode, setScreenMode] = useState<
    'home' | 'explore' | 'team-battle' | 'team-victory'
  >('home');
  const [activeChallengeRealm, setActiveChallengeRealm] = useState<RealmId | null>(null);
  const [teamBattleRealm, setTeamBattleRealm] = useState<RealmId>('valley');
  const [teamSession, setTeamSession] = useState<TeamBattleSession>(() => loadTeamBattleSession());
  const [teamMatches, setTeamMatches] = useState<TeamBattleMatchSummary[]>(() =>
    loadTeamBattleHistory(),
  );
  const [lastFinishedMatch, setLastFinishedMatch] = useState<TeamBattleMatchSummary | null>(null);

  const [showHandbook, setShowHandbook] = useState(false);
  const [showTeacherReport, setShowTeacherReport] = useState(false);
  const [reportInitialTab, setReportInitialTab] = useState<'individual' | 'team'>('individual');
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
    if (screenMode === 'team-battle' || screenMode === 'team-victory') {
      return { valley: true, bridge: true, citadel: true };
    }
    const prog = activeProfile?.realmProgress ?? createInitialRealmProgress();
    return {
      valley: prog.valley.unlocked,
      bridge: prog.bridge.unlocked,
      citadel: prog.citadel.unlocked,
    };
  }, [activeProfile, screenMode]);

  const completedRealms = useMemo<Record<RealmId, boolean>>(() => {
    const prog = activeProfile?.realmProgress ?? createInitialRealmProgress();
    return {
      valley: prog.valley.completed,
      bridge: prog.bridge.completed,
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

  const handleStartTeamBattle = useCallback(() => {
    soundEngine.playStartGame();
    const latest = loadTeamBattleSession();
    setTeamSession(latest);
    setTeamBattleRealm(latest.currentRealmId);
    setHeroAnimOverride(null);
    setScreenMode('team-battle');
  }, []);

  const handleTeamBattleRealmChange = useCallback((realmId: RealmId) => {
    setTeamBattleRealm(realmId);
    setWarpTrigger((prev) => ({
      realmId,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleFinishTeamMatch = useCallback((summary: TeamBattleMatchSummary) => {
    setLastFinishedMatch(summary);
    setTeamMatches(loadTeamBattleHistory());
    setScreenMode('team-victory');
  }, []);

  const handlePlayTeamBattleAgain = useCallback(() => {
    soundEngine.playStartGame();
    const fresh = clearTeamBattleSession();
    setTeamSession(fresh);
    setTeamBattleRealm('valley');
    setLastFinishedMatch(null);
    setHeroAnimOverride(null);
    setScreenMode('team-battle');
  }, []);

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

  const handleClearTeamHistory = useCallback(() => {
    clearTeamBattleHistory();
    setTeamMatches([]);
  }, []);

  const sceneMode = activeChallengeRealm
    ? 'challenge'
    : showTeacherReport
      ? 'report'
      : screenMode;

  const displayCharacter =
    screenMode === 'home' ? characterDraft : activeProfile?.character ?? characterDraft;

  const sceneActiveRealmId =
    activeChallengeRealm ??
    (screenMode === 'team-battle' || screenMode === 'team-victory'
      ? teamBattleRealm
      : 'valley');

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 print:overflow-visible print:bg-white print:h-auto">
      <div className="w-full h-full print:hidden">
        {/* Persistent 3D Fantasy Canvas */}
        <FantasySceneCanvas
          mode={sceneMode}
          character={displayCharacter}
          activeRealmId={sceneActiveRealmId}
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
            onStartTeamBattle={handleStartTeamBattle}
            onOpenHandbook={() => {
              soundEngine.playClick();
              setShowHandbook(true);
            }}
            onOpenTeacherReport={() => {
              soundEngine.playClick();
              setSavedProfiles(loadAllProfiles());
              setTeamMatches(loadTeamBattleHistory());
              setReportInitialTab('individual');
              setShowTeacherReport(true);
            }}
            onToggleMute={handleToggleMute}
          />
        )}

        {/* 3D Exploration HUD (Individual Mode Preserved) */}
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
              setTeamMatches(loadTeamBattleHistory());
              setReportInitialTab('individual');
              setShowTeacherReport(true);
            }}
            onReturnHome={() => {
              soundEngine.playClick();
              setScreenMode('home');
            }}
            onToggleMute={handleToggleMute}
          />
        )}

        {/* Classroom Teacher-Controlled Team Battle Mode */}
        {screenMode === 'team-battle' && (
          <TeamBattleScreen
            initialSession={teamSession}
            isMuted={isMuted}
            onActiveRealmChange={handleTeamBattleRealmChange}
            onTriggerHeroAnim={setHeroAnimOverride}
            onFinishMatch={handleFinishTeamMatch}
            onOpenHandbook={() => {
              soundEngine.playClick();
              setShowHandbook(true);
            }}
            onOpenTeacherReport={() => {
              soundEngine.playClick();
              setSavedProfiles(loadAllProfiles());
              setTeamMatches(loadTeamBattleHistory());
              setReportInitialTab('team');
              setShowTeacherReport(true);
            }}
            onToggleMute={handleToggleMute}
            onReturnHome={() => {
              soundEngine.playClick();
              setHeroAnimOverride(null);
              setScreenMode('home');
            }}
          />
        )}

        {/* Team Battle Competition Summary & Victory Celebration */}
        {screenMode === 'team-victory' && lastFinishedMatch && (
          <TeamVictoryScreen
            match={lastFinishedMatch}
            onPlayAgain={handlePlayTeamBattleAgain}
            onOpenTeacherReport={() => {
              soundEngine.playClick();
              setSavedProfiles(loadAllProfiles());
              setTeamMatches(loadTeamBattleHistory());
              setReportInitialTab('team');
              setShowTeacherReport(true);
            }}
            onReturnHome={() => {
              soundEngine.playClick();
              setHeroAnimOverride(null);
              setScreenMode('home');
            }}
          />
        )}

        {/* Interactive Math Challenge & Boss Battle (Individual Mode) */}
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
          teamMatches={teamMatches}
          initialTab={reportInitialTab}
          onClearAllData={handleClearAllData}
          onClearTeamHistory={handleClearTeamHistory}
          onClose={() => setShowTeacherReport(false)}
        />
      )}
    </div>
  );
}
