import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CLUBS,
  COMPETITIONS,
  INITIAL_ACTIVITY,
  INITIAL_COMMENTS,
  MATCHES,
  PLAYERS,
} from './data/prsData';
import {
  ActivityItem,
  AdminClubOverride,
  AdminMatchOverride,
  AdminPlayerOverride,
  AdminSiteSettings,
  Club,
  CupBracketsMap,
  Match,
  Player,
  ProfileComment,
} from './types/prs';
import { applyClubOverrides, reconcileMatchesAndPlayers } from './utils/prsLogic';
import { Navbar } from './components/Navbar';
import { MatchTicker } from './components/MatchTicker';
import { HomeView } from './components/HomeView';
import {
  CompetitionsView,
  KnockoutsView,
  LeagueTablesView,
  MatchCentreView,
  MatchDetailView,
  VodsView,
} from './components/MatchesAndCompetitions';
import {
  ClubH2HView,
  ClubProfileView,
  PlayerCompareView,
  PlayerProfileView,
  PlayersView,
  SquadBuilderView,
  TeamsView,
} from './components/PlayersAndTeams';
import {
  AdminAccessModal,
  InfoPageView,
  SuggestFixModal,
} from './components/CareerAndModals';
import { AdminStudioModal, AdminStudioTab } from './components/AdminStudioModal';
import { Footer } from './components/Footer';
import { LoadingScreen } from './components/LoadingScreen';
import {
  registerCompetitionLogoOverrides,
  registerLiveAvatars,
} from './components/VisualBadges';

function parseHashRoute(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw.startsWith('/') ? raw : '/';
}

interface SyncApiPayload {
  clubs?: Club[];
  players?: Player[];
  matches?: Match[];
  activity?: ActivityItem[];
  brackets?: CupBracketsMap;
  extraAvatars?: Record<string, string>;
  sheetLastUpdate?: string;
}

export default function App() {
  const [route, setRoute] = useState<string>(() => parseHashRoute());
  const [clubs, setClubs] = useState<Club[]>(CLUBS);
  const [players, setPlayers] = useState<Player[]>(PLAYERS);
  const [matches, setMatches] = useState<Match[]>(MATCHES);
  const [liveBrackets, setLiveBrackets] = useState<CupBracketsMap | undefined>(undefined);
  const [sheetLastUpdate, setSheetLastUpdate] = useState<string>('13/12/2026');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [sheetDone, setSheetDone] = useState<boolean>(false);
  const [adminDone, setAdminDone] = useState<boolean>(false);
  const [showLoader, setShowLoader] = useState<boolean>(true);

  const [followedIds, setFollowedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('prs_followed');
      return saved ? JSON.parse(saved) : ['alcachofox', 'jessnaldo', 'hermanitosandox777'];
    } catch {
      return ['alcachofox', 'jessnaldo', 'hermanitosandox777'];
    }
  });
  const [comments, setComments] = useState<ProfileComment[]>(() => {
    try {
      const saved = localStorage.getItem('prs_comments');
      return saved ? JSON.parse(saved) : INITIAL_COMMENTS;
    } catch {
      return INITIAL_COMMENTS;
    }
  });
  const [userActivity, setUserActivity] = useState<ActivityItem[]>(() => {
    try {
      const saved = localStorage.getItem('prs_user_activity');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [sheetActivity, setSheetActivity] = useState<ActivityItem[]>(INITIAL_ACTIVITY);

  const [fixOpen, setFixOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<AdminStudioTab>('site');
  const [studioClubId, setStudioClubId] = useState<string | undefined>(undefined);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState<boolean>(false);
  const [playerOverrides, setPlayerOverrides] = useState<Record<string, AdminPlayerOverride>>({});
  const [matchOverrides, setMatchOverrides] = useState<Record<string, AdminMatchOverride>>({});
  const [clubOverrides, setClubOverrides] = useState<Record<string, AdminClubOverride>>({});
  const [siteSettings, setSiteSettings] = useState<AdminSiteSettings>({});

  const mergedClubs = useMemo(
    () => applyClubOverrides(clubs, clubOverrides),
    [clubs, clubOverrides]
  );

  useEffect(() => {
    registerCompetitionLogoOverrides(siteSettings.competitionLogos);
  }, [siteSettings.competitionLogos]);

  const { matches: mergedMatches, players: mergedPlayers } = useMemo(
    () =>
      reconcileMatchesAndPlayers(
        players,
        mergedClubs,
        matches,
        matchOverrides,
        playerOverrides
      ),
    [players, mergedClubs, matches, matchOverrides, playerOverrides]
  );

  const openAdminStudio = useCallback((tab: AdminStudioTab = 'site', clubId?: string) => {
    setStudioTab(tab);
    setStudioClubId(clubId);
    setStudioOpen(true);
  }, []);

  const loadAdminBootstrap = useCallback(async () => {
    try {
      const [statusRes, dataRes] = await Promise.all([
        fetch('/api/rofi/admin/status'),
        fetch('/api/rofi/admin-data'),
      ]);
      if (statusRes.ok) {
        const st = (await statusRes.json()) as { configured?: boolean };
        setAdminConfigured(Boolean(st.configured));
      }
      if (dataRes.ok) {
        const dt = (await dataRes.json()) as {
          playerOverrides?: Record<string, AdminPlayerOverride>;
          matchOverrides?: Record<string, AdminMatchOverride>;
          clubOverrides?: Record<string, AdminClubOverride>;
          siteSettings?: AdminSiteSettings;
        };
        if (dt.playerOverrides && typeof dt.playerOverrides === 'object') {
          setPlayerOverrides(dt.playerOverrides);
        }
        if (dt.matchOverrides && typeof dt.matchOverrides === 'object') {
          setMatchOverrides(dt.matchOverrides);
        }
        if (dt.clubOverrides && typeof dt.clubOverrides === 'object') {
          setClubOverrides(dt.clubOverrides);
        }
        if (dt.siteSettings && typeof dt.siteSettings === 'object') {
          registerCompetitionLogoOverrides(dt.siteSettings.competitionLogos);
          setSiteSettings(dt.siteSettings);
        }
      }
    } catch {
      // ignore transient startup network error
    } finally {
      setAdminDone(true);
    }
  }, []);

  const syncSheetState = useCallback(async (force = false) => {
    setIsSyncing(true);
    try {
      const url = force ? '/api/rofi/state?refresh=1' : '/api/rofi/state';
      const res = await fetch(url);
      if (!res.ok) return;
      const data = (await res.json()) as SyncApiPayload;
      if (data.extraAvatars) {
        registerLiveAvatars(data.extraAvatars);
      }
      if (Array.isArray(data.clubs) && data.clubs.length > 0) setClubs(data.clubs);
      if (Array.isArray(data.players) && data.players.length > 0) setPlayers(data.players);
      if (Array.isArray(data.matches) && data.matches.length > 0) setMatches(data.matches);
      if (data.brackets) setLiveBrackets(data.brackets);
      if (Array.isArray(data.activity) && data.activity.length > 0) {
        setSheetActivity(data.activity);
      }
      if (data.sheetLastUpdate) setSheetLastUpdate(data.sheetLastUpdate);
    } catch {
      // keep existing state when offline or transient network error
    } finally {
      setIsSyncing(false);
      setSheetDone(true);
    }
  }, []);

  useEffect(() => {
    syncSheetState(false);
    loadAdminBootstrap();
    const syncIfVisible = () => {
      if (document.visibilityState === 'visible') {
        syncSheetState(false);
      }
    };
    const interval = window.setInterval(syncIfVisible, 30_000);
    document.addEventListener('visibilitychange', syncIfVisible);
    window.addEventListener('focus', syncIfVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', syncIfVisible);
      window.removeEventListener('focus', syncIfVisible);
    };
  }, [syncSheetState, loadAdminBootstrap]);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const handleAdminClaim = async (password: string) => {
    const res = await fetch('/api/rofi/admin/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const body = (await res.json()) as { token?: string; error?: string };
    if (!res.ok || !body.token) {
      throw new Error(body.error || 'Unable to claim admin password.');
    }
    setAdminConfigured(true);
    setAdminToken(body.token);
  };

  const handleAdminLogin = async (password: string) => {
    const res = await fetch('/api/rofi/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const body = (await res.json()) as { token?: string; error?: string };
    if (!res.ok || !body.token) {
      throw new Error(body.error || 'Invalid admin password.');
    }
    setAdminConfigured(true);
    setAdminToken(body.token);
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
  };

  const handleSavePlayerOverride = async (playerId: string, override: AdminPlayerOverride) => {
    if (!adminToken) {
      setAdminOpen(true);
      throw new Error('Admin session expired. Please unlock again.');
    }
    const res = await fetch(`/api/rofi/admin/player/${encodeURIComponent(playerId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(override),
    });
    const body = (await res.json()) as { override?: AdminPlayerOverride; error?: string };
    if (res.status === 401) {
      setAdminToken(null);
      setAdminOpen(true);
      throw new Error(body.error || 'Admin session expired. Please unlock again.');
    }
    if (!res.ok || !body.override) {
      throw new Error(body.error || 'Failed to save player edits.');
    }
    setPlayerOverrides((prev) => ({
      ...prev,
      [playerId]: body.override!,
    }));
  };

  const handleSaveMatchOverride = async (matchId: string, override: AdminMatchOverride) => {
    if (!adminToken) {
      setAdminOpen(true);
      throw new Error('Admin session expired. Please unlock again.');
    }
    const res = await fetch(`/api/rofi/admin/match/${encodeURIComponent(matchId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(override),
    });
    const body = (await res.json()) as { override?: AdminMatchOverride; error?: string };
    if (res.status === 401) {
      setAdminToken(null);
      setAdminOpen(true);
      throw new Error(body.error || 'Admin session expired. Please unlock again.');
    }
    if (!res.ok || !body.override) {
      throw new Error(body.error || 'Failed to save match edits.');
    }
    setMatchOverrides((prev) => ({
      ...prev,
      [matchId]: body.override!,
    }));
  };

  const handleUploadImage = async (dataUrl: string): Promise<string> => {
    if (!adminToken) {
      setAdminOpen(true);
      throw new Error('Admin session expired. Please unlock again.');
    }
    const res = await fetch('/api/rofi/admin/upload-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ dataUrl }),
    });
    const body = (await res.json()) as { url?: string; error?: string };
    if (res.status === 401) {
      setAdminToken(null);
      setAdminOpen(true);
      throw new Error(body.error || 'Admin session expired. Please unlock again.');
    }
    if (!res.ok || !body.url) {
      throw new Error(body.error || 'Image upload failed.');
    }
    return body.url;
  };

  const handleSaveClubOverride = async (clubId: string, override: AdminClubOverride) => {
    if (!adminToken) {
      setAdminOpen(true);
      throw new Error('Admin session expired. Please unlock again.');
    }
    const res = await fetch(`/api/rofi/admin/club/${encodeURIComponent(clubId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(override),
    });
    const body = (await res.json()) as { override?: AdminClubOverride; error?: string };
    if (res.status === 401) {
      setAdminToken(null);
      setAdminOpen(true);
      throw new Error(body.error || 'Admin session expired. Please unlock again.');
    }
    if (!res.ok || !body.override) {
      throw new Error(body.error || 'Failed to save club edits.');
    }
    setClubOverrides((prev) => ({
      ...prev,
      [clubId]: body.override!,
    }));
  };

  const handleSaveSiteSettings = async (patch: AdminSiteSettings) => {
    if (!adminToken) {
      setAdminOpen(true);
      throw new Error('Admin session expired. Please unlock again.');
    }
    const res = await fetch('/api/rofi/admin/site', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    });
    const body = (await res.json()) as { siteSettings?: AdminSiteSettings; error?: string };
    if (res.status === 401) {
      setAdminToken(null);
      setAdminOpen(true);
      throw new Error(body.error || 'Admin session expired. Please unlock again.');
    }
    if (!res.ok || !body.siteSettings) {
      throw new Error(body.error || 'Failed to save site settings.');
    }
    registerCompetitionLogoOverrides(body.siteSettings.competitionLogos);
    setSiteSettings(body.siteSettings);
  };

  const activity = [...userActivity, ...sheetActivity];

  const navigate = (nextRoute: string) => {
    const normalized = nextRoute.startsWith('/') ? nextRoute : `/${nextRoute}`;
    window.location.hash = `#${normalized}`;
    setRoute(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFollow = (id: string) => {
    setFollowedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('prs_followed', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleAddComment = (playerId: string, text: string) => {
    const actor = adminToken ? 'Admin_ROFI' : 'Guest_ROFI';
    const targetPlayer = mergedPlayers.find((p) => p.id === playerId);
    const newComment: ProfileComment = {
      id: `c-${Date.now()}`,
      playerId,
      authorName: actor,
      authorId: actor,
      text,
      timeAgo: 'Just now',
    };
    setComments((prev) => {
      const next = [newComment, ...prev];
      try {
        localStorage.setItem('prs_comments', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    const newAct: ActivityItem = {
      id: `act-${Date.now()}`,
      type: 'comment',
      actorId: actor,
      actorName: actor,
      targetId: playerId,
      targetName: targetPlayer?.username ?? playerId,
      body: text,
      timeAgo: 'Just now',
    };
    setUserActivity((prev) => {
      const next = [newAct, ...prev];
      try {
        localStorage.setItem('prs_user_activity', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const renderMain = () => {
    if (route === '/' || route === '' || route.startsWith('/prs-hub')) {
      return (
        <HomeView
          players={mergedPlayers}
          clubs={mergedClubs}
          activity={activity}
          followedIds={followedIds}
          siteSettings={siteSettings}
          navigate={navigate}
        />
      );
    }
    if (route === '/matches') {
      return (
        <MatchCentreView
          clubs={mergedClubs}
          players={mergedPlayers}
          matches={mergedMatches}
          competitions={COMPETITIONS}
          navigate={navigate}
        />
      );
    }
    if (route.startsWith('/match/')) {
      const matchId = route.replace('/match/', '').split('?')[0];
      return (
        <MatchDetailView
          matchId={matchId}
          clubs={mergedClubs}
          players={mergedPlayers}
          matches={mergedMatches}
          competitions={COMPETITIONS}
          navigate={navigate}
          isAdmin={Boolean(adminToken)}
          onOpenAdmin={() => setAdminOpen(true)}
          onSaveMatchOverride={handleSaveMatchOverride}
          matchSyncEnabled={matchOverrides[matchId]?.syncPlayerStats ?? true}
        />
      );
    }
    if (route === '/players') {
      return (
        <PlayersView
          mode="all"
          players={mergedPlayers}
          clubs={mergedClubs}
          navigate={navigate}
          onSyncSheet={() => syncSheetState(true)}
          isSyncing={isSyncing}
          sheetLastUpdate={sheetLastUpdate}
        />
      );
    }
    if (route.startsWith('/live') && !route.startsWith('/liveteams')) {
      return (
        <PlayersView
          mode="live"
          players={mergedPlayers}
          clubs={mergedClubs}
          navigate={navigate}
          onSyncSheet={() => syncSheetState(true)}
          isSyncing={isSyncing}
          sheetLastUpdate={sheetLastUpdate}
        />
      );
    }
    if (route === '/top50') {
      return (
        <PlayersView
          mode="top50"
          players={mergedPlayers}
          clubs={mergedClubs}
          navigate={navigate}
          onSyncSheet={() => syncSheetState(true)}
          isSyncing={isSyncing}
          sheetLastUpdate={sheetLastUpdate}
        />
      );
    }
    if (route === '/stats') {
      return (
        <PlayersView
          mode="stats"
          players={mergedPlayers}
          clubs={mergedClubs}
          navigate={navigate}
          onSyncSheet={() => syncSheetState(true)}
          isSyncing={isSyncing}
          sheetLastUpdate={sheetLastUpdate}
        />
      );
    }
    if (route === '/records') {
      return (
        <PlayersView
          mode="records"
          players={mergedPlayers}
          clubs={mergedClubs}
          navigate={navigate}
          onSyncSheet={() => syncSheetState(true)}
          isSyncing={isSyncing}
          sheetLastUpdate={sheetLastUpdate}
        />
      );
    }
    if (route === '/compare') {
      return <PlayerCompareView players={mergedPlayers} />;
    }
    if (route.startsWith('/player/')) {
      const playerId = route.replace('/player/', '').split('?')[0];
      return (
        <PlayerProfileView
          playerId={playerId}
          players={mergedPlayers}
          clubs={mergedClubs}
          matches={mergedMatches}
          comments={comments}
          followedIds={followedIds}
          onToggleFollow={handleToggleFollow}
          onAddComment={handleAddComment}
          navigate={navigate}
          isAdmin={Boolean(adminToken)}
          onSaveOverride={handleSavePlayerOverride}
          onUploadImage={handleUploadImage}
        />
      );
    }
    if (route === '/teams') {
      return <TeamsView mode="all" clubs={mergedClubs} navigate={navigate} />;
    }
    if (route === '/top25') {
      return <TeamsView mode="top25" clubs={mergedClubs} navigate={navigate} />;
    }
    if (route === '/liveteams') {
      return <TeamsView mode="liveteams" clubs={mergedClubs} navigate={navigate} />;
    }
    if (route === '/teamsof') {
      return <TeamsView mode="all" clubs={mergedClubs} navigate={navigate} />;
    }
    if (route === '/builder') {
      return <SquadBuilderView players={mergedPlayers} clubs={mergedClubs} />;
    }
    if (route === '/h2h') {
      return <ClubH2HView clubs={mergedClubs} matches={mergedMatches} navigate={navigate} />;
    }
    if (route.startsWith('/club/')) {
      const clubId = route.replace('/club/', '').split('?')[0];
      return (
        <ClubProfileView
          clubId={clubId}
          clubs={mergedClubs}
          players={mergedPlayers}
          matches={mergedMatches}
          navigate={navigate}
          isAdmin={Boolean(adminToken)}
          onEditClub={(id) => openAdminStudio('clubs', id)}
        />
      );
    }
    if (route === '/uefa' || route === '/brackets') {
      return (
        <KnockoutsView
          clubs={mergedClubs}
          players={mergedPlayers}
          matches={mergedMatches}
          competitions={COMPETITIONS}
          navigate={navigate}
          liveBrackets={liveBrackets}
        />
      );
    }
    if (route === '/tables') {
      return (
        <LeagueTablesView
          clubs={mergedClubs}
          players={mergedPlayers}
          matches={mergedMatches}
          competitions={COMPETITIONS}
          navigate={navigate}
        />
      );
    }
    if (route === '/competitions') {
      return (
        <CompetitionsView
          clubs={mergedClubs}
          players={mergedPlayers}
          matches={mergedMatches}
          competitions={COMPETITIONS}
          navigate={navigate}
          isAdmin={Boolean(adminToken)}
          liveBrackets={liveBrackets}
          onOpenAdminStudio={(t) => openAdminStudio(t)}
        />
      );
    }
    if (route.startsWith('/competition/')) {
      const slug = route.replace('/competition/', '').split('/')[0];
      return (
        <CompetitionsView
          slug={slug}
          clubs={mergedClubs}
          players={mergedPlayers}
          matches={mergedMatches}
          competitions={COMPETITIONS}
          navigate={navigate}
          isAdmin={Boolean(adminToken)}
          liveBrackets={liveBrackets}
          onOpenAdminStudio={(t) => openAdminStudio(t)}
        />
      );
    }
    if (route === '/vods') {
      return (
        <VodsView
          clubs={mergedClubs}
          players={mergedPlayers}
          matches={mergedMatches}
          competitions={COMPETITIONS}
          navigate={navigate}
        />
      );
    }
    if (
      route === '/support' ||
      route === '/about' ||
      route === '/privacy' ||
      route === '/terms' ||
      route === '/contact' ||
      route === '/faq'
    ) {
      const key = route.slice(1) as 'support' | 'about' | 'privacy' | 'terms' | 'contact' | 'faq';
      return <InfoPageView page={key} navigate={navigate} />;
    }

    return (
      <HomeView
        players={mergedPlayers}
        clubs={mergedClubs}
        activity={activity}
        followedIds={followedIds}
        siteSettings={siteSettings}
        navigate={navigate}
      />
    );
  };

  const handleLoaderFinish = useCallback(() => {
    setShowLoader(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-[#FAFAFA]">
      {showLoader && (
        <LoadingScreen
          clubs={mergedClubs}
          siteName={siteSettings.siteName}
          sheetDone={sheetDone}
          adminDone={adminDone}
          onFinish={handleLoaderFinish}
        />
      )}
      <Navbar
        currentRoute={route}
        navigate={navigate}
        players={mergedPlayers}
        clubs={mergedClubs}
        competitions={COMPETITIONS}
        siteName={siteSettings.siteName}
        isAdmin={Boolean(adminToken)}
        onOpenAdminStudio={() => openAdminStudio('site')}
      />
      <MatchTicker
        matches={mergedMatches}
        clubs={mergedClubs}
        onSelectMatch={(matchId) => navigate(`/match/${matchId}`)}
      />
      <main className="flex-1">{renderMain()}</main>
      <Footer
        navigate={navigate}
        onOpenFixModal={() => setFixOpen(true)}
        onOpenAdminModal={() => setAdminOpen(true)}
        onOpenAdminStudio={() => openAdminStudio('site')}
        siteName={siteSettings.siteName}
        isAdmin={Boolean(adminToken)}
      />
      <SuggestFixModal open={fixOpen} onClose={() => setFixOpen(false)} />
      <AdminAccessModal
        open={adminOpen}
        configured={adminConfigured}
        authenticated={Boolean(adminToken)}
        onClose={() => setAdminOpen(false)}
        onClaim={handleAdminClaim}
        onLogin={handleAdminLogin}
        onLogout={handleAdminLogout}
      />
      <AdminStudioModal
        open={studioOpen && Boolean(adminToken)}
        initialTab={studioTab}
        initialClubId={studioClubId}
        clubs={mergedClubs}
        siteSettings={siteSettings}
        onClose={() => setStudioOpen(false)}
        onUploadImage={handleUploadImage}
        onSaveSiteSettings={handleSaveSiteSettings}
        onSaveClubOverride={handleSaveClubOverride}
      />
    </div>
  );
}
