import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarHeart,
  Check,
  Cpu,
  Database,
  ExternalLink,
  Gamepad2,
  Gift,
  HeartHandshake,
  HeartPulse,
  KeyRound,
  Lock,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  User,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  Flames,
  FlatAvatarGlyph,
  IconButton,
  useToast,
} from '../ui';
import { MEMBER_ORDER, MOOD_TAGS } from '../../data/mockData';
import { GIVING_CATEGORIES } from '../../data/givingsCatalog';
import { CUSTOM_CATEGORY_SWATCHES, EVENT_CATEGORY_LIST, formatEventLocation } from '../../data/storyCategories';
import { DISPUTE_REASONS, DISPUTE_REASON_META_MAP, DISPUTE_STATUS_META } from '../../data/fightclub';
import { getEmotionalOption, getNeedOption } from '../../data/moodAxes';
import { getCoupleStatusLabel } from '../../data/coupleStatus';
import {
  capacityForMode,
  deleteSpaceById,
  loadAllSpaceContent,
  loadSpaces,
  saveAllSpaceContent,
  saveSpaces,
  type SpaceContentSnapshot,
} from '../../store/spacesStore';
import {
  adminResetUserPassword,
  deleteUserAccount,
  ensureUsersSeeded,
  loadUserAccounts,
  registerUserAccount,
  saveUserAccounts,
  type UserAuthAccount,
} from '../../lib/userAuth';
import { loadBookings, saveBookings } from '../../store/partnersStore';
import { logAdminEvent } from '../../lib/adminAuth';
import { cx, todayISO, uid } from '../../lib/utils';
import { AdminGeneratedData } from './AdminGeneratedData';
import { AdminActionButton, AdminPageHeader } from './AdminPrimitives';
import type {
  AppState,
  Dispute,
  DisputeReason,
  DisputeStatus,
  EventCategory,
  GivingCategory,
  MemberId,
  Mission,
  MoodEntry,
  MoodTag,
  PartnerBooking,
  PlannedEvent,
  Rhythm777,
  SpaceRecord,
  StoryEvent,
} from '../../types';

type DataOrigin = 'user' | 'generated';
type FeatureGroup = 'socle' | 'cockpit' | 'moments' | 'jeux' | 'coach' | 'offrir';

type TableKey =
  | 'users'
  | 'spaces'
  | 'members'
  | 'moods'
  | 'events'
  | 'custom_categories'
  | 'planned_events'
  | 'truth_dare_challenges'
  | 'quiz_questions'
  | 'disputes'
  | 'offered_coupons'
  | 'missions'
  | 'bookings';

interface FeatureNavItem {
  id: FeatureGroup;
  label: string;
  icon: LucideIcon;
  tables: TableKey[];
}

const FEATURE_GROUPS: FeatureNavItem[] = [
  { id: 'socle', label: 'Socle & Comptes', icon: Users, tables: ['users', 'spaces', 'members'] },
  { id: 'cockpit', label: 'Cockpit', icon: HeartPulse, tables: ['moods'] },
  { id: 'moments', label: 'Moments', icon: CalendarHeart, tables: ['events', 'custom_categories', 'planned_events'] },
  { id: 'jeux', label: 'Douceur', icon: Gamepad2, tables: ['truth_dare_challenges', 'quiz_questions'] },
  { id: 'coach', label: 'Coach', icon: HeartHandshake, tables: ['disputes'] },
  { id: 'offrir', label: 'Offrir', icon: Gift, tables: ['offered_coupons', 'missions', 'bookings'] },
];

interface SafetySnapshot {
  capturedAt: string;
  state: AppState;
  users: UserAuthAccount[];
  spaces: SpaceRecord[];
  spaceData: Record<string, SpaceContentSnapshot>;
  bookings: PartnerBooking[];
}

interface PendingConfirm {
  title: string;
  detail: string;
  onConfirm: () => void;
}

export function AdminDatabase() {
  const { state, update, enterSpace } = useApp();
  const toast = useToast();

  const [origin, setOrigin] = useState<DataOrigin>('user');
  const [feature, setFeature] = useState<FeatureGroup>('socle');
  const [table, setTable] = useState<TableKey>('users');
  const [query, setQuery] = useState('');

  // Mécanisme de sécurité : Lecture seule par défaut + snapshot automatique avant déverrouillage
  const [writeUnlocked, setWriteUnlocked] = useState(false);
  const [snapshot, setSnapshot] = useState<SafetySnapshot | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  // Collections globales
  const [users, setUsers] = useState<UserAuthAccount[]>([]);
  const [spaces, setSpaces] = useState<SpaceRecord[]>(loadSpaces);
  const [spaceDataMap, setSpaceDataMap] = useState(loadAllSpaceContent);
  const [bookings, setBookings] = useState<PartnerBooking[]>(loadBookings);

  // États d'édition contrôlée
  const [addingRow, setAddingRow] = useState(false);
  const [resetPwdUserId, setResetPwdUserId] = useState<string | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState('');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userDraft, setUserDraft] = useState<{ name: string; email: string } | null>(null);

  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    name: '',
    emoji: 'leaf',
    spaceId: state.spaceId,
    memberId: 'alex' as MemberId,
  });
  const [newMood, setNewMood] = useState<MoodEntry>({
    date: todayISO(),
    memberId: 'alex',
    personal: 15,
    relation: 16,
    tag: 'Complice',
  });
  const [newEvent, setNewEvent] = useState<Omit<StoryEvent, 'id'>>({
    title: '',
    date: todayISO(),
    category: 'Petit bonheur',
    description: '',
    location: { place: '', city: '', country: '' },
  });
  const [newCategory, setNewCategory] = useState({ name: '', color: CUSTOM_CATEGORY_SWATCHES[0] });
  const [newPlanned, setNewPlanned] = useState<Omit<PlannedEvent, 'id'>>({
    title: '',
    rhythm: '7d',
    date: todayISO(),
    location: '',
    notes: '',
    organizerId: 'alex',
    status: 'planned',
    createdAt: todayISO(),
  });
  const [newMission, setNewMission] = useState<Omit<Mission, 'id'>>({
    giverId: 'alex',
    targetId: 'sam',
    category: 'express',
    text: '',
    status: 'accepted',
    acceptedAt: todayISO(),
  });
  const [newDispute, setNewDispute] = useState<Omit<Dispute, 'id'>>({
    date: todayISO(),
    location: '',
    reason: 'Communication',
    tension: 2,
    description: '',
    createdBy: 'alex',
    status: 'draft_1',
    understanding: '',
    actions: [],
  });

  const refreshGlobal = () => {
    setUsers(loadUserAccounts());
    setSpaces(loadSpaces());
    setSpaceDataMap(loadAllSpaceContent());
    setBookings(loadBookings());
  };

  useEffect(() => {
    void ensureUsersSeeded().then(refreshGlobal);
    window.addEventListener('lovandup:users-updated', refreshGlobal);
    window.addEventListener('lovandup:partners-updated', refreshGlobal);
    return () => {
      window.removeEventListener('lovandup:users-updated', refreshGlobal);
      window.removeEventListener('lovandup:partners-updated', refreshGlobal);
    };
  }, []);

  const selectFeature = (fg: FeatureGroup) => {
    setFeature(fg);
    const found = FEATURE_GROUPS.find((g) => g.id === fg);
    if (found && !found.tables.includes(table)) {
      setTable(found.tables[0]);
    }
    setAddingRow(false);
  };

  // ── Verrou de sécurité écriture ──
  const toggleWriteLock = () => {
    if (!writeUnlocked) {
      const snap: SafetySnapshot = {
        capturedAt: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        state: structuredClone(state),
        users: structuredClone(loadUserAccounts()),
        spaces: structuredClone(loadSpaces()),
        spaceData: structuredClone(loadAllSpaceContent()),
        bookings: structuredClone(loadBookings()),
      };
      setSnapshot(snap);
      setWriteUnlocked(true);
      logAdminEvent('Sécurité BDD', `Mode écriture déverrouillé (snapshot créé à ${snap.capturedAt})`, 'warning');
      toast('Écriture déverrouillée — point de restauration automatique créé', 'warning');
    } else {
      setWriteUnlocked(false);
      setAddingRow(false);
      setEditingUserId(null);
      setResetPwdUserId(null);
      logAdminEvent('Sécurité BDD', 'Mode lecture seule réactivé');
      toast('Mode lecture seule réactivé', 'success');
    }
  };

  const restoreSnapshot = () => {
    if (!snapshot) return;
    setPendingConfirm({
      title: 'Restaurer le point de sécurité ?',
      detail: `Toutes les modifications effectuées depuis ${snapshot.capturedAt} sur les données utilisateurs seront annulées.`,
      onConfirm: () => {
        saveUserAccounts(snapshot.users);
        saveSpaces(snapshot.spaces);
        saveAllSpaceContent(snapshot.spaceData);
        saveBookings(snapshot.bookings);
        update(() => snapshot.state);
        refreshGlobal();
        setWriteUnlocked(false);
        setAddingRow(false);
        logAdminEvent('Restauration snapshot BDD', `État utilisateur restauré au snapshot de ${snapshot.capturedAt}`, 'warning');
        toast('Données utilisateurs restaurées avec succès', 'success');
      },
    });
  };

  const guardWrite = (): boolean => {
    if (!writeUnlocked) {
      toast('Mode lecture seule actif : déverrouille l’écriture pour modifier la base.', 'warning');
      return false;
    }
    return true;
  };

  const askDelete = (title: string, detail: string, onConfirm: () => void) => {
    if (!guardWrite()) return;
    setPendingConfirm({ title, detail, onConfirm });
  };

  // ── Compteurs par table utilisateur ──
  const tableMeta: Record<TableKey, { label: string; count: number; storageKey: string }> = {
    users: { label: 'Comptes', count: users.length, storageKey: 'lovandup_users' },
    spaces: { label: 'Espaces', count: spaces.length, storageKey: 'lovandup_spaces' },
    members: { label: 'Membres actifs', count: MEMBER_ORDER.length, storageKey: 'state.members' },
    moods: { label: 'Pouls du jour (5 axes)', count: state.moods.length, storageKey: 'state.moods' },
    events: { label: 'Souvenirs Storyline', count: state.events.length, storageKey: 'state.events' },
    custom_categories: {
      label: 'Catégories perso',
      count: (state.customEventCategories ?? []).length,
      storageKey: 'state.customEventCategories',
    },
    planned_events: { label: 'Planning 7-7-7', count: state.plannedEvents.length, storageKey: 'state.plannedEvents' },
    truth_dare_challenges: {
      label: 'Demandes Douceur',
      count: (state.truthDareChallenges ?? []).length,
      storageKey: 'state.truthDareChallenges',
    },
    quiz_questions: { label: 'Quiz du jour', count: state.quizQuestions.length, storageKey: 'state.quizQuestions' },
    disputes: { label: 'Tensions Coach', count: state.disputes.length, storageKey: 'state.disputes' },
    offered_coupons: {
      label: 'Coupons Offrir',
      count: (state.offeredCoupons ?? []).length,
      storageKey: 'state.offeredCoupons',
    },
    missions: { label: 'Missions Givings', count: state.missions.length, storageKey: 'state.missions' },
    bookings: { label: 'Réservations clients', count: bookings.length, storageKey: 'lovandup_partner_bookings' },
  };

  const currentFeatureObj = FEATURE_GROUPS.find((g) => g.id === feature) ?? FEATURE_GROUPS[0];
  const q = query.trim().toLowerCase();

  // ── Filtres ──
  const filteredUsers = useMemo(
    () => users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.spaceId.toLowerCase().includes(q)),
    [users, q],
  );
  const filteredSpaces = useMemo(
    () => spaces.filter((s) => !q || s.inviteCode.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || Object.values(s.members).some((m) => m.name.toLowerCase().includes(q))),
    [spaces, q],
  );
  const filteredMoods = useMemo(
    () =>
      state.moods
        .map((m, idx) => ({ m, idx }))
        .filter(({ m }) => !q || m.date.includes(q) || (state.members[m.memberId]?.name ?? '').toLowerCase().includes(q) || (m.tag ?? '').toLowerCase().includes(q))
        .sort((a, b) => b.m.date.localeCompare(a.m.date)),
    [state.moods, state.members, q],
  );
  const filteredEvents = useMemo(
    () =>
      [...state.events]
        .filter((e) => !q || e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || formatEventLocation(e.location).toLowerCase().includes(q))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.events, q],
  );
  const filteredCustomCats = useMemo(
    () => (state.customEventCategories ?? []).filter((c) => !q || c.name.toLowerCase().includes(q)),
    [state.customEventCategories, q],
  );
  const filteredPlanned = useMemo(
    () =>
      [...state.plannedEvents]
        .filter((p) => !q || p.title.toLowerCase().includes(q) || (p.location ?? '').toLowerCase().includes(q) || p.rhythm.includes(q))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.plannedEvents, q],
  );
  const filteredChallenges = useMemo(
    () =>
      [...(state.truthDareChallenges ?? [])]
        .filter((c) => !q || c.prompt.toLowerCase().includes(q) || c.status.includes(q) || c.type.includes(q))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.truthDareChallenges, q],
  );
  const filteredOfferedCoupons = useMemo(
    () =>
      [...(state.offeredCoupons ?? [])]
        .filter((c) => !q || c.title.toLowerCase().includes(q) || c.category.includes(q) || c.status.includes(q))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.offeredCoupons, q],
  );
  const filteredQuizzes = useMemo(
    () =>
      [...state.quizQuestions]
        .filter((qq) => !q || qq.question.toLowerCase().includes(q) || (state.members[qq.authorId]?.name ?? '').toLowerCase().includes(q))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.quizQuestions, state.members, q],
  );
  const filteredDisputes = useMemo(
    () =>
      [...state.disputes]
        .filter(
          (d) =>
            !q ||
            d.reason.toLowerCase().includes(q) ||
            d.description.toLowerCase().includes(q) ||
            (d.location ?? '').toLowerCase().includes(q) ||
            d.status.toLowerCase().includes(q),
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.disputes, q],
  );
  const filteredMissions = useMemo(
    () =>
      [...state.missions]
        .filter((m) => !q || m.text.toLowerCase().includes(q) || m.category.toLowerCase().includes(q) || m.status.toLowerCase().includes(q))
        .sort((a, b) => b.acceptedAt.localeCompare(a.acceptedAt)),
    [state.missions, q],
  );
  const filteredBookings = useMemo(
    () =>
      [...bookings]
        .filter((b) => !q || b.offerTitle.toLowerCase().includes(q) || b.customerName.toLowerCase().includes(q) || b.status.toLowerCase().includes(q))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [bookings, q],
  );

  // ── Actions d'écriture sécurisées ──
  const handleCreateUser = async () => {
    if (!guardWrite()) return;
    if (!newUser.email.trim() || !newUser.password.trim() || !newUser.name.trim()) return;
    const res = await registerUserAccount({
      email: newUser.email,
      password: newUser.password,
      name: newUser.name,
      emoji: newUser.emoji,
      spaceId: newUser.spaceId || state.spaceId,
      memberId: newUser.memberId,
    });
    if (!res.ok) {
      toast(res.error, 'warning');
      return;
    }
    logAdminEvent('Création compte utilisateur', `${res.account.name} (${res.account.email})`);
    setNewUser({ email: '', password: '', name: '', emoji: 'leaf', spaceId: state.spaceId, memberId: 'alex' });
    setAddingRow(false);
    refreshGlobal();
    toast('Compte créé', 'success');
  };

  const handleSaveUserEdit = (userId: string) => {
    if (!guardWrite() || !userDraft || !userDraft.name.trim() || !userDraft.email.trim()) return;
    const next = users.map((u) =>
      u.id === userId ? { ...u, name: userDraft.name.trim(), email: userDraft.email.trim().toLowerCase() } : u,
    );
    saveUserAccounts(next);
    logAdminEvent('Modification compte', `${userDraft.name} (${userDraft.email})`);
    setEditingUserId(null);
    setUserDraft(null);
    refreshGlobal();
    toast('Compte mis à jour', 'success');
  };

  const handleResetPassword = async (userId: string) => {
    if (!guardWrite()) return;
    const ok = await adminResetUserPassword(userId, resetPwdValue);
    if (!ok) {
      toast('Impossible de réinitialiser le mot de passe (min 4 car.)', 'warning');
      return;
    }
    logAdminEvent('Reset mot de passe', `Utilisateur ${userId}`, 'warning');
    setResetPwdUserId(null);
    setResetPwdValue('');
    toast('Mot de passe réinitialisé', 'success');
  };

  const addMoodRow = () => {
    if (!guardWrite()) return;
    update((s) => ({
      ...s,
      moods: [...s.moods.filter((m) => !(m.date === newMood.date && m.memberId === newMood.memberId)), newMood],
    }));
    logAdminEvent('Ajout pouls', `${newMood.date} (${state.members[newMood.memberId].name})`);
    setAddingRow(false);
    toast('Entrée Pouls ajoutée', 'success');
  };

  const addEventRow = () => {
    if (!guardWrite() || !newEvent.title.trim()) return;
    const hasLoc = Boolean(newEvent.location?.place?.trim() || newEvent.location?.city?.trim() || newEvent.location?.country?.trim());
    update((s) => ({
      ...s,
      events: [
        ...s.events,
        {
          id: uid(),
          title: newEvent.title.trim(),
          date: newEvent.date,
          category: newEvent.category,
          description: newEvent.description.trim(),
          location: hasLoc
            ? {
                place: newEvent.location?.place?.trim() || undefined,
                city: newEvent.location?.city?.trim() || undefined,
                country: newEvent.location?.country?.trim() || undefined,
              }
            : undefined,
        },
      ],
    }));
    logAdminEvent('Ajout souvenir', newEvent.title.trim());
    setNewEvent({ title: '', date: todayISO(), category: 'Petit bonheur', description: '', location: { place: '', city: '', country: '' } });
    setAddingRow(false);
    toast('Souvenir ajouté', 'success');
  };

  const addCustomCategoryRow = () => {
    if (!guardWrite() || !newCategory.name.trim()) return;
    update((s) => ({
      ...s,
      customEventCategories: [...(s.customEventCategories ?? []), { name: newCategory.name.trim(), color: newCategory.color }],
    }));
    logAdminEvent('Ajout catégorie perso', newCategory.name.trim());
    setNewCategory({ name: '', color: CUSTOM_CATEGORY_SWATCHES[0] });
    setAddingRow(false);
    toast('Catégorie personnalisée ajoutée', 'success');
  };

  const addPlannedRow = () => {
    if (!guardWrite() || !newPlanned.title.trim()) return;
    update((s) => ({
      ...s,
      plannedEvents: [
        {
          ...newPlanned,
          id: `plan-${uid()}`,
          title: newPlanned.title.trim(),
          location: newPlanned.location?.trim() || undefined,
          notes: newPlanned.notes?.trim() || undefined,
        },
        ...s.plannedEvents,
      ],
    }));
    logAdminEvent('Ajout moment 7-7-7', `${newPlanned.title.trim()} (${newPlanned.rhythm})`);
    setNewPlanned({
      title: '',
      rhythm: '7d',
      date: todayISO(),
      location: '',
      notes: '',
      organizerId: 'alex',
      status: 'planned',
      createdAt: todayISO(),
    });
    setAddingRow(false);
    toast('Moment 7-7-7 ajouté', 'success');
  };

  const addDisputeRow = () => {
    if (!guardWrite() || !newDispute.description.trim()) return;
    update((s) => ({
      ...s,
      disputes: [
        ...s.disputes,
        {
          ...newDispute,
          id: uid(),
          location: newDispute.location?.trim() || undefined,
          description: newDispute.description.trim(),
        },
      ],
    }));
    logAdminEvent('Ajout tension FightClub', `${newDispute.reason} (${newDispute.status})`);
    setNewDispute({
      date: todayISO(),
      location: '',
      reason: 'Communication',
      tension: 2,
      description: '',
      createdBy: 'alex',
      status: 'draft_1',
      understanding: '',
      actions: [],
    });
    setAddingRow(false);
    toast('Tension ajoutée', 'success');
  };

  const addMissionRow = () => {
    if (!guardWrite() || !newMission.text.trim()) return;
    update((s) => ({
      ...s,
      missions: [...s.missions, { ...newMission, id: uid(), text: newMission.text.trim() }],
    }));
    logAdminEvent('Ajout mission Givings', newMission.text.trim().slice(0, 50));
    setNewMission({ giverId: 'alex', targetId: 'sam', category: 'express', text: '', status: 'accepted', acceptedAt: todayISO() });
    setAddingRow(false);
    toast('Mission ajoutée', 'success');
  };

  const canAddInCurrentTable = ['users', 'moods', 'events', 'custom_categories', 'planned_events', 'disputes', 'missions'].includes(table);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Explorateur & CRUD sécurisé"
        title="Bases de données par fonctionnalité"
        description="Édition contrôlée par verrou d’écriture et point de restauration instantané."
        actions={
          <AdminActionButton variant="secondary" onClick={refreshGlobal} icon={<RefreshCw size={13} />}>
            Actualiser
          </AdminActionButton>
        }
      />

      {/* Séparateur principal : Données utilisateurs vs Données générées par l'app */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setOrigin('user')}
          className={cx(
            'tap flex items-start gap-3 rounded-card border p-3.5 text-left transition-all',
            origin === 'user'
              ? 'border-primary bg-primary text-white shadow-lift'
              : 'border-line bg-surface text-ink hover:border-primary/40',
          )}
        >
          <span
            className={cx(
              'grid h-9 w-9 shrink-0 place-items-center rounded-control',
              origin === 'user' ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary',
            )}
          >
            <Database size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Données saisies par les utilisateurs</p>
            <p className={cx('mt-0.5 text-[11px]', origin === 'user' ? 'text-white/80' : 'text-muted')}>
              Comptes, espaces, pouls 5 axes, souvenirs, 7-7-7, quiz, tensions, missions
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setOrigin('generated')}
          className={cx(
            'tap flex items-start gap-3 rounded-card border p-3.5 text-left transition-all',
            origin === 'generated'
              ? 'border-ink bg-ink text-on-ink shadow-lift'
              : 'border-line bg-surface text-ink hover:border-ink/40',
          )}
        >
          <span
            className={cx(
              'grid h-9 w-9 shrink-0 place-items-center rounded-control',
              origin === 'generated' ? 'bg-white/15 text-white' : 'bg-track text-ink',
            )}
          >
            <Cpu size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Données générées par l’application</p>
            <p className={cx('mt-0.5 text-[11px]', origin === 'generated' ? 'text-on-ink/80' : 'text-muted')}>
              Vitalité calculée, classements Quiz, stats Coach, référentiels, stockage &amp; audit
            </p>
          </div>
        </button>
      </div>

      {/* Barre de recherche globale */}
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          className="input py-2.5 pl-10 text-sm"
          placeholder={
            origin === 'user'
              ? `Rechercher dans « ${tableMeta[table].label} »…`
              : 'Filtrer les données générées & clés système…'
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {/* ═══════════════════════ VUE 2 : DONNÉES GÉNÉRÉES PAR L'APP ═══════════════════════ */}
      {origin === 'generated' ? (
        <AdminGeneratedData query={query} />
      ) : (
        /* ═══════════════════════ VUE 1 : DONNÉES UTILISATEURS ═══════════════════════ */
        <div className="space-y-4">
          {/* Bandeau Mécanisme de sécurité anti-altération */}
          <div
            className={cx(
              'flex flex-wrap items-center justify-between gap-3 rounded-card border px-4 py-3 text-xs',
              writeUnlocked
                ? 'border-accent bg-accent/15 text-ink'
                : 'border-success/30 bg-success/10 text-ink',
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {writeUnlocked ? (
                <ShieldAlert size={18} className="shrink-0 text-primary" />
              ) : (
                <ShieldCheck size={18} className="shrink-0 text-success" />
              )}
              <div className="min-w-0">
                <p className="font-bold">
                  {writeUnlocked
                    ? 'Mode écriture déverrouillé — prudence requise'
                    : 'Protection écriture active (Lecture seule)'}
                </p>
                <p className="text-[11px] text-muted">
                  {writeUnlocked && snapshot
                    ? `Snapshot de sécurité créé à ${snapshot.capturedAt}. Toutes les actions sont journalisées.`
                    : 'Les données utilisateurs sont protégées contre toute altération accidentelle.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {writeUnlocked && snapshot && (
                <Button variant="ghost" size="sm" onClick={restoreSnapshot} icon={<RotateCcw size={13} />}>
                  Restaurer ({snapshot.capturedAt})
                </Button>
              )}
              <Button
                variant={writeUnlocked ? 'primary' : 'ghost'}
                size="sm"
                onClick={toggleWriteLock}
                icon={writeUnlocked ? <Lock size={13} /> : <Unlock size={13} />}
              >
                {writeUnlocked ? 'Verrouiller' : 'Déverrouiller l’écriture'}
              </Button>
            </div>
          </div>

          {/* Modale inline de confirmation explicite avant toute suppression / restauration */}
          {pendingConfirm && (
            <Card className="animate-fade-up space-y-3 border-primary bg-primary/5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink">{pendingConfirm.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{pendingConfirm.detail}</p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setPendingConfirm(null)}>
                  Annuler
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    const fn = pendingConfirm.onConfirm;
                    setPendingConfirm(null);
                    fn();
                  }}
                >
                  Confirmer l’action
                </Button>
              </div>
            </Card>
          )}

          {/* Navigation par fonctionnalité */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {FEATURE_GROUPS.map(({ id, label, icon: Icon, tables }) => {
              const totalInFeature = tables.reduce((sum, tk) => sum + tableMeta[tk].count, 0);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectFeature(id)}
                  className={cx(
                    'tap inline-flex shrink-0 items-center gap-1.5 rounded-control border px-3 py-1.5 text-xs font-semibold transition-colors',
                    feature === id
                      ? 'border-primary bg-primary text-white'
                      : 'border-line bg-surface text-muted hover:text-ink',
                  )}
                >
                  <Icon size={13} /> {label}
                  <span
                    className={cx(
                      'rounded-pill px-1.5 py-0.5 font-mono text-[10px]',
                      feature === id ? 'bg-white/20 text-white' : 'bg-paper text-muted',
                    )}
                  >
                    {totalInFeature}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sous-tables de la fonctionnalité sélectionnée + bouton Ajouter */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {currentFeatureObj.tables.map((tk) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => {
                    setTable(tk);
                    setAddingRow(false);
                  }}
                  className={cx(
                    'tap inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-semibold',
                    table === tk ? 'bg-ink text-on-ink' : 'bg-paper text-muted hover:text-ink',
                  )}
                >
                  {tableMeta[tk].label}
                  <span className="font-mono text-[10px] opacity-80">({tableMeta[tk].count})</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden font-mono text-[10px] text-muted sm:inline">{tableMeta[table].storageKey}</span>
              {canAddInCurrentTable && (
                <Button
                  size="sm"
                  variant={addingRow ? 'ghost' : 'primary'}
                  disabled={!writeUnlocked}
                  onClick={() => setAddingRow((v) => !v)}
                  icon={addingRow ? <X size={13} /> : <Plus size={13} />}
                >
                  {addingRow ? 'Fermer' : 'Ajouter'}
                </Button>
              )}
            </div>
          </div>

          {/* ───────── TABLE : COMPTES UTILISATEURS ───────── */}
          {table === 'users' && (
            <div className="space-y-3">
              {addingRow && writeUnlocked && (
                <Card className="space-y-3 border-primary/40">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Nouveau compte utilisateur</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input className="input py-2 text-xs" placeholder="Prénom *" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
                    <input className="input py-2 text-xs" type="email" placeholder="Email *" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
                    <input className="input py-2 text-xs" type="password" placeholder="Mot de passe *" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
                    <select className="input py-2 text-xs" value={newUser.spaceId} onChange={(e) => setNewUser({ ...newUser, spaceId: e.target.value })}>
                      {spaces.map((s) => (
                        <option key={s.id} value={s.id}>
                          Espace {s.inviteCode} ({s.mode})
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button size="sm" onClick={() => void handleCreateUser()} disabled={!newUser.name.trim() || !newUser.email.trim() || newUser.password.length < 4}>
                    Créer le compte
                  </Button>
                </Card>
              )}

              {filteredUsers.length === 0 ? (
                <EmptyState icon={<User size={22} />} title="Aucun compte trouvé" />
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {filteredUsers.map((u) => {
                    const isEditing = editingUserId === u.id && userDraft;
                    const isResetting = resetPwdUserId === u.id;
                    return (
                      <div key={u.id} className="space-y-2 p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar emoji={u.emoji} color="#2C4A3E" size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{u.name}</p>
                              <p className="truncate font-mono text-[11px] text-muted">
                                {u.email} · {u.spaceId} ({u.memberId})
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <IconButton
                              label="Modifier"
                              size="sm"
                              disabled={!writeUnlocked}
                              onClick={() => {
                                setEditingUserId(u.id);
                                setUserDraft({ name: u.name, email: u.email });
                              }}
                            >
                              <Pencil size={13} />
                            </IconButton>
                            <IconButton
                              label="Réinitialiser mot de passe"
                              size="sm"
                              disabled={!writeUnlocked}
                              onClick={() => {
                                setResetPwdUserId(isResetting ? null : u.id);
                                setResetPwdValue('');
                              }}
                            >
                              <KeyRound size={13} />
                            </IconButton>
                            <IconButton
                              label="Supprimer le compte"
                              size="sm"
                              disabled={!writeUnlocked}
                              onClick={() =>
                                askDelete('Supprimer ce compte ?', `${u.name} (${u.email}) sera supprimé définitivement.`, () => {
                                  deleteUserAccount(u.id);
                                  logAdminEvent('Suppression compte', `${u.name} (${u.email})`, 'warning');
                                  refreshGlobal();
                                  toast('Compte supprimé');
                                })
                              }
                            >
                              <Trash2 size={13} />
                            </IconButton>
                          </div>
                        </div>

                        {isEditing && writeUnlocked && (
                          <div className="flex flex-wrap items-center gap-2 rounded-control bg-paper p-2">
                            <input className="input flex-1 py-1.5 text-xs" value={userDraft.name} onChange={(e) => setUserDraft({ ...userDraft, name: e.target.value })} />
                            <input className="input flex-1 py-1.5 text-xs" value={userDraft.email} onChange={(e) => setUserDraft({ ...userDraft, email: e.target.value })} />
                            <Button size="sm" onClick={() => handleSaveUserEdit(u.id)} icon={<Check size={12} />}>
                              OK
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setEditingUserId(null)}>
                              Annuler
                            </Button>
                          </div>
                        )}

                        {isResetting && writeUnlocked && (
                          <div className="flex items-center gap-2 rounded-control bg-paper p-2">
                            <input
                              type="password"
                              className="input flex-1 py-1.5 text-xs"
                              placeholder="Nouveau mot de passe (min 4 car.)"
                              value={resetPwdValue}
                              onChange={(e) => setResetPwdValue(e.target.value)}
                            />
                            <Button size="sm" disabled={resetPwdValue.length < 4} onClick={() => void handleResetPassword(u.id)}>
                              Appliquer
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ───────── TABLE : ESPACES ───────── */}
          {table === 'spaces' && (
            <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {filteredSpaces.map((sp) => {
                const isActive = sp.id === state.spaceId;
                const snap = spaceDataMap[sp.id];
                const cap = capacityForMode(sp.mode);
                return (
                  <div key={sp.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-bold text-ink">{sp.inviteCode}</span>
                        <span className="rounded-pill bg-paper px-2 py-0.5 text-[10px] font-semibold text-muted">
                          {sp.mode} · {sp.joinedMemberIds.length}/{cap}
                        </span>
                        <span className="rounded-pill bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          {sp.coupleStatus?.confirmed
                            ? getCoupleStatusLabel(sp.coupleStatus.confirmed.status, sp.coupleStatus.confirmed.customLabel)
                            : 'Non défini'}
                        </span>
                        {isActive && (
                          <span className="rounded-pill bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success">
                            Actif
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted">
                        Membres : {sp.joinedMemberIds.map((id) => sp.members[id]?.name ?? id).join(', ')}
                        {snap && ` · ${snap.moods.length} pouls · ${snap.events.length} souvenirs · ${snap.disputes.length} tensions`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {!isActive && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            enterSpace(sp, sp.joinedMemberIds[0] ?? 'alex');
                            toast(`Espace ${sp.inviteCode} chargé`, 'success');
                          }}
                          icon={<ExternalLink size={12} />}
                        >
                          Inspecter
                        </Button>
                      )}
                      {!isActive && (
                        <IconButton
                          label="Supprimer l'espace"
                          size="sm"
                          disabled={!writeUnlocked}
                          onClick={() =>
                            askDelete('Supprimer cet espace ?', `L’espace ${sp.inviteCode} et ses données locales seront supprimés.`, () => {
                              deleteSpaceById(sp.id);
                              logAdminEvent('Suppression espace', sp.inviteCode, 'warning');
                              refreshGlobal();
                              toast('Espace supprimé');
                            })
                          }
                        >
                          <Trash2 size={13} />
                        </IconButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ───────── TABLE : MEMBRES ACTIFS ───────── */}
          {table === 'members' && (
            <div className="grid gap-3 md:grid-cols-3">
              {MEMBER_ORDER.map((id) => {
                const m = state.members[id];
                const joined = state.joinedMemberIds.includes(id);
                return (
                  <Card key={id} className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Avatar emoji={m.emoji} color={m.color} size="sm" />
                        <div>
                          <p className="font-semibold text-ink">{m.name}</p>
                          <p className="font-mono text-[10px] text-muted">
                            {id} · {joined ? 'Rejoint' : 'Libre'}
                          </p>
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-muted">Langage : <b className="text-ink">{m.loveLanguage}</b></p>
                    <p className="text-[11px] text-muted">Kiffs ({m.kiffs.length}) : {m.kiffs.slice(0, 2).join(', ') || '–'}</p>
                  </Card>
                );
              })}
            </div>
          )}

          {/* ───────── TABLE : POULS DU JOUR (5 AXES) ───────── */}
          {table === 'moods' && (
            <div className="space-y-3">
              {addingRow && writeUnlocked && (
                <Card className="space-y-3 border-primary/40">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Nouvelle entrée Pouls</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <input type="date" className="input py-1.5 text-xs" value={newMood.date} onChange={(e) => setNewMood({ ...newMood, date: e.target.value })} />
                    <select className="input py-1.5 text-xs" value={newMood.memberId} onChange={(e) => setNewMood({ ...newMood, memberId: e.target.value as MemberId })}>
                      {MEMBER_ORDER.map((id) => (
                        <option key={id} value={id}>{state.members[id].name}</option>
                      ))}
                    </select>
                    <input type="number" min={1} max={20} className="input py-1.5 text-xs" value={newMood.personal} onChange={(e) => setNewMood({ ...newMood, personal: Number(e.target.value) })} placeholder="Perso /20" />
                    <input type="number" min={1} max={20} className="input py-1.5 text-xs" value={newMood.relation} onChange={(e) => setNewMood({ ...newMood, relation: Number(e.target.value) })} placeholder="Rel /20" />
                    <select className="input py-1.5 text-xs" value={newMood.tag ?? 'Complice'} onChange={(e) => setNewMood({ ...newMood, tag: e.target.value as MoodTag })}>
                      {MOOD_TAGS.map((t) => (
                        <option key={t.tag} value={t.tag}>{t.tag}</option>
                      ))}
                    </select>
                  </div>
                  <Button size="sm" onClick={addMoodRow}>Ajouter</Button>
                </Card>
              )}

              <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                {filteredMoods.slice(0, 40).map(({ m, idx }) => {
                  const member = state.members[m.memberId];
                  const emoLabel = m.checkin ? getEmotionalOption(m.checkin.emotional).label : null;
                  const needLabel = m.checkin ? getNeedOption(m.checkin.need).label : null;
                  return (
                    <div key={`${m.date}-${m.memberId}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-muted">{m.date}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-ink">
                          <span style={{ color: member.color }}>
                            <FlatAvatarGlyph id={member.emoji} size={11} />
                          </span>
                          {member.name}
                        </span>
                        <span className="rounded-pill bg-paper px-2 py-0.5 font-mono text-[10px]">
                          Perso {m.personal}/20 · Lien {m.relation}/20
                        </span>
                        {m.checkin && (
                          <span className="truncate text-[11px] text-muted">
                            Corps {m.checkin.somatic}/6 · Humeur: <b className="text-ink">{emoLabel}</b> · Besoin: {needLabel}
                          </span>
                        )}
                      </div>
                      <IconButton
                        label="Supprimer"
                        size="sm"
                        disabled={!writeUnlocked}
                        onClick={() =>
                          askDelete('Supprimer cette entrée Pouls ?', `${m.date} · ${member.name}`, () => {
                            update((s) => ({ ...s, moods: s.moods.filter((_, i) => i !== idx) }));
                            logAdminEvent('Suppression pouls', `${m.date} (${member.name})`, 'warning');
                            toast('Entrée supprimée');
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ───────── TABLE : SOUVENIRS STORYLINE ───────── */}
          {table === 'events' && (
            <div className="space-y-3">
              {addingRow && writeUnlocked && (
                <Card className="space-y-2.5 border-primary/40">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Nouveau souvenir Storyline</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input className="input py-1.5 text-xs" placeholder="Titre *" value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} />
                    <input type="date" className="input py-1.5 text-xs" value={newEvent.date} onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })} />
                    <select className="input py-1.5 text-xs" value={newEvent.category} onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value as EventCategory })}>
                      {EVENT_CATEGORY_LIST.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                      {(state.customEventCategories ?? []).map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input className="input py-1.5 text-xs" placeholder="Lieu / Resto" value={newEvent.location?.place ?? ''} onChange={(e) => setNewEvent({ ...newEvent, location: { ...newEvent.location, place: e.target.value } })} />
                    <input className="input py-1.5 text-xs" placeholder="Ville" value={newEvent.location?.city ?? ''} onChange={(e) => setNewEvent({ ...newEvent, location: { ...newEvent.location, city: e.target.value } })} />
                    <input className="input py-1.5 text-xs" placeholder="Pays" value={newEvent.location?.country ?? ''} onChange={(e) => setNewEvent({ ...newEvent, location: { ...newEvent.location, country: e.target.value } })} />
                  </div>
                  <textarea rows={2} className="input py-1.5 text-xs" placeholder="Description" value={newEvent.description} onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })} />
                  <Button size="sm" disabled={!newEvent.title.trim()} onClick={addEventRow}>Ajouter</Button>
                </Card>
              )}

              <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                {filteredEvents.map((ev) => {
                  const loc = formatEventLocation(ev.location);
                  return (
                    <div key={ev.id} className="flex items-start justify-between gap-2 p-3 text-xs">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-muted">{ev.date}</span>
                          <span className="font-semibold text-ink">{ev.title}</span>
                          <span className="rounded-pill bg-paper px-2 py-0.5 text-[10px] font-semibold text-muted">{ev.category}</span>
                        </div>
                        {loc && (
                          <p className="flex items-center gap-1 text-[11px] text-muted">
                            <MapPin size={10} className="text-primary" /> {loc}
                            {ev.location?.lat != null && ` (GPS)`}
                          </p>
                        )}
                        {ev.description && <p className="line-clamp-1 text-[11px] text-muted">{ev.description}</p>}
                      </div>
                      <IconButton
                        label="Supprimer"
                        size="sm"
                        disabled={!writeUnlocked}
                        onClick={() =>
                          askDelete('Supprimer ce souvenir ?', `${ev.title} (${ev.date})`, () => {
                            update((s) => ({ ...s, events: s.events.filter((x) => x.id !== ev.id) }));
                            logAdminEvent('Suppression souvenir', ev.title, 'warning');
                            toast('Souvenir supprimé');
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ───────── TABLE : CATÉGORIES PERSONNALISÉES ───────── */}
          {table === 'custom_categories' && (
            <div className="space-y-3">
              {addingRow && writeUnlocked && (
                <Card className="flex flex-wrap items-center gap-2 border-primary/40">
                  <input className="input flex-1 py-1.5 text-xs" placeholder="Nom de la catégorie *" value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} />
                  <div className="flex items-center gap-1">
                    {CUSTOM_CATEGORY_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setNewCategory({ ...newCategory, color: hex })}
                        className={cx('h-6 w-6 rounded-full', newCategory.color === hex && 'ring-2 ring-ink ring-offset-2')}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <Button size="sm" disabled={!newCategory.name.trim()} onClick={addCustomCategoryRow}>Créer</Button>
                </Card>
              )}

              {filteredCustomCats.length === 0 ? (
                <EmptyState icon={<CalendarHeart size={20} />} title="Aucune catégorie personnalisée" />
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {filteredCustomCats.map((c) => (
                    <div key={c.name} className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.color }} />
                        <span className="font-semibold text-ink">{c.name}</span>
                        <span className="font-mono text-[10px] text-muted">{c.color}</span>
                      </div>
                      <IconButton
                        label="Supprimer"
                        size="sm"
                        disabled={!writeUnlocked}
                        onClick={() =>
                          askDelete('Supprimer cette catégorie ?', `« ${c.name} » sera retirée des catégories réutilisables.`, () => {
                            update((s) => ({
                              ...s,
                              customEventCategories: (s.customEventCategories ?? []).filter((x) => x.name !== c.name),
                            }));
                            logAdminEvent('Suppression catégorie perso', c.name, 'warning');
                            toast('Catégorie supprimée');
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ───────── TABLE : PLANNING RÈGLE 7-7-7 ───────── */}
          {table === 'planned_events' && (
            <div className="space-y-3">
              {addingRow && writeUnlocked && (
                <Card className="space-y-2 border-primary/40">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Nouveau moment 7-7-7</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <input className="input py-1.5 text-xs" placeholder="Titre *" value={newPlanned.title} onChange={(e) => setNewPlanned({ ...newPlanned, title: e.target.value })} />
                    <select className="input py-1.5 text-xs" value={newPlanned.rhythm} onChange={(e) => setNewPlanned({ ...newPlanned, rhythm: e.target.value as Rhythm777 })}>
                      <option value="7d">7 jours</option>
                      <option value="7w">7 semaines</option>
                      <option value="7m">7 mois</option>
                    </select>
                    <input type="date" className="input py-1.5 text-xs" value={newPlanned.date} onChange={(e) => setNewPlanned({ ...newPlanned, date: e.target.value })} />
                    <input className="input py-1.5 text-xs" placeholder="Lieu" value={newPlanned.location ?? ''} onChange={(e) => setNewPlanned({ ...newPlanned, location: e.target.value })} />
                  </div>
                  <Button size="sm" disabled={!newPlanned.title.trim()} onClick={addPlannedRow}>Ajouter</Button>
                </Card>
              )}

              {filteredPlanned.length === 0 ? (
                <EmptyState icon={<CalendarHeart size={20} />} title="Aucun moment 7-7-7 planifié" />
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                  {filteredPlanned.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-muted">{p.date}</span>
                          <span className="rounded-pill bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">{p.rhythm}</span>
                          <span className="font-semibold text-ink">{p.title}</span>
                          <span className={cx('rounded-pill px-2 py-0.5 text-[10px] font-bold', p.status === 'done' ? 'bg-success/15 text-success' : 'bg-paper text-muted')}>
                            {p.status === 'done' ? 'Réalisé' : 'Planifié'}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted">
                          Par {state.members[p.organizerId]?.name ?? p.organizerId}
                          {p.location ? ` · ${p.location}` : ''}
                        </p>
                      </div>
                      <IconButton
                        label="Supprimer"
                        size="sm"
                        disabled={!writeUnlocked}
                        onClick={() =>
                          askDelete('Supprimer ce moment 7-7-7 ?', `${p.title} (${p.date})`, () => {
                            update((s) => ({ ...s, plannedEvents: s.plannedEvents.filter((x) => x.id !== p.id) }));
                            logAdminEvent('Suppression 7-7-7', p.title, 'warning');
                            toast('Moment supprimé');
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ───────── TABLE : QUIZ DU JOUR ───────── */}
          {table === 'quiz_questions' && (
            <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {filteredQuizzes.length === 0 ? (
                <div className="p-4">
                  <EmptyState icon={<Gamepad2 size={20} />} title="Aucune question Quiz enregistrée" />
                </div>
              ) : (
                filteredQuizzes.map((qq) => {
                  const ansCount = Object.keys(qq.answers).length;
                  return (
                    <div key={qq.id} className="flex items-start justify-between gap-2 p-3 text-xs">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-muted">{qq.date}</span>
                          <span className="font-semibold text-ink">Par {state.members[qq.authorId]?.name ?? qq.authorId}</span>
                          <span className="rounded-pill bg-paper px-2 py-0.5 text-[10px] font-semibold text-muted">
                            {ansCount} réponse{ansCount > 1 ? 's' : ''} · {qq.points} pts
                          </span>
                        </div>
                        <p className="font-medium text-ink">{qq.question}</p>
                        <p className="text-[11px] text-muted">
                          Bonne réponse : <b className="text-success">{qq.options[qq.correctIndex]}</b>
                        </p>
                      </div>
                      <IconButton
                        label="Supprimer"
                        size="sm"
                        disabled={!writeUnlocked}
                        onClick={() =>
                          askDelete('Supprimer cette question Quiz ?', qq.question, () => {
                            update((s) => ({ ...s, quizQuestions: s.quizQuestions.filter((x) => x.id !== qq.id) }));
                            logAdminEvent('Suppression question quiz', qq.id, 'warning');
                            toast('Question supprimée');
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ───────── TABLE : TENSIONS FIGHTCLUB (5 STATUTS) ───────── */}
          {table === 'disputes' && (
            <div className="space-y-3">
              {addingRow && writeUnlocked && (
                <Card className="space-y-2.5 border-primary/40">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Nouvelle tension FightClub</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    <input type="date" className="input py-1.5 text-xs" value={newDispute.date} onChange={(e) => setNewDispute({ ...newDispute, date: e.target.value })} />
                    <select className="input py-1.5 text-xs" value={newDispute.reason} onChange={(e) => setNewDispute({ ...newDispute, reason: e.target.value as DisputeReason })}>
                      {DISPUTE_REASONS.map((r) => (
                        <option key={r.id} value={r.id}>{r.label}</option>
                      ))}
                    </select>
                    <select className="input py-1.5 text-xs" value={newDispute.status} onChange={(e) => setNewDispute({ ...newDispute, status: e.target.value as DisputeStatus })}>
                      {(['draft_1', 'draft_2', 'open', 'resolved', 'abandoned'] as DisputeStatus[]).map((st) => (
                        <option key={st} value={st}>{DISPUTE_STATUS_META[st].shortLabel}</option>
                      ))}
                    </select>
                    <input className="input py-1.5 text-xs" placeholder="Lieu" value={newDispute.location ?? ''} onChange={(e) => setNewDispute({ ...newDispute, location: e.target.value })} />
                    <select className="input py-1.5 text-xs" value={newDispute.createdBy} onChange={(e) => setNewDispute({ ...newDispute, createdBy: e.target.value as MemberId })}>
                      {MEMBER_ORDER.map((id) => (
                        <option key={id} value={id}>Par : {state.members[id].name}</option>
                      ))}
                    </select>
                  </div>
                  <textarea rows={2} className="input py-1.5 text-xs" placeholder="Version initiale du créateur…" value={newDispute.description} onChange={(e) => setNewDispute({ ...newDispute, description: e.target.value })} />
                  <Button size="sm" disabled={!newDispute.description.trim()} onClick={addDisputeRow}>Ajouter</Button>
                </Card>
              )}

              <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                {filteredDisputes.map((d) => {
                  const stMeta = DISPUTE_STATUS_META[d.status];
                  const repairsCount = Object.keys(d.repairsReceived ?? {}).length;
                  const partnerVisionsCount = Object.keys(d.partnerVersions ?? {}).length;
                  return (
                    <div key={d.id} className="space-y-1.5 p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-muted">{d.date}</span>
                          <span className="font-semibold text-ink">{DISPUTE_REASON_META_MAP[d.reason]?.label ?? d.reason}</span>
                          <Flames value={d.tension} size={11} />
                          <span
                            className={cx(
                              'rounded-pill px-2 py-0.5 text-[10px] font-bold',
                              d.status === 'resolved'
                                ? 'bg-success/15 text-success'
                                : d.status === 'abandoned'
                                  ? 'bg-track text-muted'
                                  : d.status === 'open'
                                    ? 'bg-primary/12 text-primary'
                                    : 'bg-accent/25 text-on-accent',
                            )}
                          >
                            {stMeta?.shortLabel ?? d.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <select
                            disabled={!writeUnlocked}
                            value={d.status}
                            onChange={(e) => {
                              if (!guardWrite()) return;
                              const next = e.target.value as DisputeStatus;
                              update((s) => ({
                                ...s,
                                disputes: s.disputes.map((x) =>
                                  x.id === d.id
                                    ? {
                                        ...x,
                                        status: next,
                                        resolvedAt: next === 'resolved' ? todayISO() : x.resolvedAt,
                                        abandonedAt: next === 'abandoned' ? todayISO() : x.abandonedAt,
                                      }
                                    : x,
                                ),
                              }));
                              logAdminEvent('Statut tension', `${d.id} → ${next}`, 'warning');
                              toast(`Statut mis à jour : ${DISPUTE_STATUS_META[next].shortLabel}`);
                            }}
                            className="rounded-control border border-line bg-paper px-2 py-1 text-[11px] font-semibold disabled:opacity-50"
                          >
                            {(['draft_1', 'draft_2', 'open', 'resolved', 'abandoned'] as DisputeStatus[]).map((st) => (
                              <option key={st} value={st}>{DISPUTE_STATUS_META[st].shortLabel}</option>
                            ))}
                          </select>
                          <IconButton
                            label="Supprimer"
                            size="sm"
                            disabled={!writeUnlocked}
                            onClick={() =>
                              askDelete('Supprimer cette tension ?', `${d.reason} (${d.date})`, () => {
                                update((s) => ({ ...s, disputes: s.disputes.filter((x) => x.id !== d.id) }));
                                logAdminEvent('Suppression tension', d.id, 'warning');
                                toast('Tension supprimée');
                              })
                            }
                          >
                            <Trash2 size={13} />
                          </IconButton>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted">
                        Par <b className="text-ink">{state.members[d.createdBy]?.name ?? d.createdBy}</b>
                        {d.location ? ` · Lieu : ${d.location}` : ''}
                        {` · ${1 + partnerVisionsCount} vision(s) · ${repairsCount} réparation(s) validée(s)`}
                      </p>
                      <p className="line-clamp-2 text-ink/85">{d.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ───────── TABLE : MISSIONS GIVINGS ───────── */}
          {table === 'missions' && (
            <div className="space-y-3">
              {addingRow && writeUnlocked && (
                <Card className="space-y-2 border-primary/40">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <select className="input py-1.5 text-xs" value={newMission.category} onChange={(e) => setNewMission({ ...newMission, category: e.target.value as GivingCategory })}>
                      {Object.entries(GIVING_CATEGORIES).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                    <select className="input py-1.5 text-xs" value={newMission.giverId} onChange={(e) => setNewMission({ ...newMission, giverId: e.target.value as MemberId })}>
                      {MEMBER_ORDER.map((id) => (
                        <option key={id} value={id}>Donneur : {state.members[id].name}</option>
                      ))}
                    </select>
                    <select className="input py-1.5 text-xs" value={newMission.targetId} onChange={(e) => setNewMission({ ...newMission, targetId: e.target.value as MemberId })}>
                      {MEMBER_ORDER.map((id) => (
                        <option key={id} value={id}>Pour : {state.members[id].name}</option>
                      ))}
                    </select>
                  </div>
                  <input className="input py-1.5 text-xs" placeholder="Texte de la mission *" value={newMission.text} onChange={(e) => setNewMission({ ...newMission, text: e.target.value })} />
                  <Button size="sm" disabled={!newMission.text.trim()} onClick={addMissionRow}>Ajouter</Button>
                </Card>
              )}

              <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                {filteredMissions.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 p-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{m.text}</p>
                      <p className="text-[11px] text-muted">
                        {state.members[m.giverId]?.name} → {state.members[m.targetId]?.name} · {m.status} · {m.acceptedAt}
                      </p>
                    </div>
                    <IconButton
                      label="Supprimer"
                      size="sm"
                      disabled={!writeUnlocked}
                      onClick={() =>
                        askDelete('Supprimer cette mission ?', m.text, () => {
                          update((s) => ({ ...s, missions: s.missions.filter((x) => x.id !== m.id) }));
                          logAdminEvent('Suppression mission', m.id, 'warning');
                          toast('Mission supprimée');
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </IconButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ───────── TABLE : DEMANDES DOUCEUR ───────── */}
          {table === 'truth_dare_challenges' && (
            <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {filteredChallenges.length === 0 ? (
                <div className="p-4">
                  <EmptyState icon={<Gamepad2 size={20} />} title="Aucune demande Douceur enregistrée" />
                </div>
              ) : (
                filteredChallenges.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">
                        [{c.type === 'action' ? 'Action' : 'Mot doux'}] {c.prompt}
                      </p>
                      <p className="text-[11px] text-muted">
                        {state.members[c.fromId]?.name ?? c.fromId} -&gt; {state.members[c.toId]?.name ?? c.toId} ·{' '}
                        <b className="text-ink">{c.status}</b> · {c.awardedPoints ?? c.points}/{c.points} pts
                        {c.proofImage ? ' · Preuve photo' : ''}
                      </p>
                    </div>
                    <IconButton
                      label="Supprimer"
                      size="sm"
                      disabled={!writeUnlocked}
                      onClick={() =>
                        askDelete('Supprimer cette demande Douceur ?', c.prompt, () => {
                          update((s) => ({
                            ...s,
                            truthDareChallenges: (s.truthDareChallenges ?? []).filter((x) => x.id !== c.id),
                          }));
                          logAdminEvent('Suppression Douceur', c.id, 'warning');
                          toast('Demande Douceur supprimée');
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </IconButton>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ───────── TABLE : COUPONS OFFRIR ───────── */}
          {table === 'offered_coupons' && (
            <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {filteredOfferedCoupons.length === 0 ? (
                <div className="p-4">
                  <EmptyState icon={<Gift size={20} />} title="Aucun coupon Offrir enregistré" />
                </div>
              ) : (
                filteredOfferedCoupons.map((cp) => (
                  <div key={cp.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">
                        {cp.title} · {cp.points} pts ({cp.category}
                        {cp.hotLevel ? ` · ${cp.hotLevel} HOT` : ''})
                      </p>
                      <p className="text-[11px] text-muted">
                        {state.members[cp.fromId]?.name ?? cp.fromId} -&gt; {state.members[cp.toId]?.name ?? cp.toId} ·
                        Date : {cp.acceptedDate || cp.proposedDate} · Statut : <b className="text-ink">{cp.status}</b>
                      </p>
                    </div>
                    <IconButton
                      label="Supprimer"
                      size="sm"
                      disabled={!writeUnlocked}
                      onClick={() =>
                        askDelete('Supprimer ce coupon Offrir ?', cp.title, () => {
                          update((s) => ({
                            ...s,
                            offeredCoupons: (s.offeredCoupons ?? []).filter((x) => x.id !== cp.id),
                          }));
                          logAdminEvent('Suppression coupon Offrir', cp.id, 'warning');
                          toast('Coupon supprimé');
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </IconButton>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ───────── TABLE : RÉSERVATIONS CLIENTS ───────── */}
          {table === 'bookings' && (
            <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {filteredBookings.length === 0 ? (
                <div className="p-4">
                  <EmptyState icon={<Gift size={20} />} title="Aucune réservation enregistrée" />
                </div>
              ) : (
                filteredBookings.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">
                        {b.offerTitle} · {b.amount} €
                      </p>
                      <p className="text-[11px] text-muted">
                        Client : {b.customerName} · Pour : {b.recipientName} · Statut : <b className="text-ink">{b.status}</b>
                      </p>
                    </div>
                    <IconButton
                      label="Supprimer"
                      size="sm"
                      disabled={!writeUnlocked}
                      onClick={() =>
                        askDelete('Supprimer cette réservation ?', `${b.offerTitle} (${b.customerName})`, () => {
                          const next = bookings.filter((x) => x.id !== b.id);
                          saveBookings(next);
                          refreshGlobal();
                          logAdminEvent('Suppression réservation', b.id, 'warning');
                          toast('Réservation supprimée');
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </IconButton>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
