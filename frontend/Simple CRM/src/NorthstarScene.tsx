import { useEffect, useRef } from 'react';
import './NorthstarScene.css';

export default function NorthstarScene() {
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
        void import('./projectAssembly').then(({ mountProject }) => {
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
  }, []);

  return <div ref={panel} className="northstar-scene" aria-hidden="true" />;
}
