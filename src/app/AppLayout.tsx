import { RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { BottomNav } from '../components/layout/BottomNav';
import { TopHeader } from '../components/layout/TopHeader';
import { Button } from '../components/ui/Button';
import { usePwaUpdate } from '../hooks/usePwaUpdate';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { needRefresh, applyUpdate, dismissUpdate } = usePwaUpdate();

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-slate-900">
      <TopHeader />

      {needRefresh && (
        <div className="mx-auto mt-2 max-w-3xl px-3 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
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

      <main className="mx-auto max-w-3xl px-3 pt-4 pb-24 sm:px-4">
        {children}
      </main>

      <BottomNav />
    </div>
  );
}
