import React, { useMemo, useState } from 'react';
import { BarChart3, Plus, Search, Shield, Trash2, Users, X } from 'lucide-react';
import {
  AdminMatchOverride,
  Club,
  Match,
  MatchDetailedStats,
  MatchLineupPlayer,
  Player,
  Position,
} from '../types/prs';
import { getMatchLineups } from '../utils/prsLogic';
import { ClubCrest, CompetitionLogo, PlayerAvatar } from './VisualBadges';

const ALL_POSITIONS: Position[] = ['GK', 'LB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];

export type MatchEditorTab = 'info' | 'home' | 'away' | 'stats';

interface MatchAdminEditorProps {
  open: boolean;
  initialTab?: MatchEditorTab;
  match: Match;
  clubs: Club[];
  players: Player[];
  initialSyncStats?: boolean;
  onClose: () => void;
  onSave: (matchId: string, override: AdminMatchOverride) => Promise<void>;
}

export const MatchAdminEditor: React.FC<MatchAdminEditorProps> = ({
  open,
  initialTab = 'home',
  match,
  clubs,
  players,
  initialSyncStats = true,
  onClose,
  onSave,
}) => {
  const initialLineups = useMemo(() => getMatchLineups(match), [match]);

  const [tab, setTab] = useState<MatchEditorTab>(initialTab);
  const [status, setStatus] = useState<'FT' | 'LIVE' | 'UPCOMING'>(match.status);
  const [homeScore, setHomeScore] = useState<number>(match.homeScore);
  const [awayScore, setAwayScore] = useState<number>(match.awayScore);
  const [dateLabel, setDateLabel] = useState<string>(match.dateLabel);
  const [note, setNote] = useState<string>(match.note ?? '');
  const [vodUrl, setVodUrl] = useState<string>(match.vodUrl ?? '');
  const [vodDuration, setVodDuration] = useState<string>(match.vodDuration ?? '');

  const [homeLineup, setHomeLineup] = useState<MatchLineupPlayer[]>(initialLineups.home);
  const [awayLineup, setAwayLineup] = useState<MatchLineupPlayer[]>(initialLineups.away);

  const [detailedStats, setDetailedStats] = useState<MatchDetailedStats>(
    match.detailedStats ?? {}
  );
  const [syncPlayerStats, setSyncPlayerStats] = useState<boolean>(initialSyncStats);
  const [playerSearch, setPlayerSearch] = useState('');
  const [pickerScope, setPickerScope] = useState<'roster' | 'all'>('roster');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const homeClub = clubs.find((c) => c.id === match.homeClubId);
  const awayClub = clubs.find((c) => c.id === match.awayClubId);

  const activeSide: 'home' | 'away' = tab === 'away' ? 'away' : 'home';
  const activeClubId = activeSide === 'home' ? match.homeClubId : match.awayClubId;
  const activeClubName = activeSide === 'home' ? match.homeClubName : match.awayClubName;
  const activeLineup = activeSide === 'home' ? homeLineup : awayLineup;
  const setActiveLineup = activeSide === 'home' ? setHomeLineup : setAwayLineup;

  const activeIds = new Set(activeLineup.map((p) => p.playerId));
  const clubRoster = players.filter(
    (p) => p.clubId === activeClubId && !activeIds.has(p.id)
  );
  const allOtherPlayers = useMemo(
    () =>
      players
        .filter((p) => !activeIds.has(p.id))
        .slice()
        .sort((a, b) => {
          const aSame = a.clubId === activeClubId ? 0 : 1;
          const bSame = b.clubId === activeClubId ? 0 : 1;
          if (aSame !== bSame) return aSame - bSame;
          return b.ovr - a.ovr;
        }),
    [players, activeIds, activeClubId]
  );

  const searchPool = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    if (!q) {
      return pickerScope === 'all' ? allOtherPlayers.slice(0, 40) : [];
    }
    return players
      .filter(
        (p) =>
          !activeIds.has(p.id) &&
          (p.username.toLowerCase().includes(q) ||
            p.clubName.toLowerCase().includes(q) ||
            p.position.toLowerCase() === q)
      )
      .slice(0, 24);
  }, [playerSearch, pickerScope, players, activeIds, allOtherPlayers]);

  const addPlayerToSide = (p: Player) => {
    if (activeIds.has(p.id)) return;
    const entry: MatchLineupPlayer = {
      playerId: p.id,
      username: p.username,
      clubId: activeClubId,
      position: p.position || '',
      rating: null,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      isMotm: false,
      mention: false,
      yellowCards: 0,
      redCards: 0,
    };
    setActiveLineup((prev) => [...prev, entry]);
  };

  const addCustomUsername = () => {
    const raw = playerSearch.trim();
    if (!raw) return;
    const slug =
      raw
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || `player-${Date.now()}`;
    if (activeIds.has(slug)) return;
    const entry: MatchLineupPlayer = {
      playerId: slug,
      username: raw.slice(0, 32),
      clubId: activeClubId,
      position: '',
      rating: null,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      isMotm: false,
      mention: false,
      yellowCards: 0,
      redCards: 0,
    };
    setActiveLineup((prev) => [...prev, entry]);
    setPlayerSearch('');
  };

  const updateLineupEntry = (
    playerId: string,
    patch: Partial<MatchLineupPlayer>
  ) => {
    setActiveLineup((prev) =>
      prev.map((item) => (item.playerId === playerId ? { ...item, ...patch } : item))
    );
  };

  const removeLineupEntry = (playerId: string) => {
    setActiveLineup((prev) => prev.filter((item) => item.playerId !== playerId));
  };

  const updateStatField = (key: keyof MatchDetailedStats, rawVal: string) => {
    setDetailedStats((prev) => {
      if (rawVal.trim() === '') {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      const num = Number(rawVal);
      if (!Number.isFinite(num)) return prev;
      return { ...prev, [key]: Math.max(0, Math.round(num)) };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      if (vodUrl.trim()) {
        try {
          const u = new URL(vodUrl.trim());
          if (u.protocol !== 'https:' && u.protocol !== 'http:') {
            setErrorMsg('VOD URL must start with https:// or http://');
            setSaving(false);
            return;
          }
        } catch {
          setErrorMsg('Please enter a valid VOD URL or leave it blank.');
          setSaving(false);
          return;
        }
      }

      const payload: AdminMatchOverride = {
        status,
        homeScore: Math.max(0, Math.round(homeScore)),
        awayScore: Math.max(0, Math.round(awayScore)),
        dateLabel: dateLabel.trim() || match.dateLabel,
        note: note.trim(),
        vodUrl: vodUrl.trim(),
        vodDuration: vodDuration.trim(),
        homeLineup,
        awayLineup,
        detailedStats,
        syncPlayerStats,
      };
      await onSave(match.id, payload);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save match edits.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-admin-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#131316] border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0D0D0F] border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <ClubCrest club={homeClub} clubName={match.homeClubName} size="sm" />
              <span className="text-[10px] font-bold text-zinc-500">vs</span>
              <ClubCrest club={awayClub} clubName={match.awayClubName} size="sm" />
            </div>
            <div className="min-w-0">
              <h2 id="match-admin-title" className="text-sm sm:text-base font-extrabold text-white truncate">
                Edit Match · {match.homeClubName} vs {match.awayClubName}
              </h2>
              <p className="text-[11px] text-zinc-400 truncate inline-flex items-center gap-1.5">
                <CompetitionLogo competition={match.competition} size="xs" />
                <span>{match.competition} · {match.stage} · {match.season}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close match editor"
            className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 bg-[#0D0D0F]/80 border-b border-white/[0.08] flex items-center gap-2 overflow-x-auto text-xs font-semibold">
          {(
            [
              { id: 'home', label: `${homeClub?.shortName ?? 'Home'} Lineup (${homeLineup.length})`, icon: Users, club: homeClub, name: match.homeClubName },
              { id: 'away', label: `${awayClub?.shortName ?? 'Away'} Lineup (${awayLineup.length})`, icon: Users, club: awayClub, name: match.awayClubName },
              { id: 'info', label: 'Score & Info', icon: Shield, club: undefined, name: '' },
              { id: 'stats', label: 'Match Stats', icon: BarChart3, club: undefined, name: '' },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'text-white border-white'
                    : 'text-zinc-400 border-transparent hover:text-white'
                }`}
              >
                {item.name ? (
                  <ClubCrest club={item.club} clubName={item.name} size="xs" />
                ) : (
                  <Icon className="w-3.5 h-3.5" />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="rounded-lg bg-rose-500/15 border border-rose-400/30 px-3.5 py-2 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          {tab === 'info' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="match-status" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Status
                  </label>
                  <select
                    id="match-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'FT' | 'LIVE' | 'UPCOMING')}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  >
                    <option value="FT">Full Time (FT)</option>
                    <option value="LIVE">Live</option>
                    <option value="UPCOMING">Upcoming</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="match-home-score" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300 mb-1">
                    <ClubCrest club={homeClub} clubName={match.homeClubName} size="xs" />
                    <span>{match.homeClubName} Score</span>
                  </label>
                  <input
                    id="match-home-score"
                    type="number"
                    min={0}
                    max={99}
                    value={homeScore}
                    onChange={(e) => setHomeScore(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                  />
                </div>
                <div>
                  <label htmlFor="match-away-score" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300 mb-1">
                    <ClubCrest club={awayClub} clubName={match.awayClubName} size="xs" />
                    <span>{match.awayClubName} Score</span>
                  </label>
                  <input
                    id="match-away-score"
                    type="number"
                    min={0}
                    max={99}
                    value={awayScore}
                    onChange={(e) => setAwayScore(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="match-date-label" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Date / Matchday Label
                  </label>
                  <input
                    id="match-date-label"
                    type="text"
                    value={dateLabel}
                    onChange={(e) => setDateLabel(e.target.value)}
                    placeholder="e.g. 14 Dec 2026 · GW1"
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="match-vod-url" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    VOD Link (Optional)
                  </label>
                  <input
                    id="match-vod-url"
                    type="text"
                    value={vodUrl}
                    onChange={(e) => setVodUrl(e.target.value)}
                    placeholder="https://youtube.com/..."
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="match-note" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Official Match / Staff Note (Optional)
                  </label>
                  <input
                    id="match-note"
                    type="text"
                    maxLength={280}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Official Discord report verified · Result confirmed"
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="match-vod-dur" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    VOD Duration (Optional)
                  </label>
                  <input
                    id="match-vod-dur"
                    type="text"
                    value={vodDuration}
                    onChange={(e) => setVodDuration(e.target.value)}
                    placeholder="e.g. 24:10"
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {(tab === 'home' || tab === 'away') && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white inline-flex items-center gap-2">
                    <ClubCrest club={activeSide === 'home' ? homeClub : awayClub} clubName={activeClubName} size="xs" />
                    <span>{activeClubName} Lineup ({activeLineup.length} players)</span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Add players from the club or anywhere in ROFI (if someone leaves the team, they remain saved in this match&apos;s lineup).
                  </p>
                </div>
                {activeLineup.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveLineup((prev) => prev.map((item) => ({ ...item, rating: null })))
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#0D0D0F] hover:bg-[#1B1B1F] border border-white/10 text-[11px] font-semibold text-zinc-300 hover:text-white cursor-pointer"
                    >
                      Clear ratings
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveLineup([])}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 text-[11px] font-semibold text-rose-300 cursor-pointer"
                    >
                      Clear lineup
                    </button>
                  </div>
                )}
              </div>

              {/* Current lineup rows */}
              {activeLineup.length === 0 ? (
                <div className="rounded-xl bg-[#0D0D0F] border border-white/[0.06] p-4 text-xs text-zinc-400 text-center">
                  No players in {activeClubName}&apos;s lineup yet. Pick from the roster or switch to All ROFI Players below.
                </div>
              ) : (
                <div className="space-y-2">
                  {activeLineup.map((entry) => {
                    const pObj = players.find((pl) => pl.id === entry.playerId);
                    const movedElsewhere = pObj && pObj.clubId !== activeClubId;
                    return (
                      <div
                        key={entry.playerId}
                        className="rounded-xl bg-[#0D0D0F] border border-white/[0.08] p-3 flex flex-wrap items-center gap-2.5"
                      >
                        <div className="flex items-center gap-2 min-w-[150px] flex-1">
                          <PlayerAvatar player={pObj} username={entry.username} size="sm" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {entry.username}
                            </div>
                            {movedElsewhere && pObj && (
                              <div className="text-[10px] text-zinc-400 truncate inline-flex items-center gap-1 mt-0.5">
                                <span>Current:</span>
                                {pObj.clubId !== 'free-agent' && (
                                  <ClubCrest clubs={clubs} clubName={pObj.clubName} size="xs" />
                                )}
                                <span className="truncate">{pObj.clubName}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <label className="flex items-center gap-1 text-[10px] text-zinc-400">
                          <span>Pos</span>
                          <select
                            aria-label={`${entry.username} position`}
                            value={entry.position ?? ''}
                            onChange={(e) =>
                              updateLineupEntry(entry.playerId, {
                                position: e.target.value as Position | '',
                              })
                            }
                            className="px-1.5 py-1 rounded bg-[#18181B] border border-white/10 text-[11px] text-white"
                          >
                            <option value="">—</option>
                            {ALL_POSITIONS.map((pos) => (
                              <option key={pos} value={pos}>
                                {pos}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="flex items-center gap-1 text-[10px] text-zinc-400">
                          <span>G</span>
                          <input
                            type="number"
                            min={0}
                            max={99}
                            aria-label={`${entry.username} goals`}
                            value={entry.goals}
                            onChange={(e) =>
                              updateLineupEntry(entry.playerId, {
                                goals: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-12 px-1.5 py-1 rounded bg-[#18181B] border border-white/10 text-[11px] text-white font-mono-num text-center"
                          />
                        </label>

                        <label className="flex items-center gap-1 text-[10px] text-zinc-400">
                          <span>A</span>
                          <input
                            type="number"
                            min={0}
                            max={99}
                            aria-label={`${entry.username} assists`}
                            value={entry.assists}
                            onChange={(e) =>
                              updateLineupEntry(entry.playerId, {
                                assists: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-12 px-1.5 py-1 rounded bg-[#18181B] border border-white/10 text-[11px] text-white font-mono-num text-center"
                          />
                        </label>

                        <label className="flex items-center gap-1 text-[10px] text-zinc-400">
                          <span>Rating</span>
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={10}
                            placeholder="—"
                            aria-label={`${entry.username} rating`}
                            value={entry.rating === null ? '' : entry.rating}
                            onChange={(e) => {
                              const v = e.target.value.trim();
                              updateLineupEntry(entry.playerId, {
                                rating:
                                  v === ''
                                    ? null
                                    : Math.max(0, Math.min(10, Number(v))),
                              });
                            }}
                            className="w-14 px-1.5 py-1 rounded bg-[#18181B] border border-white/10 text-[11px] text-white font-mono-num text-center placeholder-zinc-600"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() =>
                            updateLineupEntry(entry.playerId, {
                              cleanSheets: entry.cleanSheets > 0 ? 0 : 1,
                            })
                          }
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer border ${
                            entry.cleanSheets > 0
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                              : 'bg-[#18181B] border-white/10 text-zinc-400'
                          }`}
                        >
                          CS
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateLineupEntry(entry.playerId, {
                              isMotm: !entry.isMotm,
                            })
                          }
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer border ${
                            entry.isMotm
                              ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                              : 'bg-[#18181B] border-white/10 text-zinc-400'
                          }`}
                        >
                          MOTM
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateLineupEntry(entry.playerId, {
                              mention: !entry.mention,
                            })
                          }
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer border ${
                            entry.mention
                              ? 'bg-white text-[#09090B] border-white'
                              : 'bg-[#18181B] border-white/10 text-zinc-400'
                          }`}
                        >
                          Mention
                        </button>

                        <button
                          type="button"
                          onClick={() => removeLineupEntry(entry.playerId)}
                          aria-label={`Remove ${entry.username} from lineup`}
                          className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Lineup Player Picker: Team Roster or Any ROFI Player */}
              <div className="rounded-xl bg-[#0D0D0F] border border-white/[0.08] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Add player to {activeClubName}
                  </div>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#18181B] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setPickerScope('roster')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        pickerScope === 'roster'
                          ? 'bg-white text-[#09090B]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Team Roster ({clubRoster.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickerScope('all')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        pickerScope === 'all'
                          ? 'bg-white text-[#09090B]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      All ROFI Players ({allOtherPlayers.length})
                    </button>
                  </div>
                </div>

                {/* Search across ALL ROFI players */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="match-player-search"
                      type="text"
                      value={playerSearch}
                      onChange={(e) => setPlayerSearch(e.target.value)}
                      placeholder="Search any ROFI player, former player, free agent or club..."
                      className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/50"
                    />
                  </div>
                  {playerSearch.trim() && (
                    <button
                      type="button"
                      onClick={addCustomUsername}
                      className="px-3 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer whitespace-nowrap"
                    >
                      + Add &quot;{playerSearch.trim()}&quot;
                    </button>
                  )}
                </div>

                {/* Picker Results */}
                {playerSearch.trim() ? (
                  searchPool.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
                      {searchPool.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => addPlayerToSide(p)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#18181B] hover:bg-white hover:text-[#09090B] border border-white/10 text-[11px] font-semibold text-white transition-colors cursor-pointer group"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{p.username}</span>
                          {p.clubId !== 'free-agent' && (
                            <ClubCrest clubs={clubs} clubName={p.clubName} size="xs" />
                          )}
                          <span className="text-[10px] text-zinc-400 group-hover:text-zinc-600">
                            ({p.clubName})
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-500">
                      No matching ROFI player found — click &quot;+ Add {playerSearch.trim()}&quot; to add them directly.
                    </p>
                  )
                ) : pickerScope === 'roster' ? (
                  clubRoster.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
                      {clubRoster.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => addPlayerToSide(p)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#18181B] hover:bg-white hover:text-[#09090B] border border-white/10 text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{p.username}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-500">
                      All current {activeClubName} roster players are in the lineup. Switch to &quot;All ROFI Players&quot; or search above to add ex-players or Free Agents.
                    </p>
                  )
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                    {searchPool.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addPlayerToSide(p)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#18181B] hover:bg-white hover:text-[#09090B] border border-white/10 text-[11px] font-semibold text-zinc-200 transition-colors cursor-pointer group"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{p.username}</span>
                        {p.clubId !== 'free-agent' && (
                          <ClubCrest clubs={clubs} clubName={p.clubName} size="xs" />
                        )}
                        <span className="text-[10px] text-zinc-400 group-hover:text-zinc-600">
                          {p.clubId === 'free-agent' ? 'FA' : p.clubName}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'stats' && (
            <div className="space-y-4">
              <p className="text-xs text-zinc-400">
                Goals, Assists, Players Recorded, MOTM, and Clean Sheets are calculated automatically from the lineups. You can optionally enter detailed team stats below (leave blank to hide).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="st-poss" className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300 mb-1">
                    <ClubCrest club={homeClub} clubName={match.homeClubName} size="xs" />
                    <span>{match.homeClubName} Possession % (Away auto-calculated)</span>
                  </label>
                  <input
                    id="st-poss"
                    type="number"
                    min={0}
                    max={100}
                    placeholder="e.g. 54"
                    value={detailedStats.possessionHome ?? ''}
                    onChange={(e) => updateStatField('possessionHome', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="st-sh-h" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Home Shots
                    </label>
                    <input
                      id="st-sh-h"
                      type="number"
                      min={0}
                      max={99}
                      value={detailedStats.shotsHome ?? ''}
                      onChange={(e) => updateStatField('shotsHome', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label htmlFor="st-sh-a" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Away Shots
                    </label>
                    <input
                      id="st-sh-a"
                      type="number"
                      min={0}
                      max={99}
                      value={detailedStats.shotsAway ?? ''}
                      onChange={(e) => updateStatField('shotsAway', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="st-sot-h" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Home On Target
                    </label>
                    <input
                      id="st-sot-h"
                      type="number"
                      min={0}
                      max={99}
                      value={detailedStats.shotsOnTargetHome ?? ''}
                      onChange={(e) => updateStatField('shotsOnTargetHome', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label htmlFor="st-sot-a" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Away On Target
                    </label>
                    <input
                      id="st-sot-a"
                      type="number"
                      min={0}
                      max={99}
                      value={detailedStats.shotsOnTargetAway ?? ''}
                      onChange={(e) => updateStatField('shotsOnTargetAway', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="st-pas-h" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Home Passes
                    </label>
                    <input
                      id="st-pas-h"
                      type="number"
                      min={0}
                      max={2000}
                      value={detailedStats.passesHome ?? ''}
                      onChange={(e) => updateStatField('passesHome', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label htmlFor="st-pas-a" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Away Passes
                    </label>
                    <input
                      id="st-pas-a"
                      type="number"
                      min={0}
                      max={2000}
                      value={detailedStats.passesAway ?? ''}
                      onChange={(e) => updateStatField('passesAway', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="st-tck-h" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Home Tackles
                    </label>
                    <input
                      id="st-tck-h"
                      type="number"
                      min={0}
                      max={200}
                      value={detailedStats.tacklesHome ?? ''}
                      onChange={(e) => updateStatField('tacklesHome', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label htmlFor="st-tck-a" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Away Tackles
                    </label>
                    <input
                      id="st-tck-a"
                      type="number"
                      min={0}
                      max={200}
                      value={detailedStats.tacklesAway ?? ''}
                      onChange={(e) => updateStatField('tacklesAway', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="st-sav-h" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Home Saves
                    </label>
                    <input
                      id="st-sav-h"
                      type="number"
                      min={0}
                      max={99}
                      value={detailedStats.savesHome ?? ''}
                      onChange={(e) => updateStatField('savesHome', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label htmlFor="st-sav-a" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Away Saves
                    </label>
                    <input
                      id="st-sav-a"
                      type="number"
                      min={0}
                      max={99}
                      value={detailedStats.savesAway ?? ''}
                      onChange={(e) => updateStatField('savesAway', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={syncPlayerStats}
                onChange={(e) => setSyncPlayerStats(e.target.checked)}
                className="rounded border-white/20 bg-[#0D0D0F] accent-white"
              />
              <span>Sync lineup stats &amp; appearances to player profiles</span>
            </label>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#0D0D0F] hover:bg-[#1B1B1F] border border-white/10 text-xs font-semibold text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-white hover:bg-zinc-200 disabled:opacity-60 text-xs font-bold text-[#09090B] cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Match'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
