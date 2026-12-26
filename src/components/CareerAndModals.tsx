import React, { useState } from 'react';
import { CheckCircle2, Lock, Plus, Send, Shield, X } from 'lucide-react';
import { AvailabilityStatus, Club, Player, Position, TransferPost } from '../types/prs';
import { ClubCrest, PlayerAvatar } from './VisualBadges';

export const CareerHubView: React.FC<{
  loggedInUser: string | null;
  onOpenLogin: () => void;
  availability: AvailabilityStatus;
  onUpdateAvailability: (s: AvailabilityStatus) => void;
  preferredPos: Position;
  onUpdatePreferredPos: (p: Position) => void;
  bio: string;
  onUpdateBio: (b: string) => void;
  players: Player[];
  navigate: (route: string) => void;
}> = ({
  loggedInUser,
  onOpenLogin,
  availability,
  onUpdateAvailability,
  preferredPos,
  onUpdatePreferredPos,
  bio,
  onUpdateBio,
  players,
  navigate,
}) => {
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const featuredProfile = players.find((p) => p.username === loggedInUser) ?? players[0];

  return (
    <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-[#18181B] via-[#121215] to-[#0D0D0F] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/15">
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            ROFI26 Season 11 · Career Hub
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {loggedInUser ? `Welcome back, ${loggedInUser}` : 'Manage Your ROFI Career'}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-xl">
            Configure your transfer availability, primary position, scouting summary, and jump directly into the Transfer Hub.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {!loggedInUser && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-4 py-2 rounded-lg bg-white text-[#09090B] text-xs font-bold hover:bg-zinc-200 cursor-pointer whitespace-nowrap"
            >
              Connect Discord
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/prs-hub/transfers')}
            className="px-4 py-2 rounded-lg bg-[#0D0D0F] border border-white/20 text-xs font-bold text-white hover:bg-[#1B1B1F] cursor-pointer whitespace-nowrap"
          >
            Open Transfer Hub →
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-2xl bg-[#131316] border border-white/[0.08] p-6 space-y-4"
        >
          <h2 className="text-base font-extrabold text-white">Career &amp; Availability Card</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="career-availability"
                className="block text-xs font-semibold text-zinc-300 mb-1.5"
              >
                Transfer Status
              </label>
              <select
                id="career-availability"
                value={availability}
                onChange={(e) => onUpdateAvailability(e.target.value as AvailabilityStatus)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
              >
                <option value="Looking for Club">Looking for Club</option>
                <option value="Open to Trials">Open to Trials</option>
                <option value="Signed">Signed</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="career-position"
                className="block text-xs font-semibold text-zinc-300 mb-1.5"
              >
                Preferred Position
              </label>
              <select
                id="career-position"
                value={preferredPos}
                onChange={(e) => onUpdatePreferredPos(e.target.value as Position)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
              >
                {(['ST', 'LW', 'RW', 'CAM', 'CM', 'CDM', 'CB', 'LB', 'RB', 'GK'] as const).map(
                  (p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="career-bio" className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Scouting Note
            </label>
            <textarea
              id="career-bio"
              rows={3}
              value={bio}
              onChange={(e) => onUpdateBio(e.target.value)}
              placeholder="Share your PRS experience, availability window, and playstyle..."
              className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/40"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
            >
              Save Career Profile
            </button>
            {savedToast && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>Career settings saved</span>
              </span>
            )}
          </div>
        </form>

        <div className="lg:col-span-5 rounded-2xl bg-[#131316] border border-white/[0.08] p-6 space-y-4">
          <h2 className="text-base font-extrabold text-white">Identity Preview</h2>
          <div className="flex items-center gap-3.5">
            <PlayerAvatar player={featuredProfile} username={loggedInUser ?? 'ROFI_Player'} size="lg" />
            <div>
              <div className="text-sm font-bold text-white">
                {loggedInUser ?? 'Guest_ROFI'}
              </div>
              <div className="text-xs text-zinc-300 font-semibold">
                {preferredPos} · {availability}
              </div>
            </div>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">{bio}</p>
          <div className="pt-2 border-t border-white/[0.06] grid grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={() => navigate('/builder')}
              className="py-2 px-3 rounded-lg bg-[#0D0D0F] hover:bg-[#1B1B1F] border border-white/10 font-semibold text-white cursor-pointer"
            >
              Squad Builder
            </button>
            <button
              type="button"
              onClick={() => navigate('/live')}
              className="py-2 px-3 rounded-lg bg-[#0D0D0F] hover:bg-[#1B1B1F] border border-white/10 font-semibold text-white cursor-pointer"
            >
              S11 Live Ranking
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TransferHubView: React.FC<{
  transfers: TransferPost[];
  clubs?: Club[];
  onAddTransfer: (post: Omit<TransferPost, 'id' | 'postedAt'>) => void;
  loggedInUser: string | null;
  navigate: (route: string) => void;
}> = ({ transfers, clubs = [], onAddTransfer, loggedInUser, navigate }) => {
  const [kindFilter, setKindFilter] = useState<'all' | 'player_fa' | 'club_trial'>('all');
  const [showForm, setShowForm] = useState(false);
  const [newKind, setNewKind] = useState<'player_fa' | 'club_trial'>('player_fa');
  const [newPos, setNewPos] = useState<Position>('CM');
  const [newRegion, setNewRegion] = useState<'EU' | 'NA' | 'SA'>('EU');
  const [newClub, setNewClub] = useState('');
  const [newNote, setNewNote] = useState('');

  const visible = transfers.filter((t) => kindFilter === 'all' || t.kind === kindFilter);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    onAddTransfer({
      kind: newKind,
      authorId: loggedInUser ?? 'guto65',
      authorName: loggedInUser ?? 'PRS_FreeAgent',
      clubName: newKind === 'club_trial' ? newClub.trim() || 'Free Club' : undefined,
      positions: [newPos],
      region: newRegion,
      minRating: 7.0,
      note: newNote.trim(),
    });
    setNewNote('');
    setNewClub('');
    setShowForm(false);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            Find Your Next Club
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Transfer Hub
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showForm ? 'Cancel' : 'Post Listing'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#131316] border border-white/25 p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="tr-type" className="block text-[11px] text-zinc-300 mb-1">
                Listing Type
              </label>
              <select
                id="tr-type"
                value={newKind}
                onChange={(e) => setNewKind(e.target.value as 'player_fa' | 'club_trial')}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
              >
                <option value="player_fa">Player Looking for Club</option>
                <option value="club_trial">Club Recruiting / Trials</option>
              </select>
            </div>
            <div>
              <label htmlFor="tr-pos" className="block text-[11px] text-zinc-300 mb-1">
                Position
              </label>
              <select
                id="tr-pos"
                value={newPos}
                onChange={(e) => setNewPos(e.target.value as Position)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
              >
                {(['ST', 'LW', 'RW', 'CAM', 'CM', 'CDM', 'CB', 'LB', 'RB', 'GK'] as const).map(
                  (p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label htmlFor="tr-region" className="block text-[11px] text-zinc-300 mb-1">
                Region
              </label>
              <select
                id="tr-region"
                value={newRegion}
                onChange={(e) => setNewRegion(e.target.value as 'EU' | 'NA' | 'SA')}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
              >
                <option value="EU">EU</option>
                <option value="NA">NA</option>
                <option value="SA">SA</option>
              </select>
            </div>
          </div>

          {newKind === 'club_trial' && (
            <input
              type="text"
              value={newClub}
              onChange={(e) => setNewClub(e.target.value)}
              placeholder="Club name (e.g. AS ROMA)"
              aria-label="Club name"
              className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
            />
          )}

          <textarea
            rows={2}
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Describe experience, trial times, or target division..."
            aria-label="Scouting post note"
            className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
          />

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
          >
            Publish Listing
          </button>
        </form>
      )}

      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-white/[0.08]">
        {[
          { k: 'all', label: 'All Listings' },
          { k: 'player_fa', label: 'Free Agents' },
          { k: 'club_trial', label: 'Club Trials' },
        ].map((tab) => (
          <button
            key={tab.k}
            type="button"
            onClick={() => setKindFilter(tab.k as 'all' | 'player_fa' | 'club_trial')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              kindFilter === tab.k ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl bg-[#131316] border border-white/[0.08] p-5 space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] ${
                  t.kind === 'club_trial' ? 'text-emerald-400' : 'text-white'
                }`}
              >
                {t.kind === 'club_trial' && t.clubName && (
                  <ClubCrest clubs={clubs} clubName={t.clubName} size="xs" />
                )}
                <span>{t.kind === 'club_trial' ? `Club Trial · ${t.clubName}` : 'Free Agent'}</span>
              </span>
              <span className="text-zinc-400">
                {t.region} · {t.postedAt}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => navigate(`/player/${t.authorId}`)}
                className="text-sm font-extrabold text-white hover:underline cursor-pointer"
              >
                {t.authorName}
              </button>
              <span className="font-mono-num text-xs font-bold text-zinc-300">
                {t.positions.join(' / ')} · {t.minRating.toFixed(1)}+ avg
              </span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">{t.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const LoginModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onLogin: (username: string) => void;
  onFaq: () => void;
}> = ({ open, onClose, onLogin, onFaq }) => {
  const [customHandle, setCustomHandle] = useState('jessnaldo');

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#131316] border border-white/15 shadow-2xl p-6 relative space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 text-zinc-400 hover:text-white p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white text-[#09090B] flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h2 id="login-modal-title" className="text-xl font-extrabold text-white">
            Log in to ROFI26
          </h2>
        </div>

        <p className="text-xs text-zinc-300 leading-relaxed">
          Connect Discord to link your verified Roblox account, so your profile, comments and Career Hub all run under your real ROFI Playersheet identity.
        </p>

        <div className="space-y-2">
          <label htmlFor="prs-handle-input" className="block text-[11px] font-semibold text-zinc-400">
            Roblox / ROFI Handle (Demo Session)
          </label>
          <input
            id="prs-handle-input"
            type="text"
            value={customHandle}
            onChange={(e) => setCustomHandle(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            onLogin(customHandle.trim() || 'jessnaldo');
            onClose();
          }}
          className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] transition-colors cursor-pointer"
        >
          Continue with Discord
        </button>

        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Private &amp; secure: we only read your Discord ID and your RoVerify-linked Roblox account. Nothing is ever posted on your behalf.
        </p>

        <div className="pt-1 text-center">
          <button
            type="button"
            onClick={() => {
              onClose();
              onFaq();
            }}
            className="text-xs font-semibold text-zinc-200 hover:underline cursor-pointer"
          >
            New here? Read the FAQ
          </button>
        </div>
      </div>
    </div>
  );
};

export const SuggestFixModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const [category, setCategory] = useState('Match score / stat fix');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) return;
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setDetails('');
      onClose();
    }, 1400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fix-modal-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#131316] border border-white/15 shadow-2xl p-6 relative space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 text-zinc-400 hover:text-white p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 id="fix-modal-title" className="text-lg font-extrabold text-white">
          Suggest a data fix
        </h2>

        {submitted ? (
          <div className="py-6 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-sm font-bold text-white">Thanks! Report queued for PRS moderators.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="fix-cat" className="block text-xs font-semibold text-zinc-300 mb-1">
                Issue Type
              </label>
              <select
                id="fix-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
              >
                <option>Match score / stat fix</option>
                <option>Missing player / club link</option>
                <option>UI or page bug</option>
              </select>
            </div>
            <div>
              <label htmlFor="fix-details" className="block text-xs font-semibold text-zinc-300 mb-1">
                Details
              </label>
              <textarea
                id="fix-details"
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Paste the match ID, player username, and what needs updating..."
                className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Fix</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const InfoPageView: React.FC<{
  page: 'support' | 'about' | 'privacy' | 'terms' | 'contact' | 'faq';
  navigate: (route: string) => void;
}> = ({ page, navigate }) => {
  const copy: Record<typeof page, { title: string; body: string }> = {
    support: {
      title: 'Support ROFITracker',
      body: 'ROFITracker indexes ROFI26 Season 11 Clubs across Divisions 1, 2, and 3. Credits: @kenclampsz.',
    },
    about: {
      title: 'About ROFITracker',
      body: 'ROFITracker mirrors the official ROFI26 Season 11 Clubs spreadsheet—tracking 24 clubs, $2,650,000 wage caps, 449+ Playersheet ratings/classes, GW1–GW7 fixtures, and division statistics.',
    },
    privacy: {
      title: 'Privacy & Cookies',
      body: 'Only essential session state and user preferences (such as followed players and Career Hub settings) are stored locally in your browser.',
    },
    terms: {
      title: 'Terms of Use',
      body: 'Statistics are compiled from the official ROFI26 Season 11 Clubs spreadsheet. Please report discrepancies through the Suggest a fix tool.',
    },
    contact: {
      title: 'Contact Staff',
      body: 'Need a club roster update or match verification? Use the Suggest a fix button in the bottom-right corner or reach out to ROFI staff.',
    },
    faq: {
      title: 'Frequently Asked Questions',
      body: 'ROFI Score is the simple average (sum ÷ rated matches) of a player’s 1–10 match ratings across the season. Clubs operate under a $2,650,000 wage cap with a minimum of 9 registered players for LEGAL status.',
    },
  };

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-10 space-y-4">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{copy[page].title}</h1>
      <p className="text-sm text-zinc-300 leading-relaxed">{copy[page].body}</p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
      >
        Back to Home
      </button>
    </div>
  );
};

export const AdminAccessModal: React.FC<{
  open: boolean;
  configured: boolean;
  authenticated: boolean;
  onClose: () => void;
  onClaim: (password: string) => Promise<void>;
  onLogin: (password: string) => Promise<void>;
  onLogout: () => void;
}> = ({ open, configured, authenticated, onClose, onClaim, onLogin, onLogout }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!configured) {
      if (password.trim().length < 6) {
        setError('Admin password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        await onClaim(password);
        setPassword('');
        setConfirmPassword('');
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to set admin password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError('Enter your admin password.');
      return;
    }
    setSubmitting(true);
    try {
      await onLogin(password);
      setPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid admin password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#131316] border border-white/15 shadow-2xl p-6 relative space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 text-zinc-400 hover:text-white p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white text-[#09090B] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 id="admin-modal-title" className="text-lg font-extrabold text-white">
              {authenticated
                ? 'Admin Mode Active'
                : configured
                ? 'Admin Unlock'
                : 'Claim Admin Password'}
            </h2>
            <p className="text-[11px] text-zinc-400">
              {authenticated
                ? 'You can edit player stats, positions, PlayStyles, and custom Cards.'
                : configured
                ? 'Only the league owner can edit players, PlayStyles, and cards.'
                : 'First-time setup: create the owner password to lock player editing.'}
            </p>
          </div>
        </div>

        {authenticated ? (
          <div className="space-y-4 pt-1">
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-300 font-medium">
              Admin session active in memory. Open any player profile to edit fields, add PlayStyles, or add custom cards.
            </div>
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0D0D0F] hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 text-xs font-bold text-white cursor-pointer"
            >
              Lock &amp; Sign Out Admin
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300 font-semibold">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="admin-pass-input" className="block text-xs font-semibold text-zinc-300 mb-1">
                {configured ? 'Admin Password' : 'New Admin Password (min 6 characters)'}
              </label>
              <input
                id="admin-pass-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={configured ? 'current-password' : 'new-password'}
                placeholder="Enter password..."
                className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
              />
            </div>

            {!configured && (
              <div>
                <label
                  htmlFor="admin-pass-confirm"
                  className="block text-xs font-semibold text-zinc-300 mb-1"
                >
                  Confirm Admin Password
                </label>
                <input
                  id="admin-pass-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Confirm password..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-60 text-xs font-bold text-[#09090B] cursor-pointer"
            >
              {submitting
                ? 'Verifying...'
                : configured
                ? 'Unlock Admin Editing'
                : 'Claim & Unlock Admin'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
