const paths = {
  activity: 'M3 11a9 9 0 1 1 2.4 7 M3 5v6h6 M12 7v5l3 2',
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  clients: 'M4 20v-1a6 6 0 0 1 12 0v1 M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M18 7h3 M18 11h3',
  team: 'M2 20a6 6 0 0 1 12 0 M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M16 4a4 4 0 0 1 0 8 M17 15a5 5 0 0 1 5 5',
  projects: 'M3 7V5a1 1 0 0 1 1-1h5l3 3h8a1 1 0 0 1 1 1v11H3z M3 10h18',
  tasks: 'M19 12v8H4V5h10 M9 11l3 3 9-10',
  finance: 'M3 7h18v13H3z M3 7l14-4v4 M21 12h-6v4h6',
  settings: 'M3 7h6m4 0h8M3 17h10m4 0h4 M13 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  bell: 'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5z M10 20a2 2 0 0 0 4 0',
  plus: 'M12 5v14 M5 12h14', arrow: 'M5 12h14 M14 7l5 5-5 5',
};
export type IconName = keyof typeof paths;
export default function DashboardIcon({ name }: { name: IconName }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
