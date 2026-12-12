import { useEffect, useRef } from 'react';
import './NorthstarScene.css';

export default function NorthstarScene({ route = false }: { route?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = panel.current;
    if (!host) return;

    const desktop = window.matchMedia('(min-width: 801px)');
    let generation = 0;
    let dispose: (() => void) | undefined;

    function syncScene() {
      const current = ++generation;
      dispose?.();
      dispose = undefined;
      if (desktop.matches && host) {
        const load = route ? import('./projectRoute') : import('./projectAssembly');
        void load.then(({ mountProject }) => {
          if (current === generation) dispose = mountProject(host);
        });
      }
    }

    syncScene();
    desktop.addEventListener('change', syncScene);
    return () => {
      generation++;
      desktop.removeEventListener('change', syncScene);
      dispose?.();
    };
  }, [route]);

  return <div ref={panel} className={route ? "project-route" : "northstar-scene"} aria-hidden="true" />;
}
