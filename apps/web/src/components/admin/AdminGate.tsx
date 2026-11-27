import './admin.css';
import { useEffect, useState } from 'react';
import { getActiveSession, logoutAdmin, touchSession, type AdminSession } from '../../lib/adminAuth';
import { useToast } from '../ui';
import { AdminLogin } from './AdminLogin';
import { AdminDashboard } from './AdminDashboard';

export function AdminGate({ onExit }: { onExit: () => void }) {
  const toast = useToast();
  const [session, setSession] = useState<AdminSession | null>(() => getActiveSession());

  // Rafraîchit la session à l'activité et vérifie l'expiration périodiquement
  useEffect(() => {
    if (!session) return;
    const onActivity = () => touchSession();
    window.addEventListener('pointerdown', onActivity);
    window.addEventListener('keydown', onActivity);
    const check = window.setInterval(() => {
      const active = getActiveSession();
      if (!active) {
        setSession(null);
        toast('Session administrateur expirée par inactivité', 'warning');
      }
    }, 15_000);
    return () => {
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.clearInterval(check);
    };
  }, [session, toast]);

  const handleLogout = () => {
    logoutAdmin();
    setSession(null);
    toast('Déconnecté de la console d’administration');
  };

  return (
    <div className="admin-shell min-h-dvh">
      {!session ? (
        <AdminLogin
          onExit={onExit}
          onSuccess={(s) => {
            setSession(s);
            toast(`Session ouverte (${s.login})`, 'success');
          }}
        />
      ) : (
        <AdminDashboard session={session} onLogout={handleLogout} onExit={onExit} />
      )}
    </div>
  );
}
