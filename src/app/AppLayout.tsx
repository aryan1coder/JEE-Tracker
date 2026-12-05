import { RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { BottomNav } from '../components/layout/BottomNav';
import { Sidebar } from '../components/layout/Sidebar';
import { TopHeader } from '../components/layout/TopHeader';
import { Button } from '../components/ui/Button';
import { usePwaUpdate } from '../hooks/usePwaUpdate';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { needRefresh, applyUpdate, dismissUpdate } = usePwaUpdate();
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-dvh text-slate-100">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader />

        {needRefresh && (
          <div className="mx-auto mt-3 w-full max-w-5xl px-3 sm:px-5">
            <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl border-cyan-400/35 px-3.5 py-2.5 text-xs text-cyan-100">
              <span className="font-medium">
                A new version of JEE Command Center is ready.
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={dismissUpdate}>
                  Later
                </Button>
                <Button size="sm" onClick={() => void applyUpdate()}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Update
                </Button>
              </div>
            </div>
          </div>
        )}

        <main
          key={pathname}
          className="animate-page-enter mx-auto w-full max-w-5xl flex-1 px-3 pt-4 pb-24 sm:px-5 md:pb-10"
        >
          {children}
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
