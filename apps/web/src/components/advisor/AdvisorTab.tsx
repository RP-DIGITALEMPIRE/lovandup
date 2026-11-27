import { useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  FileText,
  Filter,
  Heart,
  MessageSquareText,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Button, Card, EmptyState, FlatSymbolIcon, SectionHeader, useToast } from '../ui';
import { SAMPLE_CHAT } from '../../data/sampleChat';
import { parseWhatsAppExport } from './whatsappParser';
import { localAdvisorProvider, type AdvisorAnalysis } from './analyzer';
import { cx } from '../../lib/utils';
import type { TabScreenProps } from '../../App';

const BAR_COLORS = ['bg-primary', 'bg-success', 'bg-accent', 'bg-ink'];

interface AdvisorProps extends Partial<TabScreenProps> {
  embedded?: boolean;
}

export function AdvisorTab({ embedded = false }: AdvisorProps) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [inputText, setInputText] = useState('');
  const [analysis, setAnalysis] = useState<AdvisorAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const runAnalysis = async (rawText: string, successMessage?: string) => {
    if (!rawText.trim()) return;
    setIsAnalyzing(true);
    await new Promise((r) => window.setTimeout(r, 320));
    const parsed = parseWhatsAppExport(rawText);
    if (parsed.messages.length === 0) {
      toast('Aucun message reconnu. Colle un export WhatsApp ou le format « Prénom: message ».', 'warning');
      setIsAnalyzing(false);
      return;
    }
    const res = await localAdvisorProvider.analyze(parsed);
    setAnalysis(res);
    setIsAnalyzing(false);
    if (successMessage) toast(successMessage, 'success');
  };

  const handleTestSample = () => {
    setInputText(SAMPLE_CHAT);
    void runAnalysis(SAMPLE_CHAT, 'Conversation exemple analysée');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.txt')) {
      toast('Sélectionne un fichier .txt d’export WhatsApp', 'warning');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = (event.target?.result as string) ?? '';
      setInputText(content);
      void runAnalysis(content, `Fichier « ${file.name} » analysé`);
    };
    reader.onerror = () => toast('Impossible de lire ce fichier', 'warning');
    reader.readAsText(file);
    e.target.value = '';
  };

  const reset = () => {
    setInputText('');
    setAnalysis(null);
  };

  return (
    <div className="space-y-5">
      {!embedded ? (
        <SectionHeader
          as="h1"
          eyebrow="Advisor WhatsApp"
          title="Le miroir de votre complicité"
          right={
            analysis && (
              <Button variant="ghost" size="sm" onClick={reset} icon={<RotateCcw size={14} />}>
                Nouveau
              </Button>
            )
          }
        />
      ) : (
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="eyebrow text-primary">Advisor WhatsApp</p>
            <h2 className="section-title text-lg">Le miroir de votre complicité</h2>
          </div>
          {analysis && (
            <Button variant="ghost" size="sm" onClick={reset} icon={<RotateCcw size={14} />}>
              Nouveau
            </Button>
          )}
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-control bg-success/10 px-4 py-3 text-xs leading-relaxed text-success">
        <ShieldCheck size={18} className="mt-0.5 shrink-0" />
        <span>
          <strong>Confidentialité totale :</strong> tes messages sont nettoyés (horodatages, médias omis) et analysés uniquement en local dans ton navigateur.
        </span>
      </div>

      {!analysis ? (
        <Card padding="lg" className="space-y-4">
          <div>
            <label className="label" htmlFor="chat-input">
              Coller une discussion ou importer un export .txt
            </label>
            <textarea
              id="chat-input"
              rows={6}
              className="input resize-none font-mono text-xs leading-relaxed"
              placeholder={`Format WhatsApp ou simple :\n14/11/2026 08:03 - Alex: Merci pour le café\n14/11/2026 08:04 - Sam: Avec plaisir`}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              className="flex-1"
              disabled={!inputText.trim() || isAnalyzing}
              onClick={() => void runAnalysis(inputText, 'Analyse terminée')}
              icon={<Sparkles size={18} className={isAnalyzing ? 'animate-spin' : ''} />}
            >
              {isAnalyzing ? 'Analyse en cours…' : 'Analyser'}
            </Button>

            <input ref={fileRef} type="file" accept=".txt,text/plain" className="hidden" onChange={handleFileUpload} />
            <Button variant="ghost" className="flex-1" onClick={() => fileRef.current?.click()} icon={<Upload size={18} />}>
              Importer un .txt
            </Button>
          </div>

          <div className="border-t border-line pt-3 text-center">
            <button
              type="button"
              onClick={handleTestSample}
              disabled={isAnalyzing}
              className="tap inline-flex items-center gap-1.5 text-xs font-semibold text-primary underline underline-offset-4"
            >
              <FileText size={14} /> Tester avec une conversation exemple
            </button>
          </div>
        </Card>
      ) : (
        <div className="animate-fade-up space-y-6">
          {/* Bandeau métadonnées */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted tabular-nums">
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface px-3 py-1">
              <MessageSquareText size={13} className="text-primary" /> {analysis.meta.totalMessages} messages analysés
            </span>
            {analysis.meta.cleanedItems > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface px-3 py-1">
                <Filter size={12} className="text-success" /> {analysis.meta.cleanedItems} médias/système nettoyés
              </span>
            )}
            {analysis.meta.startDate && analysis.meta.endDate && (
              <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface px-3 py-1">
                <Calendar size={12} className="text-muted" /> {analysis.meta.startDate}
                {analysis.meta.startDate !== analysis.meta.endDate ? ` → ${analysis.meta.endDate}` : ''}
              </span>
            )}
          </div>

          {/* Axe 1 : Dynamique & Équilibre */}
          <section className="space-y-3">
            <h2 className="section-title text-lg">1. Dynamique &amp; Équilibre</h2>
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                <div className="min-w-0">
                  <p className="eyebrow text-primary">Tonalité globale</p>
                  <p className="font-serif text-xl font-semibold text-ink">{analysis.tone}</p>
                </div>
                <div className="flex h-12 shrink-0 items-center justify-center rounded-control bg-primary/10 px-3 font-serif text-xl font-bold text-primary tabular-nums">
                  {analysis.toneScore}%
                </div>
              </div>

              <p className="text-sm leading-relaxed text-muted">{analysis.toneDescription}</p>

              <div className="space-y-3">
                <p className="label mb-1">Répartition de la parole</p>
                <div className="flex h-3 w-full overflow-hidden rounded-pill bg-track">
                  {analysis.shares.map((share, idx) => (
                    <div
                      key={share.name}
                      className={cx('h-full transition-all duration-500', BAR_COLORS[idx % BAR_COLORS.length])}
                      style={{ width: `${share.percentage}%` }}
                      title={`${share.name} : ${share.percentage}%`}
                    />
                  ))}
                </div>
                <div className="space-y-2">
                  {analysis.shares.map((share, idx) => (
                    <div key={share.name} className="flex items-center justify-between text-xs font-semibold">
                      <span className="flex items-center gap-2">
                        <span className={cx('h-2.5 w-2.5 rounded-full', BAR_COLORS[idx % BAR_COLORS.length])} />
                        <span className="text-ink">{share.name}</span>
                      </span>
                      <span className="tabular-nums text-muted">
                        <b className="text-ink">{share.percentage}%</b> · {share.count} msg ({share.wordCount} mots)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </section>

          {/* Axe 2 : Sujets récurrents & Frictions */}
          <section className="space-y-3">
            <h2 className="section-title text-lg">2. Sujets récurrents &amp; Frictions</h2>
            {analysis.frictions.length === 0 ? (
              <EmptyState icon={<Sparkles size={22} />} title="Aucun point de friction saillant">
                Les échanges sont fluides et sans thématique de tension récurrente.
              </EmptyState>
            ) : (
              <div className="grid gap-3">
                {analysis.frictions.map((frict) => (
                  <Card key={frict.id} className="flex items-start gap-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-primary/10 text-primary">
                      <FlatSymbolIcon name={frict.iconKey} size={19} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-ink">{frict.topic}</h3>
                        <span className="shrink-0 rounded-pill bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary tabular-nums">
                          {frict.frequency} mention{frict.frequency > 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{frict.description}</p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Axe 3 : Pépites Positives */}
          <section className="space-y-3">
            <h2 className="section-title text-lg">3. Pépites Positives</h2>
            {analysis.nuggets.length === 0 ? (
              <EmptyState icon={<Heart size={22} />} title="Peu de mots doux repérés ici">
                Cet extrait est surtout pratique — pensez à glisser un petit mot tendre dans la journée.
              </EmptyState>
            ) : (
              <div className="grid gap-2.5">
                {analysis.nuggets.map((nug, i) => (
                  <Card key={i} className="space-y-2 border-l-4 border-l-success">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-success">
                        <Heart size={13} className="fill-success" /> {nug.tag}
                      </span>
                      <span className="text-[11px] font-medium text-muted">par {nug.sender}</span>
                    </div>
                    <p className="font-serif text-[15px] italic leading-snug text-ink">« {nug.quote} »</p>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Axe 4 : Plan d'action */}
          <section className="space-y-3">
            <h2 className="section-title text-lg">4. Plan d’action concret</h2>
            <div className="space-y-3">
              {analysis.actions.map((act, idx) => (
                <Card key={act.id} className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-control bg-accent/18 text-accent">
                    <FlatSymbolIcon name={act.iconKey} size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Conseil {idx + 1}</p>
                    <h3 className="font-semibold text-ink">{act.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{act.detail}</p>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <Button variant="ghost" block onClick={reset} icon={<ArrowRight size={16} />}>
            Analyser une autre discussion
          </Button>
        </div>
      )}
    </div>
  );
}
