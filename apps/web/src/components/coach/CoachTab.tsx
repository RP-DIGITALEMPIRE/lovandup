/** @lovandup-feature:coach */
import { useState } from 'react';
import { Flame, HeartHandshake, MessagesSquare } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { isDisputeActive } from '../../data/fightclub';
import { SectionHeader, Segmented } from '../ui';
import { FightClubTab } from '../fightclub/FightClubTab';
import { AdvisorTab } from '../advisor/AdvisorTab';
import type { TabScreenProps } from '../../App';

type CoachView = 'fightclub' | 'advisor';

export function CoachTab({ isActive }: TabScreenProps) {
  const { state } = useApp();
  const [view, setView] = useState<CoachView>('fightclub');

  const openDisputes = state.disputes.filter((d) => isDisputeActive(d.status)).length;

  return (
    <div className="w-full min-w-0 space-y-5">
      <SectionHeader
        as="h1"
        eyebrow="Coach relationnel"
        title="Comprendre, apaiser, grandir"
        right={
          <span className="grid h-9 w-9 place-items-center rounded-control bg-primary/10 text-primary">
            <HeartHandshake size={18} />
          </span>
        }
      />

      <Segmented
        size="sm"
        value={view}
        onChange={setView}
        options={[
          {
            value: 'fightclub',
            label: (
              <>
                <Flame size={13} /> FightClub
                {openDisputes > 0 && (
                  <span className="ml-0.5 rounded-pill bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary">
                    {openDisputes}
                  </span>
                )}
              </>
            ),
          },
          {
            value: 'advisor',
            label: (
              <>
                <MessagesSquare size={13} /> Advisor
              </>
            ),
          },
        ]}
      />

      <div hidden={view !== 'fightclub'} className={view === 'fightclub' ? 'animate-fade-up' : undefined}>
        <FightClubTab isActive={isActive && view === 'fightclub'} embedded />
      </div>

      <div hidden={view !== 'advisor'} className={view === 'advisor' ? 'animate-fade-up' : undefined}>
        <AdvisorTab isActive={isActive && view === 'advisor'} embedded />
      </div>
    </div>
  );
}
