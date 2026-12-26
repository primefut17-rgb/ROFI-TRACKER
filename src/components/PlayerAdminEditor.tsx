import React, { useState } from 'react';
import { CreditCard, Plus, SlidersHorizontal, Sparkles, Trash2, UserCog, X } from 'lucide-react';
import {
  AdminPlayerOverride,
  AttributeKey,
  CardTheme,
  Club,
  Player,
  PlayerAttributes,
  PlayerCard,
  PlayerPlayStyle,
  Position,
} from '../types/prs';
import {
  getAttributeGroups,
  getCardStatLabels,
  resolvePlayerAttributes,
} from '../utils/playerAttributes';
import { ImageUploaderField } from './ImageUploaderField';
import { getSafeCustomImageUrl } from './VisualBadges';
import {
  PLAYSTYLE_CATALOG,
  PLAYSTYLE_GROUPS,
  PlayStyleDiamond,
  getPlayStyleDescription,
} from './PlayStyleIcon';

const ALL_POSITIONS: Position[] = ['GK', 'LB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];
const ROFI_CLASSES = ['X', 'S+', 'S', 'S-', 'A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D'];

const CARD_EDITIONS: Array<{ value: CardTheme; label: string }> = [
  { value: 'gold', label: 'Gold Rare' },
  { value: 'totw', label: 'Team of the Week (TOTW)' },
  { value: 'class_x', label: 'Class X Purple' },
  { value: 'tots', label: 'Team of the Season (TOTS)' },
  { value: 'icon', label: 'ROFI Icon' },
  { value: 'fut_blue', label: 'UCL / Blue Special' },
];

export type EditorTab = 'profile' | 'attributes' | 'playstyles' | 'cards';

interface PlayerAdminEditorProps {
  open: boolean;
  initialTab: EditorTab;
  player: Player;
  clubs: Club[];
  onClose: () => void;
  onSave: (playerId: string, override: AdminPlayerOverride) => Promise<void>;
  onUploadImage?: (dataUrl: string) => Promise<string>;
}

export const PlayerAdminEditor: React.FC<PlayerAdminEditorProps> = ({
  open,
  initialTab,
  player,
  clubs,
  onClose,
  onSave,
  onUploadImage,
}) => {
  const [tab, setTab] = useState<EditorTab>(initialTab);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [position, setPosition] = useState<Position | ''>(player.position ?? '');
  const [ovr, setOvr] = useState<number>(player.ovr);
  const [playerClass, setPlayerClass] = useState<string>(player.playerClass);
  const [wage, setWage] = useState<number>(player.wage);
  const [role, setRole] = useState<Player['role']>(player.role);
  const [clubId, setClubId] = useState<string>(player.clubId || 'free-agent');
  const [posLock, setPosLock] = useState<string>(player.posLock || 'NONE');
  const [eligibility, setEligibility] = useState<string>(player.eligibility || 'ELIGIBLE');
  const [goals, setGoals] = useState<number>(player.goals);
  const [assists, setAssists] = useState<number>(player.assists);
  const [motms, setMotms] = useState<number>(player.motms);
  const [cleanSheets, setCleanSheets] = useState<number>(player.cleanSheets);
  const [mentions, setMentions] = useState<number>(player.mentions);
  const [bio, setBio] = useState<string>(player.bio);
  const [avatarUrl, setAvatarUrl] = useState<string>(player.avatarUrl ?? '');

  const [playStyles, setPlayStyles] = useState<PlayerPlayStyle[]>(player.playStyles ?? []);
  const [psName, setPsName] = useState('');
  const [psTier, setPsTier] = useState<'Plus+' | 'Base'>('Plus+');
  const [psCategory, setPsCategory] = useState<NonNullable<PlayerPlayStyle['category']>>('Scoring');
  const [psNote, setPsNote] = useState('');

  const [cards, setCards] = useState<PlayerCard[]>(player.cards ?? []);
  const [cardTitle, setCardTitle] = useState('Season 11');
  const [cardEdition, setCardEdition] = useState<CardTheme>('gold');
  const [cardOvr, setCardOvr] = useState<number>(player.ovr);
  const [cardPosLabel, setCardPosLabel] = useState<string>(player.position || '');
  const [cardImageUrl, setCardImageUrl] = useState<string>('');
  const resolvedBaseAttrs = resolvePlayerAttributes(player);
  const [cardPac, setCardPac] = useState<number>(resolvedBaseAttrs.categories.pac);
  const [cardSho, setCardSho] = useState<number>(resolvedBaseAttrs.categories.sho);
  const [cardPas, setCardPas] = useState<number>(resolvedBaseAttrs.categories.pas);
  const [cardDri, setCardDri] = useState<number>(resolvedBaseAttrs.categories.dri);
  const [cardDef, setCardDef] = useState<number>(resolvedBaseAttrs.categories.def);
  const [cardPhy, setCardPhy] = useState<number>(resolvedBaseAttrs.categories.phy);
  const [attrDraft, setAttrDraft] = useState<PlayerAttributes>(() => ({
    ...resolvedBaseAttrs.values,
  }));
  const [attrsTouched, setAttrsTouched] = useState<boolean>(
    resolvedBaseAttrs.source === 'manual'
  );
  const [attrsCleared, setAttrsCleared] = useState<boolean>(false);

  const recalibrateAutoStats = (
    nextOvr: number,
    nextPos: Position | '',
    nextPosLock: string,
    forceReset = false
  ) => {
    const auto = resolvePlayerAttributes({
      ...player,
      ovr: nextOvr,
      position: nextPos,
      posLock: nextPosLock,
      cards: [],
      attributes: undefined,
    });
    setCardPac(auto.categories.pac);
    setCardSho(auto.categories.sho);
    setCardPas(auto.categories.pas);
    setCardDri(auto.categories.dri);
    setCardDef(auto.categories.def);
    setCardPhy(auto.categories.phy);
    if (forceReset || !attrsTouched) {
      setAttrDraft({ ...auto.values });
      if (forceReset) {
        setAttrsTouched(false);
        setAttrsCleared(true);
      }
    }
  };

  const isEditorGk = position === 'GK' || posLock.trim().toUpperCase() === 'GK';
  const activeEditorGroups = getAttributeGroups(isEditorGk);
  const editorCardLabels = getCardStatLabels(
    isEditorGk || cardPosLabel.trim().toUpperCase() === 'GK'
  );

  const handleSwitchPlayerType = (toGk: boolean) => {
    const nextPos: Position | '' = toGk ? 'GK' : '';
    const nextLock = toGk ? 'GK' : 'NONE';
    setPosition(nextPos);
    setPosLock(nextLock);
    setCardPosLabel(toGk ? 'GK' : '');
    recalibrateAutoStats(ovr, nextPos, nextLock, true);
  };

  if (!open) return null;

  const handleAddPlayStyle = (
    nameOverride?: string,
    categoryOverride?: NonNullable<PlayerPlayStyle['category']>
  ) => {
    const finalName = (nameOverride ?? psName).trim();
    if (!finalName) return;
    const duplicate = playStyles.some(
      (ps) => ps.name.toLowerCase() === finalName.toLowerCase() && ps.tier === psTier
    );
    if (duplicate) return;

    const item: PlayerPlayStyle = {
      id: `ps-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: finalName.slice(0, 48),
      tier: psTier,
      category: categoryOverride ?? psCategory,
      ...(psNote.trim() ? { note: psNote.trim().slice(0, 140) } : {}),
    };
    setPlayStyles((prev) => [...prev, item]);
    if (!nameOverride) {
      setPsName('');
      setPsNote('');
    }
  };

  const handleRemovePlayStyle = (id: string) => {
    setPlayStyles((prev) => prev.filter((ps) => ps.id !== id));
  };

  const handleAddCard = () => {
    const title = cardTitle.trim();
    if (!title) {
      setErrorMsg('Please enter a card title.');
      return;
    }
    if (cardImageUrl.trim() && !getSafeCustomImageUrl(cardImageUrl.trim())) {
      setErrorMsg('Use an uploaded image or a valid https:// image URL.');
      return;
    }
    setErrorMsg(null);
    const created: PlayerCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.slice(0, 48),
      edition: cardEdition,
      ovr: Math.max(1, Math.min(99, Math.round(cardOvr))),
      ...(cardPosLabel.trim() ? { positionLabel: cardPosLabel.trim().toUpperCase().slice(0, 8) } : {}),
      ...(cardImageUrl.trim() ? { imageUrl: cardImageUrl.trim() } : {}),
      pac: Math.max(1, Math.min(99, Math.round(cardPac))),
      sho: Math.max(1, Math.min(99, Math.round(cardSho))),
      pas: Math.max(1, Math.min(99, Math.round(cardPas))),
      dri: Math.max(1, Math.min(99, Math.round(cardDri))),
      def: Math.max(1, Math.min(99, Math.round(cardDef))),
      phy: Math.max(1, Math.min(99, Math.round(cardPhy))),
      createdAt: new Date().toISOString(),
    };
    setCards((prev) => [...prev, created]);
    setCardImageUrl('');
  };

  const handleRemoveCard = (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const selectedClub = clubs.find((c) => c.id === clubId);
      const override: AdminPlayerOverride = {
        position,
        ovr: Math.max(1, Math.min(99, Math.round(ovr))),
        playerClass,
        wage: Math.max(0, Math.round(wage)),
        role,
        clubId,
        clubName: selectedClub ? selectedClub.name : 'FREE AGENT',
        division: selectedClub ? selectedClub.division : 'Free Agent',
        posLock: posLock.trim() || 'NONE',
        eligibility: eligibility.trim() || 'ELIGIBLE',
        goals: Math.max(0, Math.round(goals)),
        assists: Math.max(0, Math.round(assists)),
        motms: Math.max(0, Math.round(motms)),
        cleanSheets: Math.max(0, Math.round(cleanSheets)),
        mentions: Math.max(0, Math.round(mentions)),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim() ? avatarUrl.trim() : null,
        playStyles,
        cards,
        ...(attrsTouched
          ? { attributes: attrDraft }
          : attrsCleared
          ? { attributes: null }
          : {}),
      };
      await onSave(player.id, override);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save player edits.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-admin-editor-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSaveAll}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#131316] border border-white/15 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-[#0D0D0F]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white text-[#09090B] flex items-center justify-center">
              <UserCog className="w-4 h-4" />
            </div>
            <div>
              <h2 id="player-admin-editor-title" className="text-base font-extrabold text-white">
                Admin Edit · {player.username}
              </h2>
              <p className="text-[11px] text-zinc-400">
                Changes save on the server and are visible to all visitors.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="text-zinc-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 flex gap-2 border-b border-white/[0.08] bg-[#0D0D0F]">
          {(
            [
              { id: 'profile', label: 'Profile & Stats', icon: UserCog },
              { id: 'attributes', label: 'Attributes', icon: SlidersHorizontal },
              { id: 'playstyles', label: `PlayStyles (${playStyles.length})`, icon: Sparkles },
              { id: 'cards', label: `Cards (${cards.length})`, icon: CreditCard },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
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
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-3.5 py-2 text-xs text-rose-300 font-semibold">
              {errorMsg}
            </div>
          )}

          {tab === 'attributes' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0D0D0F] border border-white/[0.08] p-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold text-white uppercase tracking-wider">
                    Player Type (Stat Set)
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    {isEditorGk
                      ? 'Showing Goalkeeper stats: DIV · HAN · KIC · REF · SPE · POS'
                      : 'Showing Outfield stats: HEA · SHO · PAS · DRI · DEF · INT'}
                  </p>
                </div>
                <div className="inline-flex rounded-lg bg-[#18181B] p-0.5 border border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditorGk) handleSwitchPlayerType(false);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      !isEditorGk
                        ? 'bg-white text-[#09090B]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Outfield Player
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isEditorGk) handleSwitchPlayerType(true);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      isEditorGk
                        ? 'bg-teal-400 text-[#09090B]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Goalkeeper (GK)
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">
                    {isEditorGk ? 'Goalkeeper Attribute Details (1–99)' : 'Attribute Details (1–99)'}
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Edit any of the 29 sub-attributes displayed on {player.username}&apos;s profile gauges.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => recalibrateAutoStats(ovr, position, posLock, true)}
                  className="px-3 py-1.5 rounded-lg bg-[#0D0D0F] hover:bg-[#1B1B1F] border border-white/10 text-[11px] font-semibold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Reset to Auto ({ovr} OVR{posLock && posLock !== 'NONE' ? ` · ${posLock}` : position ? ` · ${position}` : ''})
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {activeEditorGroups.map((group) => (
                  <div
                    key={group.key}
                    className="rounded-xl bg-[#0D0D0F] border border-white/[0.08] p-3.5 space-y-2.5"
                  >
                    <div className="text-[11px] font-display font-extrabold tracking-wider text-white uppercase border-b border-white/[0.06] pb-1.5">
                      {group.title}
                    </div>
                    <div className="space-y-2">
                      {group.fields.map((field) => (
                        <label
                          key={field.key}
                          className="flex items-center justify-between gap-2 text-[11px] text-zinc-300"
                        >
                          <span className="truncate">{field.label}</span>
                          <input
                            type="number"
                            min={1}
                            max={99}
                            value={attrDraft[field.key]}
                            onChange={(e) => {
                              const next = Math.max(
                                1,
                                Math.min(99, Math.round(Number(e.target.value) || 1))
                              );
                              setAttrDraft((prev) => ({
                                ...prev,
                                [field.key as AttributeKey]: next,
                              }));
                              setAttrsTouched(true);
                            }}
                            className="w-14 px-2 py-1 rounded bg-[#18181B] border border-white/10 text-right font-mono-num text-xs font-bold text-white"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0D0D0F] border border-white/[0.08] p-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold text-white uppercase tracking-wider">
                    Player Type
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Switch between Outfield Player and Goalkeeper (GK) to display goalkeeper stats publicly.
                  </p>
                </div>
                <div className="inline-flex rounded-lg bg-[#18181B] p-0.5 border border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      if (isEditorGk) handleSwitchPlayerType(false);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      !isEditorGk
                        ? 'bg-white text-[#09090B]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Outfield Player
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isEditorGk) handleSwitchPlayerType(true);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      isEditorGk
                        ? 'bg-teal-400 text-[#09090B]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Goalkeeper (GK)
                  </button>
                </div>
              </div>

              <ImageUploaderField
                label="Player Avatar Image (Optional · defaults to Roblox Avatar)"
                value={avatarUrl}
                helperText="Upload PNG/JPG/WEBP/GIF or paste an https:// URL. Updates everywhere across the site."
                aspectClass="w-14 h-14"
                onChange={setAvatarUrl}
                onUploadImage={onUploadImage}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="ed-pos" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Position (Optional)
                  </label>
                  <select
                    id="ed-pos"
                    value={position}
                    onChange={(e) => {
                      const nextPos = e.target.value as Position | '';
                      setPosition(nextPos);
                      recalibrateAutoStats(ovr, nextPos, posLock, false);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  >
                    <option value="">Unassigned (None)</option>
                    {ALL_POSITIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ed-ovr" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    OVR Rating (1–99)
                  </label>
                  <input
                    id="ed-ovr"
                    type="number"
                    min={1}
                    max={99}
                    value={ovr}
                    onChange={(e) => {
                      const nextOvr = Number(e.target.value) || 0;
                      setOvr(nextOvr);
                      setCardOvr(nextOvr);
                      recalibrateAutoStats(nextOvr, position, posLock, false);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                  />
                </div>

                <div>
                  <label htmlFor="ed-class" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    ROFI Class
                  </label>
                  <select
                    id="ed-class"
                    value={playerClass}
                    onChange={(e) => setPlayerClass(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  >
                    {ROFI_CLASSES.map((c) => (
                      <option key={c} value={c}>
                        Class {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="ed-club" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Club
                  </label>
                  <select
                    id="ed-club"
                    value={clubId}
                    onChange={(e) => setClubId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  >
                    <option value="free-agent">FREE AGENT</option>
                    {clubs.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.division})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ed-role" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Role
                  </label>
                  <select
                    id="ed-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as Player['role'])}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  >
                    <option value="PLAYER">PLAYER</option>
                    <option value="ASSISTANT">ASSISTANT</option>
                    <option value="MANAGER">MANAGER</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ed-wage" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Wage ($ USD)
                  </label>
                  <input
                    id="ed-wage"
                    type="number"
                    min={0}
                    step={5000}
                    value={wage}
                    onChange={(e) => setWage(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { id: 'ed-goals', label: 'Goals', val: goals, set: setGoals },
                  { id: 'ed-assists', label: 'Assists', val: assists, set: setAssists },
                  { id: 'ed-motm', label: 'MOTM', val: motms, set: setMotms },
                  { id: 'ed-cs', label: 'Clean Sheets', val: cleanSheets, set: setCleanSheets },
                  { id: 'ed-mentions', label: 'Mentions', val: mentions, set: setMentions },
                ].map((stat) => (
                  <div key={stat.id}>
                    <label htmlFor={stat.id} className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      {stat.label}
                    </label>
                    <input
                      id={stat.id}
                      type="number"
                      min={0}
                      max={999}
                      value={stat.val}
                      onChange={(e) => stat.set(Number(e.target.value) || 0)}
                      className="w-full px-2.5 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="ed-poslock" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Pos-Lock (auto-adjusts stats)
                  </label>
                  <select
                    id="ed-poslock"
                    value={ALL_POSITIONS.includes(posLock.toUpperCase() as Position) ? posLock.toUpperCase() : 'NONE'}
                    onChange={(e) => {
                      const nextLock = e.target.value;
                      setPosLock(nextLock);
                      const nextPos = nextLock === 'NONE' ? '' : (nextLock as Position);
                      setPosition(nextPos);
                      setCardPosLabel(nextLock === 'NONE' ? '' : nextLock);
                      recalibrateAutoStats(ovr, nextPos, nextLock, true);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  >
                    <option value="NONE">NONE (Flex — based on OVR)</option>
                    {ALL_POSITIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ed-elig" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Eligibility
                  </label>
                  <input
                    id="ed-elig"
                    type="text"
                    value={eligibility}
                    onChange={(e) => setEligibility(e.target.value)}
                    placeholder="ELIGIBLE"
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ed-bio" className="block text-[11px] font-semibold text-zinc-300 mb-1">
                  Player Bio / Scouting Note
                </label>
                <textarea
                  id="ed-bio"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
          )}

          {tab === 'playstyles' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0D0D0F] border border-white/[0.08] p-4 space-y-3">
                <div className="text-xs font-bold text-white">Add PlayStyle</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="ps-name" className="block text-[11px] text-zinc-400 mb-1">
                      PlayStyle Name
                    </label>
                    <input
                      id="ps-name"
                      type="text"
                      value={psName}
                      onChange={(e) => setPsName(e.target.value)}
                      placeholder="e.g. Incisive Pass"
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="ps-tier" className="block text-[11px] text-zinc-400 mb-1">
                      Tier
                    </label>
                    <select
                      id="ps-tier"
                      value={psTier}
                      onChange={(e) => setPsTier(e.target.value as 'Plus+' | 'Base')}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white"
                    >
                      <option value="Plus+">PlayStyle+ (Gold)</option>
                      <option value="Base">Base PlayStyle</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ps-cat" className="block text-[11px] text-zinc-400 mb-1">
                      Category
                    </label>
                    <select
                      id="ps-cat"
                      value={psCategory}
                      onChange={(e) =>
                        setPsCategory(e.target.value as NonNullable<PlayerPlayStyle['category']>)
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white"
                    >
                      <option value="Scoring">Scoring</option>
                      <option value="Passing">Passing</option>
                      <option value="Ball Control">Ball Control</option>
                      <option value="Defending">Defending</option>
                      <option value="Physical">Physical</option>
                      <option value="Goalkeeping">Goalkeeping</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={psNote}
                    onChange={(e) => setPsNote(e.target.value)}
                    placeholder="Optional note (e.g. Signature curved shots)"
                    aria-label="PlayStyle note"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddPlayStyle()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add PlayStyle</span>
                  </button>
                </div>

                <div className="pt-2.5 border-t border-white/[0.06] space-y-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Official ROFI PlayStyles ({psTier})
                  </div>
                  <div className="space-y-3">
                    {PLAYSTYLE_GROUPS.map((groupLabel) => {
                      const items = PLAYSTYLE_CATALOG.filter((p) => p.groupLabel === groupLabel);
                      return (
                        <div key={groupLabel} className="space-y-1.5">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500">
                            {groupLabel}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {items.map((preset) => {
                              const alreadyAdded = playStyles.some(
                                (ps) =>
                                  ps.name.toLowerCase() === preset.name.toLowerCase() &&
                                  ps.tier === psTier
                              );
                              return (
                                <button
                                  key={preset.name}
                                  type="button"
                                  disabled={alreadyAdded}
                                  title={preset.description}
                                  onClick={() => handleAddPlayStyle(preset.name, preset.category)}
                                  className={`inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                                    alreadyAdded
                                      ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300 opacity-75 cursor-default'
                                      : psTier === 'Plus+'
                                      ? 'bg-[#18181B] hover:bg-amber-500/15 border-white/10 hover:border-amber-400/45 text-zinc-100'
                                      : 'bg-[#18181B] hover:bg-[#27272A] border-white/10 hover:border-white/30 text-zinc-200'
                                  }`}
                                >
                                  <PlayStyleDiamond
                                    name={preset.name}
                                    tier={psTier}
                                    category={preset.category}
                                    size="xs"
                                    animated={false}
                                  />
                                  <span>{preset.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-white">
                  Assigned PlayStyles ({playStyles.length})
                </div>
                {playStyles.length === 0 ? (
                  <div className="rounded-xl bg-[#0D0D0F] border border-white/[0.06] p-4 text-xs text-zinc-400">
                    No PlayStyles added yet. Pick any official PlayStyle above or enter a custom one.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {playStyles.map((ps) => {
                      const desc = getPlayStyleDescription(ps.name, ps.note);
                      return (
                        <div
                          key={ps.id}
                          className={`rounded-xl p-3 border flex items-start justify-between gap-2.5 transition-colors ${
                            ps.tier === 'Plus+'
                              ? 'bg-gradient-to-br from-amber-500/15 to-[#0D0D0F] border-amber-400/40'
                              : 'bg-[#0D0D0F] border-white/10'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <PlayStyleDiamond
                              name={ps.name}
                              tier={ps.tier}
                              category={ps.category}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-white truncate">
                                  {ps.name}
                                </span>
                                <span
                                  className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                                    ps.tier === 'Plus+'
                                      ? 'bg-amber-400 text-[#09090B]'
                                      : 'bg-[#27272A] text-zinc-200'
                                  }`}
                                >
                                  {ps.tier === 'Plus+' ? 'PS+' : 'PS'}
                                </span>
                              </div>
                              {desc && (
                                <p className="text-[10px] text-zinc-400 leading-snug mt-1">
                                  {desc}
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePlayStyle(ps.id)}
                            aria-label={`Remove PlayStyle ${ps.name}`}
                            className="text-zinc-400 hover:text-rose-400 p-1 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'cards' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0D0D0F] border border-white/[0.08] p-4 space-y-3">
                <div className="text-xs font-bold text-white">Add Custom Card</div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <div className="sm:col-span-2">
                    <label htmlFor="card-title" className="block text-[11px] text-zinc-400 mb-1">
                      Card Title
                    </label>
                    <input
                      id="card-title"
                      type="text"
                      value={cardTitle}
                      onChange={(e) => setCardTitle(e.target.value)}
                      placeholder="e.g. TOTW 1, Season 11"
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="card-edition" className="block text-[11px] text-zinc-400 mb-1">
                      Edition Theme
                    </label>
                    <select
                      id="card-edition"
                      value={cardEdition}
                      onChange={(e) => setCardEdition(e.target.value as CardTheme)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white"
                    >
                      {CARD_EDITIONS.map((ed) => (
                        <option key={ed.value} value={ed.value}>
                          {ed.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="card-ovr" className="block text-[11px] text-zinc-400 mb-1">
                      Card OVR
                    </label>
                    <input
                      id="card-ovr"
                      type="number"
                      min={1}
                      max={99}
                      value={cardOvr}
                      onChange={(e) => setCardOvr(Number(e.target.value) || 0)}
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="card-pos" className="block text-[11px] text-zinc-400 mb-1">
                      Card Position (Optional)
                    </label>
                    <input
                      id="card-pos"
                      type="text"
                      maxLength={8}
                      value={cardPosLabel}
                      onChange={(e) => setCardPosLabel(e.target.value)}
                      placeholder="Leave empty for none"
                      className="w-full px-3 py-2 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <ImageUploaderField
                      label="Card Image (Optional · defaults to Avatar)"
                      value={cardImageUrl}
                      aspectClass="w-12 h-12"
                      onChange={setCardImageUrl}
                      onUploadImage={onUploadImage}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[
                    { id: 'c-pac', label: editorCardLabels.pac, val: cardPac, set: setCardPac },
                    { id: 'c-sho', label: editorCardLabels.sho, val: cardSho, set: setCardSho },
                    { id: 'c-pas', label: editorCardLabels.pas, val: cardPas, set: setCardPas },
                    { id: 'c-dri', label: editorCardLabels.dri, val: cardDri, set: setCardDri },
                    { id: 'c-def', label: editorCardLabels.def, val: cardDef, set: setCardDef },
                    { id: 'c-phy', label: editorCardLabels.phy, val: cardPhy, set: setCardPhy },
                  ].map((st) => (
                    <div key={st.id}>
                      <label htmlFor={st.id} className="block text-[10px] font-bold text-zinc-400 mb-1">
                        {st.label}
                      </label>
                      <input
                        id={st.id}
                        type="number"
                        min={1}
                        max={99}
                        value={st.val}
                        onChange={(e) => st.set(Number(e.target.value) || 0)}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#18181B] border border-white/10 text-xs text-white font-mono-num"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddCard}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Card to Player</span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-white">Player Cards ({cards.length})</div>
                {cards.length === 0 ? (
                  <div className="rounded-xl bg-[#0D0D0F] border border-white/[0.06] p-4 text-xs text-zinc-400">
                    No custom cards added yet. Add one above to display it on {player.username}&apos;s profile.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {cards.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl bg-[#0D0D0F] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {c.ovr} OVR · {c.title} {c.positionLabel ? `(${c.positionLabel})` : ''}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-mono-num">
                            {(() => {
                              const cl = getCardStatLabels(
                                isEditorGk || (c.positionLabel?.toUpperCase() ?? '') === 'GK'
                              );
                              return `${c.edition.toUpperCase()} · ${cl.pac} ${c.pac} ${cl.sho} ${c.sho} ${cl.pas} ${c.pas} ${cl.dri} ${c.dri} ${cl.def} ${c.def} ${cl.phy} ${c.phy}`;
                            })()}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCard(c.id)}
                          aria-label={`Remove card ${c.title}`}
                          className="text-zinc-400 hover:text-rose-400 p-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-white hover:bg-zinc-200 disabled:opacity-60 text-xs font-bold text-[#09090B] cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};
