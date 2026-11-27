import { useEffect, useState } from 'react';
import { getPartnerSession, logoutPartner, type PartnerSession } from '../../lib/partnerAuth';
import { ensurePartnersSeeded } from '../../store/partnersStore';
import { useToast } from '../ui';
import { PartnerLogin } from './PartnerLogin';
import { PartnerDashboard } from './PartnerDashboard';

export function PartnerGate({ onExit }: { onExit: () => void }) {
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<PartnerSession | null>(() => getPartnerSession());

  useEffect(() => {
    void ensurePartnersSeeded().then(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper text-sm font-semibold text-muted">
        Chargement du Portail Partenaires…
      </div>
    );
  }

  if (!session) {
    return (
      <PartnerLogin
        onExit={onExit}
        onSuccess={(s) => {
          setSession(s);
          toast(`Bienvenue sur votre espace Pro, ${s.businessName}`, 'success');
        }}
      />
    );
  }

  return (
    <PartnerDashboard
      session={session}
      onExit={onExit}
      onLogout={() => {
        logoutPartner();
        setSession(null);
        toast('Déconnecté de l’Espace Partenaire');
      }}
    />
  );
}
