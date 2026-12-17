import { useEffect, useRef } from "react";

// Paint once per viewport size. Only transforms and a few bright points animate.
function paint(canvas: HTMLCanvasElement, near: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const compact = canvas.parentElement?.hasAttribute("data-compact");
  const budget = compact ? 1300000 : 3600000;
  const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(budget / (w*h)));
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.scale(ratio, ratio);
  let seed = near ? 123 : 7701;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const count = Math.min(compact ? 950 : 2400, w*h / (near ? 6000 : 1120));
  for (let i=0; i<count; i++) {
    const x = random()*w, y = random()*h, strength = random()**3;
    const radius = (near ? .55 : .32) + strength * (near ? .64 : .43);
    ctx.fillStyle = "white";
    ctx.globalAlpha = (near ? .36 : .14) + strength*.54;
    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.fill();
    if (radius > .94) {
      const haze = ctx.createRadialGradient(x,y,0,x,y,5);
      haze.addColorStop(0,"#ffffff55");
      haze.addColorStop(1,"#ffffff00");
      ctx.fillStyle = haze;
      ctx.fillRect(x-5,y-5,10,10);
    }
  }
}

export default function Starfield() {
  const sky = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = sky.current!;
    const layers = node.querySelectorAll("canvas");
    const observer = new ResizeObserver(() => layers.forEach((canvas,i) => paint(canvas,i === 1)));
    observer.observe(node);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    // Sample startup only. Animation stays on the compositor afterwards.
    let sample = 0, last = 0, slow = 0, count = 0;
    function measure(now: number) {
      if (last && now-last > 45 && !document.hidden) slow++;
      last = now;
      if (slow >= 8 || navigator.hardwareConcurrency <= 4) {
        node.dataset.compact = "";
        layers.forEach((canvas,i) => paint(canvas,i === 1));
      } else if (++count < 90) sample = requestAnimationFrame(measure);
    }
    if (!reduced.matches) sample = requestAnimationFrame(measure);
    let frame = 0;
    function move(x: number, y: number) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        layers.forEach((canvas,i) => {
          const depth = i ? 14 : 5;
          canvas.style.translate = (x*depth)+"px "+(y*depth)+"px";
        });
      });
    }
    function follow(event: PointerEvent) {
      if (!reduced.matches && event.pointerType === "mouse")
        move(.5-event.clientX/innerWidth,.5-event.clientY/innerHeight);
    }
    function reset() { move(0,0); }
    window.addEventListener("pointermove",follow,{passive:true});
    document.documentElement.addEventListener("pointerleave",reset);
    window.addEventListener("blur",reset);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(sample);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove",follow);
      document.documentElement.removeEventListener("pointerleave",reset);
      window.removeEventListener("blur",reset);
    };
  },[]);
  return <div className="starfield" aria-hidden="true" ref={sky}>
    <canvas /><canvas />
    {Array.from({length:18},(_,i) => <i key={i} style={{
      left: (i*37+7)%98+"%", top: (i*23+4)%96+"%",
      animationDelay: -i*1.7+"s", animationDuration: (4+i%6)+"s"
    }}/>)}
  </div>;
}
