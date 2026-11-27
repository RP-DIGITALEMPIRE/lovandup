/** @lovandup-feature:moments */
import { Storyline } from './Storyline';
import type { TabScreenProps } from '../../App';

export function MomentsTab(_props: TabScreenProps) {
  return (
    <div className="w-full min-w-0 animate-fade-up">
      <Storyline />
    </div>
  );
}
