import { GoalList } from '@/components/goals/GoalList';
import { SidebarShell } from './SidebarShell';

export function Sidebar() {
  return (
    <SidebarShell label="목표">
      <GoalList />
    </SidebarShell>
  );
}
