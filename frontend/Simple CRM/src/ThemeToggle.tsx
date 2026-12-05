export type Theme = 'light' | 'dark';

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
}

function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={onToggle}
      aria-label={`Переключить на ${isDark ? 'светлую' : 'тёмную'} тему`}
      title={`Переключить на ${isDark ? 'светлую' : 'тёмную'} тему`}
    >
      <span className="theme-toggle-icon" aria-hidden="true">{isDark ? '☼' : '☾'}</span>
      <span>{isDark ? 'Светлая тема' : 'Тёмная тема'}</span>
    </button>
  );
}

export default ThemeToggle;
