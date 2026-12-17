import { useEffect, useState } from "react";
import type { ActivityRecord } from "./Activity";

// The server has no dates for archived rows. Only live notifications have a local display time.
const arrivals = new WeakMap<ActivityRecord, number>();
export function ArrivalClock({ events }: { events: ActivityRecord[] }) {
  useEffect(() => {
    for (const item of events) {
      if (item.id != null || arrivals.has(item)) break;
      arrivals.set(item, Date.now());
    }
  }, [events]);
  return null;
}

const clock = new Intl.DateTimeFormat("ru", { hour: "2-digit", minute: "2-digit" });
export function EventTime({ item }: { item: ActivityRecord }) {
  const [stamp] = useState(() => arrivals.get(item) ?? (item.id == null ? Date.now() : null));
  return stamp ? <time title="Время получения" dateTime={new Date(stamp).toISOString()}>{clock.format(stamp)}</time>
    : <span className="undated">Без даты</span>;
}

export default function OrbitStats({events}: {events: ActivityRecord[]}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const bins: number[] = Array(30).fill(0);
  for (const item of events) {
    if (item.id != null) continue;
    const age = Math.max(0, Math.floor((now - (arrivals.get(item) ?? now)) / 60000));
    if (age < bins.length) bins[29-age]++;
  }
  const max = Math.max(...bins, 1);
  let path = "M0 " + (78 - bins[0]*70/max);
  bins.slice(1).forEach((value,i) => {
    path += ` C${i*20+10} ${78-bins[i]*70/max} ${i*20+10} ${78-value*70/max} ${i*20+20} ${78-value*70/max}`;
  });
  return <section className="orbit-chart">
    <header><h2>Активность</h2><span>За 30 минут</span></header>
    <p>Уведомления в этом сеансе · <b>{bins.reduce((sum,n) => sum+n,0)}</b></p>
    <svg viewBox="0 0 580 90" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="trail"><stop stopColor="#777777"/><stop offset="1" stopColor="#eeeeee"/></linearGradient>
        <linearGradient id="haze" x2="0" y2="1"><stop stopColor="#999999" stopOpacity=".4"/><stop offset="1" stopColor="#999999" stopOpacity="0"/></linearGradient>
      </defs>
      <path d="M0 10H580 M0 44H580 M0 78H580" stroke="currentColor" opacity=".18" strokeDasharray="4 5"/>
      <path d={path+" V90 H0 Z"} fill="url(#haze)"/>
      <path className="trail" d={path} fill="none" stroke="url(#trail)" strokeWidth="2.5" pathLength="1"/>
      <circle cx="580" cy={78-bins[29]*70/max} r="4" fill="#ffffff"/>
    </svg>
    <footer>{[30,20,10,0].map(n => <span key={n}>{n ? clock.format(now-n*60000) : "Сейчас"}</span>)}</footer>
  </section>;
}
