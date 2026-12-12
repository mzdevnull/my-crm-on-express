import type { ReactNode } from 'react';
import NorthstarScene from './NorthstarScene';
import ThemeToggle, { type Theme } from './ThemeToggle';
import './auth.css';

interface AuthLayoutProps {
  theme: Theme;
  onToggleTheme: () => void;
  title: string;
  description: string;
  children: ReactNode;
}

export default function AuthLayout({ theme, onToggleTheme, title, description, children }: AuthLayoutProps) {
  return (
    <main className="auth-page" lang="ru">
      <div className="auth-theme-toggle"><ThemeToggle theme={theme} onToggle={onToggleTheme} /></div>
      <section className="auth-entry" aria-labelledby="auth-title">
        <div className="auth-sheet">
          <div className="auth-brand"><span aria-hidden="true">N</span>Northstar CRM</div>
          <h1 id="auth-title">{title}</h1>
          <p className="auth-description">{description}</p>
          {children}
        </div>
      </section>
      <aside className="auth-art">
        <NorthstarScene />
        <p>Клиенты, проекты и команда в одном месте</p>
      </aside>
    </main>
  );
}
