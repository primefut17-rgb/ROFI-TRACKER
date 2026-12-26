import React, { useEffect, useState } from 'react';
import { Globe, Shield, SlidersHorizontal, Trophy, X } from 'lucide-react';
import { BENTO_IMAGES } from '../data/prsData';
import { AdminClubOverride, AdminSiteSettings, Club } from '../types/prs';
import { ImageUploaderField } from './ImageUploaderField';
import { ClubCrest } from './VisualBadges';

export type AdminStudioTab = 'site' | 'competitions' | 'clubs';

interface AdminStudioModalProps {
  open: boolean;
  initialTab?: AdminStudioTab;
  initialClubId?: string;
  clubs: Club[];
  siteSettings: AdminSiteSettings;
  onClose: () => void;
  onUploadImage: (dataUrl: string) => Promise<string>;
  onSaveSiteSettings: (settings: AdminSiteSettings) => Promise<void>;
  onSaveClubOverride: (clubId: string, override: AdminClubOverride) => Promise<void>;
}

const COMP_LOGO_ITEMS = [
  { key: 'd1', label: 'Division 1 Logo', fallback: '/competitions/d1.png' },
  { key: 'd2', label: 'Division 2 Logo', fallback: '/competitions/d2.png' },
  { key: 'd3', label: 'Division 3 Logo', fallback: '/competitions/d3.png' },
  { key: 'ucl', label: 'UEFA Champions League', fallback: '/competitions/ucl.svg' },
  { key: 'uel', label: 'UEFA Europa League', fallback: '/competitions/uel.svg' },
  { key: 'uecl', label: 'UEFA Conference League', fallback: '/competitions/uecl.svg' },
] as const;

export const AdminStudioModal: React.FC<AdminStudioModalProps> = ({
  open,
  initialTab = 'site',
  initialClubId,
  clubs,
  siteSettings,
  onClose,
  onUploadImage,
  onSaveSiteSettings,
  onSaveClubOverride,
}) => {
  const [tab, setTab] = useState<AdminStudioTab>(initialTab);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Site & Banners draft
  const [siteName, setSiteName] = useState(siteSettings.siteName ?? '');
  const [heroEyebrow, setHeroEyebrow] = useState(siteSettings.heroEyebrow ?? '');
  const [heroTitle, setHeroTitle] = useState(siteSettings.heroTitle ?? '');
  const [heroSubtitle, setHeroSubtitle] = useState(siteSettings.heroSubtitle ?? '');
  const [bentoMatchCentre, setBentoMatchCentre] = useState(siteSettings.bentoImages?.matchCentre ?? '');
  const [bentoCompetitions, setBentoCompetitions] = useState(siteSettings.bentoImages?.competitions ?? '');
  const [bentoPlayers, setBentoPlayers] = useState(siteSettings.bentoImages?.players ?? '');
  const [bentoTeams, setBentoTeams] = useState(siteSettings.bentoImages?.teams ?? '');
  const [bentoRecords, setBentoRecords] = useState(siteSettings.bentoImages?.records ?? '');
  const [bentoGrayscale, setBentoGrayscale] = useState(siteSettings.bentoGrayscale === true);

  // Competition logos draft
  const [compLogos, setCompLogos] = useState<Record<string, string>>({
    d1: siteSettings.competitionLogos?.d1 ?? '',
    d2: siteSettings.competitionLogos?.d2 ?? '',
    d3: siteSettings.competitionLogos?.d3 ?? '',
    ucl: siteSettings.competitionLogos?.ucl ?? '',
    uel: siteSettings.competitionLogos?.uel ?? '',
    uecl: siteSettings.competitionLogos?.uecl ?? '',
  });

  // Club draft
  const [selectedClubId, setSelectedClubId] = useState<string>(initialClubId || clubs[0]?.id || '');
  const activeClub = clubs.find((c) => c.id === selectedClubId) ?? clubs[0];

  const [clubName, setClubName] = useState(activeClub?.name ?? '');
  const [clubShort, setClubShort] = useState(activeClub?.shortName ?? '');
  const [clubLogo, setClubLogo] = useState(activeClub?.logoUrl ?? '');
  const [clubStadium, setClubStadium] = useState(activeClub?.stadium ?? '');
  const [clubDivision, setClubDivision] = useState<Club['division']>(activeClub?.division ?? 'Division 1');
  const [clubManager, setClubManager] = useState(activeClub?.manager ?? '');
  const [clubPrimary, setClubPrimary] = useState(activeClub?.primaryColor ?? '#18181B');
  const [clubSecondary, setClubSecondary] = useState(activeClub?.secondaryColor ?? '#FFFFFF');
  const [clubElo, setClubElo] = useState(activeClub?.elo ?? 1500);
  const [clubTitles, setClubTitles] = useState(activeClub?.titles ?? 0);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setStatusMsg(null);
    setErrorMsg(null);
    setSiteName(siteSettings.siteName ?? '');
    setHeroEyebrow(siteSettings.heroEyebrow ?? '');
    setHeroTitle(siteSettings.heroTitle ?? '');
    setHeroSubtitle(siteSettings.heroSubtitle ?? '');
    setBentoMatchCentre(siteSettings.bentoImages?.matchCentre ?? '');
    setBentoCompetitions(siteSettings.bentoImages?.competitions ?? '');
    setBentoPlayers(siteSettings.bentoImages?.players ?? '');
    setBentoTeams(siteSettings.bentoImages?.teams ?? '');
    setBentoRecords(siteSettings.bentoImages?.records ?? '');
    setBentoGrayscale(siteSettings.bentoGrayscale === true);
    setCompLogos({
      d1: siteSettings.competitionLogos?.d1 ?? '',
      d2: siteSettings.competitionLogos?.d2 ?? '',
      d3: siteSettings.competitionLogos?.d3 ?? '',
      ucl: siteSettings.competitionLogos?.ucl ?? '',
      uel: siteSettings.competitionLogos?.uel ?? '',
      uecl: siteSettings.competitionLogos?.uecl ?? '',
    });
    if (initialClubId) {
      setSelectedClubId(initialClubId);
    }
  }, [open, initialTab, initialClubId, siteSettings]);

  useEffect(() => {
    const club = clubs.find((c) => c.id === selectedClubId);
    if (!club) return;
    setClubName(club.name);
    setClubShort(club.shortName);
    setClubLogo(club.logoUrl ?? '');
    setClubStadium(club.stadium);
    setClubDivision(club.division);
    setClubManager(club.manager);
    setClubPrimary(club.primaryColor || '#18181B');
    setClubSecondary(club.secondaryColor || '#FFFFFF');
    setClubElo(club.elo);
    setClubTitles(club.titles);
  }, [selectedClubId, clubs]);

  if (!open) return null;

  const handleSaveSite = async () => {
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onSaveSiteSettings({
        siteName: siteName.trim(),
        heroEyebrow: heroEyebrow.trim(),
        heroTitle: heroTitle.trim(),
        heroSubtitle: heroSubtitle.trim(),
        bentoImages: {
          matchCentre: bentoMatchCentre.trim(),
          competitions: bentoCompetitions.trim(),
          players: bentoPlayers.trim(),
          teams: bentoTeams.trim(),
          records: bentoRecords.trim(),
        },
        bentoGrayscale,
        competitionLogos: {
          d1: compLogos.d1.trim(),
          d2: compLogos.d2.trim(),
          d3: compLogos.d3.trim(),
          ucl: compLogos.ucl.trim(),
          uel: compLogos.uel.trim(),
          uecl: compLogos.uecl.trim(),
        },
      });
      setStatusMsg('Site settings & images saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save site settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClub = async () => {
    if (!activeClub) return;
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onSaveClubOverride(activeClub.id, {
        name: clubName.trim(),
        shortName: clubShort.trim(),
        logoUrl: clubLogo.trim() ? clubLogo.trim() : null,
        stadium: clubStadium.trim(),
        division: clubDivision,
        manager: clubManager.trim(),
        primaryColor: /^#[0-9a-fA-F]{6}$/.test(clubPrimary) ? clubPrimary : '#18181B',
        secondaryColor: /^#[0-9a-fA-F]{6}$/.test(clubSecondary) ? clubSecondary : '#FFFFFF',
        elo: Math.max(0, Math.min(5000, Math.round(Number(clubElo) || 0))),
        titles: Math.max(0, Math.min(999, Math.round(Number(clubTitles) || 0))),
      });
      setStatusMsg(`${clubName.trim() || activeClub.name} saved.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save club changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-studio-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#131316] border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-[#0D0D0F]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white text-[#09090B] flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2 id="admin-studio-title" className="text-base font-extrabold text-white">
                Admin Studio
              </h2>
              <p className="text-[11px] text-zinc-400">
                Edit site branding, home banners, competition logos, and club crests.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Studio"
            className="text-zinc-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 flex gap-2 border-b border-white/[0.08] bg-[#0D0D0F] overflow-x-auto">
          {(
            [
              { id: 'site', label: 'Site & Banners', icon: Globe },
              { id: 'competitions', label: 'Competitions', icon: Trophy },
              { id: 'clubs', label: 'Clubs & Crests', icon: Shield },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setStatusMsg(null);
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  tab === item.id
                    ? 'text-white border-white'
                    : 'text-zinc-400 border-transparent hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMsg && (
            <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-3.5 py-2 text-xs text-rose-300 font-semibold">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-2 text-xs text-emerald-300 font-semibold">
              {statusMsg}
            </div>
          )}

          {tab === 'site' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Site Name (Navbar &amp; Footer)
                  </label>
                  <input
                    type="text"
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    placeholder="ROFITracker"
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Home Section Eyebrow
                  </label>
                  <input
                    type="text"
                    value={heroEyebrow}
                    onChange={(e) => setHeroEyebrow(e.target.value)}
                    placeholder="ROFI26 · Season 11 Club Hub"
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Featured Banner Title
                  </label>
                  <input
                    type="text"
                    value={heroTitle}
                    onChange={(e) => setHeroTitle(e.target.value)}
                    placeholder="Match Centre"
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Featured Banner Subtitle
                  </label>
                  <input
                    type="text"
                    value={heroSubtitle}
                    onChange={(e) => setHeroSubtitle(e.target.value)}
                    placeholder="GW1–GW7 fixtures, division results, full lineups..."
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.06] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-white">Home Banner Images</div>
                  <div className="inline-flex rounded-lg bg-[#0D0D0F] border border-white/10 p-0.5">
                    <button
                      type="button"
                      onClick={() => setBentoGrayscale(false)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        !bentoGrayscale
                          ? 'bg-white text-[#09090B]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Color
                    </button>
                    <button
                      type="button"
                      onClick={() => setBentoGrayscale(true)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        bentoGrayscale
                          ? 'bg-white text-[#09090B]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Black &amp; White
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <ImageUploaderField
                    label="Match Centre Banner"
                    value={bentoMatchCentre}
                    fallbackPreview={BENTO_IMAGES.matchCentre}
                    aspectClass="w-20 h-14"
                    onChange={setBentoMatchCentre}
                    onUploadImage={onUploadImage}
                  />
                  <ImageUploaderField
                    label="Competitions Banner"
                    value={bentoCompetitions}
                    fallbackPreview={BENTO_IMAGES.transferHub}
                    aspectClass="w-20 h-14"
                    onChange={setBentoCompetitions}
                    onUploadImage={onUploadImage}
                  />
                  <ImageUploaderField
                    label="Players Card Banner"
                    value={bentoPlayers}
                    fallbackPreview={BENTO_IMAGES.players}
                    aspectClass="w-20 h-14"
                    onChange={setBentoPlayers}
                    onUploadImage={onUploadImage}
                  />
                  <ImageUploaderField
                    label="Teams Card Banner"
                    value={bentoTeams}
                    fallbackPreview={BENTO_IMAGES.teams}
                    aspectClass="w-20 h-14"
                    onChange={setBentoTeams}
                    onUploadImage={onUploadImage}
                  />
                  <ImageUploaderField
                    label="Records Card Banner"
                    value={bentoRecords}
                    fallbackPreview={BENTO_IMAGES.records}
                    aspectClass="w-20 h-14"
                    onChange={setBentoRecords}
                    onUploadImage={onUploadImage}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'competitions' && (
            <div className="space-y-3">
              <p className="text-xs text-zinc-400">
                Upload custom PNG/JPG/WEBP/GIF logos or paste an HTTPS URL for any ROFI division or UEFA competition. Reset restores the official logo.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {COMP_LOGO_ITEMS.map((item) => (
                  <ImageUploaderField
                    key={item.key}
                    label={item.label}
                    value={compLogos[item.key] ?? ''}
                    fallbackPreview={item.fallback}
                    aspectClass="w-14 h-14"
                    onChange={(nextUrl) =>
                      setCompLogos((prev) => ({ ...prev, [item.key]: nextUrl }))
                    }
                    onUploadImage={onUploadImage}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === 'clubs' && activeClub && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#0D0D0F] border border-white/[0.08] p-3">
                <ClubCrest club={{ ...activeClub, logoUrl: clubLogo || undefined, primaryColor: clubPrimary, secondaryColor: clubSecondary }} size="lg" />
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    Select Club to Edit
                  </label>
                  <select
                    value={selectedClubId}
                    onChange={(e) => {
                      setSelectedClubId(e.target.value);
                      setStatusMsg(null);
                      setErrorMsg(null);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white"
                  >
                    {clubs.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.division})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ImageUploaderField
                label={`${activeClub.name} Crest`}
                value={clubLogo}
                helperText="Updates across tables, matches, lineups, rosters, and search."
                aspectClass="w-14 h-14"
                onChange={setClubLogo}
                onUploadImage={onUploadImage}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Club Name
                  </label>
                  <input
                    type="text"
                    value={clubName}
                    onChange={(e) => setClubName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Short Name
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={clubShort}
                    onChange={(e) => setClubShort(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Division
                  </label>
                  <select
                    value={clubDivision}
                    onChange={(e) => setClubDivision(e.target.value as Club['division'])}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  >
                    <option value="Division 1">Division 1</option>
                    <option value="Division 2">Division 2</option>
                    <option value="Division 3">Division 3</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Stadium
                  </label>
                  <input
                    type="text"
                    value={clubStadium}
                    onChange={(e) => setClubStadium(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Manager
                  </label>
                  <input
                    type="text"
                    value={clubManager}
                    onChange={(e) => setClubManager(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Primary Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(clubPrimary) ? clubPrimary : '#18181B'}
                      onChange={(e) => setClubPrimary(e.target.value)}
                      className="w-9 h-8 rounded bg-transparent border border-white/10 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={clubPrimary}
                      onChange={(e) => setClubPrimary(e.target.value)}
                      className="flex-1 px-2.5 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Secondary Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(clubSecondary) ? clubSecondary : '#FFFFFF'}
                      onChange={(e) => setClubSecondary(e.target.value)}
                      className="w-9 h-8 rounded bg-transparent border border-white/10 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={clubSecondary}
                      onChange={(e) => setClubSecondary(e.target.value)}
                      className="flex-1 px-2.5 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      ELO
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={5000}
                      value={clubElo}
                      onChange={(e) => setClubElo(Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Titles
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={clubTitles}
                      onChange={(e) => setClubTitles(Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/[0.08] bg-[#0D0D0F] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={tab === 'clubs' ? handleSaveClub : handleSaveSite}
            className="px-5 py-2 rounded-lg bg-white hover:bg-zinc-200 disabled:opacity-60 text-xs font-bold text-[#09090B] cursor-pointer"
          >
            {saving
              ? 'Saving...'
              : tab === 'clubs'
              ? 'Save Club'
              : tab === 'competitions'
              ? 'Save Logos'
              : 'Save Site Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};
