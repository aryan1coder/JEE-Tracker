import { useEffect, useState } from 'react';

export function usePwaUpdate() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updateSwFn, setUpdateSwFn] = useState<(() => Promise<void>) | null>(
    null,
  );

  useEffect(() => {
    let mounted = true;
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (!mounted) return;
        const updateSW = registerSW({
          onNeedRefresh() {
            setNeedRefresh(true);
          },
          onOfflineReady() {
            // App shell cached for offline use
          },
        });
        setUpdateSwFn(() => () => updateSW(true));
      })
      .catch(() => {
        // Ignored in test / non-PWA environments
      });
    return () => {
      mounted = false;
    };
  }, []);

  const applyUpdate = async () => {
    if (updateSwFn) {
      await updateSwFn();
    }
    setNeedRefresh(false);
  };

  return { needRefresh, applyUpdate, dismissUpdate: () => setNeedRefresh(false) };
}
