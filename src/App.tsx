import { useEffect } from 'react';
import { Layout } from '@/components/layout/Layout';
import { GoalForm } from '@/components/goals/GoalForm';
import { NewYearDialog } from '@/components/goals/NewYearDialog';
import { TodoModal } from '@/components/todos/TodoModal';
import { StorageBanner, ToastHost } from '@/components/ui/toast';
import { useUIStore, THEME_KEY } from '@/stores/uiStore';
import { connectStorageSync, useDataStore } from '@/stores/dataStore';

function App() {
  useEffect(() => {
    // 다른 탭의 저장을 즉시 반영 (데이터·테마)
    const disconnect = connectStorageSync(useDataStore, window);
    const onThemeStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) useUIStore.getState().syncThemeFromStorage();
    };
    window.addEventListener('storage', onThemeStorage);

    // 탭을 켜 둔 채 날짜·연도가 바뀌는 경우
    const refresh = () => useUIStore.getState().refreshToday();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);

    return () => {
      disconnect();
      window.removeEventListener('storage', onThemeStorage);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return (
    <>
      <Layout />
      <GoalForm />
      <TodoModal />
      <NewYearDialog />
      <StorageBanner />
      <ToastHost />
    </>
  );
}

export default App;
