import { useEffect, useRef } from "react";

// Lightweight animated fallback for browsers without WebGL2.
function renderLens(canvas: HTMLCanvasElement) {
  const ctx=canvas.getContext("2d");
  if (!ctx) return;
  const size=canvas.height/2;
  return (time:number)=>{
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.translate(canvas.width/2,size);
    ctx.scale(size,size);
    ctx.rotate(-.16-.024*Math.sin(time*.0003));
    ctx.beginPath();
    ctx.arc(0,0,.48,0,Math.PI*2);
    ctx.fillStyle="black";
    ctx.fill();
    ctx.strokeStyle="#ddd";
    ctx.lineWidth=.007;
    ctx.stroke();
    for(let i=0;i<180;i++){
      const r=.59+1.55*i/180;
      ctx.strokeStyle="rgba(255,255,255,"+(.58*Math.exp(-2.6*(r-.59))*(.7+.3*Math.sin(i*31+time*.001)))+")";
      for(const branch of [1,-1,0]){
        ctx.beginPath();
        for(let j=0;j<=96;j++){
          const a=Math.PI*j/96,x=r*Math.cos(a),z=r*Math.sin(a);
          const b=.248-x*x;
          const y=branch ? -branch*Math.sqrt((b+Math.sqrt(b*b+.014))/2+(branch>0?.115:.016)*z*z) : z*.12;
          ctx.lineTo(x,y);
        }
        ctx.stroke();
      }
    }
  };
}

export function BlackHole() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext("webgl2", { antialias: false, alpha: true });
    if (context) {
      let cancelled = false;
      let dispose: (() => void) | undefined;
      void import("./blackHole").then(({ mountBlackHole }) => {
        if (!cancelled) dispose = mountBlackHole(canvas, context);
      });
      return () => {
        cancelled = true;
        dispose?.();
      };
    }

    canvas.dataset.ready = "true";
    // Keep an animated software rendering for devices without WebGL2.
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let draw: ReturnType<typeof renderLens>;
    let timer: number | undefined;
    let visible = false;
    function sync() {
      clearInterval(timer);
      if (!visible || document.hidden) return;
      draw ??= renderLens(canvas);
      draw?.(performance.now());
      if (!motion.matches) {
        timer = window.setInterval(() => draw?.(performance.now()), navigator.hardwareConcurrency <= 4 ? 160 : 90);
      } else {
        canvas.style.removeProperty("translate");
      }
    }
    function follow(event: PointerEvent) {
      if (!visible || motion.matches || event.pointerType !== "mouse") return;
      const x = event.clientX / innerWidth - .5, y = event.clientY / innerHeight - .5;
      canvas.style.translate = `${x * 22}px ${y * 14}px`;
    }
    function reset() { canvas.style.removeProperty("translate"); }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    window.addEventListener("pointermove", follow);
    window.addEventListener("blur", reset);
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("blur", reset);
      document.documentElement.removeEventListener("pointerleave", reset);
    };
  }, []);
  return <canvas className="black-hole" width={900} height={400} ref={ref} aria-hidden="true" />;
}
