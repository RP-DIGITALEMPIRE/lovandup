/** @lovandup-feature:douceur */
import { useMemo, useRef, useState } from 'react';
import {
  Ban,
  Camera,
  CheckCircle2,
  Clock,
  Feather,
  Heart,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import {
  BottomSheet,
  Button,
  Card,
  Confetti,
  EmptyState,
  FlatAvatarGlyph,
  IconButton,
  SectionHeader,
  Segmented,
  useToast,
} from '../ui';
import { clamp, compressPhotoFile, cx, formatDate, formatMediaBytes, todayISO, uid } from '../../lib/utils';
import type { TruthDareChallenge } from '../../types';
import type { TabScreenProps } from '../../App';

type AttentionType = 'action' | 'verite'; // 'verite' conservé en base pour rétrocompatibilité = "Mot doux"

const POINT_PRESETS = [5, 10, 20, 30, 50];

const ACTION_IDEAS = [
  'Prépare-moi ma boisson préférée quand on se retrouve.',
  'Offre-moi un massage des épaules ou des mains de 5 minutes ce soir.',
  'Envoie-moi une photo de quelque chose qui te fait penser à moi aujourd’hui.',
  'Choisis une musique qui te rappelle nous deux et partage-la-moi.',
  'Offre-moi un vrai câlin de 20 secondes sans téléphone dès qu’on se voit.',
  'Propose-moi une petite balade surprise de 20 minutes cette semaine.',
];

const SWEET_WORD_IDEAS = [
  'Écris-moi trois petites choses que tu as aimées chez moi cette semaine.',
  'Raconte-moi un souvenir de nous deux qui te réchauffe le cœur.',
  'Envoie-moi un petit mot tendre à lire avant de m’endormir.',
  'Dis-moi ce que tu as le plus hâte de vivre avec moi prochainement.',
  'Glisse-moi un compliment sincère que tu ne me dis pas assez souvent.',
  'Résume notre duo en une phrase douce rien que pour moi.',
];

function pickInspirations(type: AttentionType, offset: number): string[] {
  const pool = type === 'action' ? ACTION_IDEAS : SWEET_WORD_IDEAS;
  const start = (offset * 3) % pool.length;
  return [0, 1, 2].map((i) => pool[(start + i) % pool.length]);
}

/** Carte d'attention reçue à laquelle le partenaire répond (preuve d'action ou mot doux). */
function AnswerChallengeCard({
  challenge: c,
  senderName,
  senderColor,
  senderEmoji,
  onSubmit,
}: {
  challenge: TruthDareChallenge;
  senderName: string;
  senderColor: string;
  senderEmoji: string;
  onSubmit: (responseText: string, proofImage?: string) => void;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(c.responseText ?? '');
  const [proof, setProof] = useState<string | undefined>(c.proofImage);
  const [proofMeta, setProofMeta] = useState<string | undefined>();
  const [loadingImg, setLoadingImg] = useState(false);

  const isAction = c.type === 'action';
  const canSend = isAction ? Boolean(proof) || text.trim().length >= 3 : text.trim().length >= 3 || Boolean(proof);

  const onFile = async (file?: File) => {
    if (!file) return;
    setLoadingImg(true);
    try {
      const compressed = await compressPhotoFile(file);
      setProof(compressed.dataUrl);
      setProofMeta(`${compressed.format.toUpperCase()} · ${formatMediaBytes(compressed.bytes)}`);
    } catch {
      toast('Image illisible, essaie un autre fichier', 'warning');
    } finally {
      setLoadingImg(false);
    }
  };

  return (
    <Card className="space-y-3.5 border-primary/40 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className={cx(
              'inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[11px] font-bold',
              isAction ? 'bg-accent/25 text-on-accent' : 'bg-primary/12 text-primary',
            )}
          >
            {isAction ? <Heart size={12} /> : <Feather size={12} />}
            {isAction ? 'Action demandée' : 'Mot doux demandé'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-pill bg-paper px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
            <Trophy size={10} /> {c.points} pts
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
          <span>par</span>
          <span
            className="grid h-4 w-4 place-items-center rounded-full text-white"
            style={{ backgroundColor: senderColor }}
          >
            <FlatAvatarGlyph id={senderEmoji} size={9} />
          </span>
          <span className="text-ink">{senderName}</span>
        </span>
      </div>

      <p className="font-serif text-[19px] font-semibold leading-snug text-ink">« {c.prompt} »</p>

      <div className="space-y-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />

        {proof ? (
          <div className="relative overflow-hidden rounded-control border border-line">
            <img src={proof} alt="Preuve" className="h-44 w-full object-cover" />
            {proofMeta && (
              <span className="absolute bottom-2 left-2 rounded-pill bg-ink/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur">
                Compressée · {proofMeta}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setProof(undefined);
                setProofMeta(undefined);
              }}
              aria-label="Retirer la photo"
              className="tap absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-ink/65 text-white backdrop-blur"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className={cx(
              'tap flex w-full items-center justify-center gap-2 rounded-control border-2 border-dashed px-3 py-3 text-xs font-semibold transition-colors',
              isAction
                ? 'border-primary/40 bg-primary/5 text-primary hover:bg-primary/10'
                : 'border-line bg-paper text-muted hover:border-primary/40 hover:text-ink',
            )}
          >
            <Camera size={16} />
            {loadingImg
              ? 'Compression locale…'
              : isAction
                ? 'Ajouter une photo preuve de l’action'
                : 'Joindre une photo (optionnel)'}
          </button>
        )}

        <textarea
          rows={isAction ? 2 : 3}
          maxLength={400}
          className="input resize-none text-sm leading-relaxed"
          placeholder={
            isAction
              ? 'Ajoute un petit mot pour accompagner ton action…'
              : 'Écris ton mot doux ici…'
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      <Button
        block
        size="sm"
        disabled={!canSend}
        onClick={() => onSubmit(text.trim(), proof)}
        icon={<Send size={14} />}
      >
        {isAction ? `Envoyer ma preuve à ${senderName}` : `Envoyer mon mot doux à ${senderName}`}
      </Button>
    </Card>
  );
}

/** Carte de validation : l'expéditeur choisit les points (moitié → max), demande un complément ou refuse (0 pt). */
function ValidateChallengeCard({
  challenge: c,
  partnerName,
  onValidate,
  onRequestRedo,
  onRefuse,
}: {
  challenge: TruthDareChallenge;
  partnerName: string;
  onValidate: (awardedPoints: number) => void;
  onRequestRedo: () => void;
  onRefuse: () => void;
}) {
  const isAction = c.type === 'action';
  const maxPts = Math.max(1, c.points);
  const minPts = Math.max(1, Math.ceil(maxPts / 2));
  const [awarded, setAwarded] = useState(maxPts);
  const [confirmRefuse, setConfirmRefuse] = useState(false);

  const handleRefuseClick = () => {
    if (!confirmRefuse) {
      setConfirmRefuse(true);
      window.setTimeout(() => setConfirmRefuse(false), 3000);
      return;
    }
    onRefuse();
  };

  return (
    <Card className="space-y-3.5 border-success/40 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-success/15 px-2.5 py-1 text-[11px] font-bold text-success">
          <CheckCircle2 size={12} /> {isAction ? 'Preuve à valider' : 'Mot doux reçu'}
        </span>
        <span className="text-[11px] font-semibold text-muted">
          {isAction ? 'Action' : 'Mot doux'} · {partnerName}
        </span>
      </div>

      <p className="font-serif text-[17px] font-semibold leading-snug text-ink">« {c.prompt} »</p>

      <div className="space-y-2 rounded-control border border-line bg-paper p-3">
        <p className="text-[11px] font-bold text-ink">
          {isAction ? `Preuve envoyée par ${partnerName}` : `Mot doux de ${partnerName}`}
        </p>
        {c.proofImage && (
          <img
            src={c.proofImage}
            alt="Preuve envoyée"
            loading="lazy"
            decoding="async"
            className="max-h-56 w-full rounded-control object-cover"
          />
        )}
        {c.responseText && (
          <p className="whitespace-pre-line font-serif text-sm italic leading-relaxed text-ink/90">
            « {c.responseText} »
          </p>
        )}
      </div>

      {/* Attribution des points entre la moitié et le max à discrétion */}
      <div className="space-y-2 rounded-control border border-line bg-paper/70 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-ink">Points à attribuer</span>
          <span className="inline-flex items-center gap-1 rounded-pill bg-success/15 px-2.5 py-0.5 font-mono text-xs font-bold text-success tabular-nums">
            <Trophy size={11} /> +{awarded} / {maxPts} pts
          </span>
        </div>

        {minPts < maxPts && (
          <div className="space-y-1.5">
            <input
              type="range"
              min={minPts}
              max={maxPts}
              step={1}
              value={awarded}
              onChange={(e) => setAwarded(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-success"
              aria-label="Nombre de points à attribuer"
            />
            <div className="flex items-center justify-between text-[10px] font-semibold text-muted tabular-nums">
              <button
                type="button"
                onClick={() => setAwarded(minPts)}
                className="tap hover:text-ink"
              >
                Moitié ({minPts} pts)
              </button>
              <button
                type="button"
                onClick={() => setAwarded(maxPts)}
                className="tap font-bold text-success"
              >
                Maximum ({maxPts} pts)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3 décisions possibles : Valider (+pts), Demander un complément, Refuser (0 pt) */}
      <div className="space-y-2">
        <Button
          variant="success"
          size="sm"
          block
          onClick={() => onValidate(awarded)}
          icon={<CheckCircle2 size={15} />}
        >
          Valider (+{awarded} pts)
        </Button>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" size="sm" onClick={onRequestRedo} icon={<RotateCcw size={13} />}>
            Complément
          </Button>
          <Button
            variant={confirmRefuse ? 'danger' : 'ghost'}
            size="sm"
            onClick={handleRefuseClick}
            icon={<Ban size={13} />}
          >
            {confirmRefuse ? 'Confirmer (0 pt)' : 'Refuser (0 pt)'}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function GamesTab(_props: TabScreenProps) {
  const { state, me, partners, activeMembers, update } = useApp();
  const toast = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftType, setDraftType] = useState<AttentionType>('action');
  const [draftPrompt, setDraftPrompt] = useState('');
  const [draftPoints, setDraftPoints] = useState(10);
  const [ideaOffset, setIdeaOffset] = useState(0);
  const [burst, setBurst] = useState(0);

  const challenges = state.truthDareChallenges ?? [];
  const partner = partners[0] ?? activeMembers.find((m) => m.id !== me.id) ?? me;

  // Scores des attentions réalisées & validées (utilise awardedPoints si défini)
  const scores = useMemo(() => {
    return activeMembers.map((m) => {
      const validated = challenges.filter((c) => c.toId === m.id && c.status === 'validated');
      const pts = validated.reduce((sum, c) => sum + (c.awardedPoints ?? c.points), 0);
      return { member: m, count: validated.length, points: pts };
    });
  }, [activeMembers, challenges]);

  // 1. Cartes qui attendent MON action
  const receivedToAnswer = useMemo(
    () => challenges.filter((c) => c.toId === me.id && c.status === 'pending_answer'),
    [challenges, me.id],
  );
  const sentToValidate = useMemo(
    () => challenges.filter((c) => c.fromId === me.id && c.status === 'pending_validation'),
    [challenges, me.id],
  );

  // 2. Cartes en attente du partenaire
  const waitingPartner = useMemo(
    () =>
      challenges.filter(
        (c) =>
          (c.fromId === me.id && c.status === 'pending_answer') ||
          (c.toId === me.id && c.status === 'pending_validation'),
      ),
    [challenges, me.id],
  );

  // 3. Historique clôturé (validées & refusées)
  const historyList = useMemo(
    () => challenges.filter((c) => c.status === 'validated' || c.status === 'refused'),
    [challenges],
  );

  const inspirations = useMemo(() => pickInspirations(draftType, ideaOffset), [draftType, ideaOffset]);

  const sendChallenge = () => {
    if (!draftPrompt.trim()) return;
    const pts = clamp(Math.round(draftPoints) || 10, 2, 100);
    const item: TruthDareChallenge = {
      id: `td-${uid()}`,
      type: draftType,
      prompt: draftPrompt.trim(),
      fromId: me.id,
      toId: partner.id,
      createdAt: todayISO(),
      status: 'pending_answer',
      points: pts,
    };
    update((s) => ({
      ...s,
      truthDareChallenges: [item, ...(s.truthDareChallenges ?? [])],
    }));
    setDraftPrompt('');
    setDraftPoints(10);
    setSheetOpen(false);
    toast(
      `Demande ${draftType === 'action' ? 'd’action' : 'de mot doux'} envoyée à ${partner.name} (${pts} pts) !`,
      'success',
    );
  };

  const submitAnswer = (id: string, responseText: string, proofImage?: string) => {
    update((s) => ({
      ...s,
      truthDareChallenges: (s.truthDareChallenges ?? []).map((c) =>
        c.id === id
          ? {
              ...c,
              responseText: responseText || undefined,
              proofImage,
              answeredAt: todayISO(),
              status: 'pending_validation',
            }
          : c,
      ),
    }));
    toast(`Envoyé ! En attente de la validation de ${partner.name}.`, 'success');
  };

  const validateChallenge = (id: string, awardedPoints: number) => {
    update((s) => ({
      ...s,
      truthDareChallenges: (s.truthDareChallenges ?? []).map((c) =>
        c.id === id ? { ...c, status: 'validated', awardedPoints, validatedAt: todayISO() } : c,
      ),
    }));
    setBurst(Date.now());
    toast(`Attention validée (+${awardedPoints} pts) !`, 'success');
  };

  const refuseChallenge = (id: string) => {
    update((s) => ({
      ...s,
      truthDareChallenges: (s.truthDareChallenges ?? []).map((c) =>
        c.id === id ? { ...c, status: 'refused', awardedPoints: 0, validatedAt: todayISO() } : c,
      ),
    }));
    toast('Réponse refusée (0 pt).');
  };

  const requestRedo = (id: string) => {
    update((s) => ({
      ...s,
      truthDareChallenges: (s.truthDareChallenges ?? []).map((c) =>
        c.id === id ? { ...c, status: 'pending_answer' } : c,
      ),
    }));
    toast('Renvoyé au partenaire pour compléter son attention.');
  };

  const removeChallenge = (id: string) => {
    update((s) => ({
      ...s,
      truthDareChallenges: (s.truthDareChallenges ?? []).filter((c) => c.id !== id),
    }));
    toast('Demande retirée');
  };

  const actionRequiredCount = receivedToAnswer.length + sentToValidate.length;

  return (
    <div className="w-full min-w-0 space-y-6">
      <Confetti burstKey={burst} />

      <SectionHeader
        as="h1"
        eyebrow="Douceur · Action ou Mot doux"
        title="Demande une attention"
        right={
          <Button size="sm" onClick={() => setSheetOpen(true)} icon={<Plus size={14} />}>
            Demander
          </Button>
        }
      />

      {/* Bandeau scores de douceur */}
      {scores.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5">
          {scores.map(({ member, count, points }) => (
            <div
              key={member.id}
              className="flex items-center justify-between gap-2 rounded-card border border-line bg-surface px-3.5 py-2.5 shadow-soft"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white"
                  style={{ backgroundColor: member.color }}
                >
                  <FlatAvatarGlyph id={member.emoji} size={13} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink">{member.name}</p>
                  <p className="text-[10px] text-muted">
                    {count} validée{count > 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary tabular-nums">
                <Trophy size={11} /> {points}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 1. À RÉALISER / À VALIDER */}
      {actionRequiredCount > 0 && (
        <div className="space-y-3">
          <p className="eyebrow text-primary">À ton tour ({actionRequiredCount})</p>

          {receivedToAnswer.map((c) => {
            const from = state.members[c.fromId] ?? partner;
            return (
              <AnswerChallengeCard
                key={c.id}
                challenge={c}
                senderName={from.name}
                senderColor={from.color}
                senderEmoji={from.emoji}
                onSubmit={(txt, img) => submitAnswer(c.id, txt, img)}
              />
            );
          })}

          {sentToValidate.map((c) => {
            const to = state.members[c.toId] ?? partner;
            return (
              <ValidateChallengeCard
                key={c.id}
                challenge={c}
                partnerName={to.name}
                onValidate={(pts) => validateChallenge(c.id, pts)}
                onRequestRedo={() => requestRedo(c.id)}
                onRefuse={() => refuseChallenge(c.id)}
              />
            );
          })}
        </div>
      )}

      {/* État vide initial */}
      {challenges.length === 0 && (
        <EmptyState icon={<Feather size={22} />} title="Demande la première attention">
          <p>
            Demande une <b>Action</b> ou un <b>Mot doux</b> à {partner.name} en fixant les points à gagner. Tu pourras ensuite valider, demander un complément ou refuser.
          </p>
          <div className="mt-4 flex justify-center">
            <Button size="sm" onClick={() => setSheetOpen(true)} icon={<Plus size={15} />}>
              Demander une attention à {partner.name}
            </Button>
          </div>
        </EmptyState>
      )}

      {/* 2. EN ATTENTE DU PARTENAIRE */}
      {waitingPartner.length > 0 && (
        <div className="space-y-2.5">
          <p className="eyebrow text-muted">En attente ({waitingPartner.length})</p>
          {waitingPartner.map((c) => {
            const isAction = c.type === 'action';
            const sentByMe = c.fromId === me.id;
            const target = state.members[c.toId] ?? partner;
            const sender = state.members[c.fromId] ?? partner;
            return (
              <Card key={c.id} padding="sm" className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cx(
                          'inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[10px] font-bold',
                          isAction ? 'bg-accent/25 text-on-accent' : 'bg-primary/12 text-primary',
                        )}
                      >
                        {isAction ? <Heart size={10} /> : <Feather size={10} />}
                        {isAction ? 'Action' : 'Mot doux'}
                      </span>
                      <span className="rounded-pill bg-paper px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                        {c.points} pts
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
                        <Clock size={11} />
                        {sentByMe
                          ? `En attente de ${target.name}`
                          : `En attente de validation par ${sender.name}`}
                      </span>
                    </div>
                    <p className="font-serif text-[15px] font-semibold leading-snug text-ink">{c.prompt}</p>
                  </div>

                  {sentByMe && c.status === 'pending_answer' && (
                    <IconButton label="Annuler la demande" size="sm" onClick={() => removeChallenge(c.id)}>
                      <Trash2 size={13} />
                    </IconButton>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* 3. HISTORIQUE CLÔTURÉ (VALIDÉES & REFUSÉES) */}
      {historyList.length > 0 && (
        <div className="space-y-2.5">
          <p className="eyebrow text-muted">Historique ({historyList.length})</p>
          <div className="space-y-2">
            {historyList.map((c) => {
              const isAction = c.type === 'action';
              const isRefused = c.status === 'refused';
              const to = state.members[c.toId] ?? partner;
              const earned = isRefused ? 0 : (c.awardedPoints ?? c.points);
              return (
                <Card key={c.id} padding="sm" className={cx('flex items-start gap-3', isRefused && 'opacity-75')}>
                  {c.proofImage ? (
                    <img
                      src={c.proofImage}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-14 w-14 shrink-0 rounded-control object-cover"
                    />
                  ) : (
                    <span
                      className={cx(
                        'grid h-10 w-10 shrink-0 place-items-center rounded-control',
                        isRefused ? 'bg-track text-muted' : 'bg-success/12 text-success',
                      )}
                    >
                      {isRefused ? <Ban size={17} /> : <CheckCircle2 size={18} />}
                    </span>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-ink">
                        {isAction ? 'Action' : 'Mot doux'} · Par {to.name}
                      </span>
                      <span
                        className={cx(
                          'shrink-0 rounded-pill px-2 py-0.5 font-mono text-[10px] font-bold',
                          isRefused ? 'bg-track text-muted' : 'bg-success/15 text-success',
                        )}
                      >
                        {isRefused
                          ? 'Refusée · 0 pt'
                          : earned < c.points
                            ? `+${earned}/${c.points} pts`
                            : `+${earned} pts`}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-ink/90">{c.prompt}</p>
                    {c.responseText && (
                      <p className="line-clamp-2 text-[11px] italic text-muted">« {c.responseText} »</p>
                    )}
                    <p className="text-[10px] text-muted">
                      {isRefused ? 'Refusée' : 'Validée'} le{' '}
                      {formatDate(c.validatedAt ?? c.createdAt, { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* BottomSheet : Demander une Action ou un Mot doux avec choix des points */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Demander une attention"
        subtitle={`Propose une Action ou un Mot doux à ${partner.name} et fixe les points à gagner.`}
        footer={
          <Button block disabled={!draftPrompt.trim()} onClick={sendChallenge} icon={<Send size={16} />}>
            Envoyer à {partner.name} ({draftPoints} pts)
          </Button>
        }
      >
        <div className="space-y-4">
          <Segmented
            size="sm"
            value={draftType}
            onChange={(t) => {
              setDraftType(t);
              setIdeaOffset(0);
            }}
            options={[
              {
                value: 'action',
                label: (
                  <>
                    <Heart size={13} /> Action (avec preuve)
                  </>
                ),
              },
              {
                value: 'verite',
                label: (
                  <>
                    <Feather size={13} /> Mot doux
                  </>
                ),
              },
            ]}
          />

          {/* Choix du nombre de points max */}
          <div className="space-y-2 rounded-control border border-line bg-paper/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="label mb-0 flex items-center gap-1.5">
                <Trophy size={12} className="text-primary" /> Points à gagner (max)
              </span>
              <input
                type="number"
                min={2}
                max={100}
                value={draftPoints}
                onChange={(e) => setDraftPoints(clamp(Number(e.target.value) || 2, 2, 100))}
                className="w-16 rounded-control border border-line bg-surface px-2 py-1 text-center font-mono text-xs font-bold text-primary"
                aria-label="Nombre de points personnalisés"
              />
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {POINT_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setDraftPoints(p)}
                  className={cx(
                    'tap rounded-control border py-1.5 font-mono text-xs font-bold transition-colors',
                    draftPoints === p
                      ? 'border-primary bg-primary text-white'
                      : 'border-line bg-surface text-muted hover:text-ink',
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="label mb-0">Idées d’attentions</span>
              <button
                type="button"
                onClick={() => setIdeaOffset((o) => o + 1)}
                className="tap inline-flex items-center gap-1 text-[11px] font-semibold text-primary"
              >
                <RefreshCw size={11} /> Autres idées
              </button>
            </div>
            <div className="space-y-1.5">
              {inspirations.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setDraftPrompt(idea)}
                  className="tap flex w-full items-start gap-2 rounded-control border border-line bg-paper px-3 py-2 text-left text-xs text-ink hover:border-primary/40"
                >
                  <Sparkles size={12} className="mt-0.5 shrink-0 text-primary" />
                  <span className="leading-snug">{idea}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="td-prompt">
              Ta demande ({draftType === 'action' ? 'Action' : 'Mot doux'}) *
            </label>
            <textarea
              id="td-prompt"
              rows={3}
              maxLength={240}
              className="input resize-none text-sm leading-relaxed"
              placeholder={
                draftType === 'action'
                  ? 'Ex : Prépare-moi un café chaud demain matin ou envoie-moi une photo qui te fait penser à nous…'
                  : 'Ex : Écris-moi un petit mot doux sur ce que tu aimes dans notre quotidien…'
              }
              value={draftPrompt}
              onChange={(e) => setDraftPrompt(e.target.value)}
            />
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
