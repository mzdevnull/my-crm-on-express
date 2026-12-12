import { API_URL } from './api';
import { useState } from 'react';
import AuthLayout from './AuthLayout';
import type { Theme } from './ThemeToggle';
interface User {
  username: string;
  email: string
}

interface LoginProps {
  theme: Theme;
  onToggleTheme: () => void;
  onLogin: (user: User) => void;
  onSwitchToRegister: () => void;
}
function Login({ theme, onToggleTheme, onLogin, onSwitchToRegister }: LoginProps) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [result, setResult] = useState('');
  

  const handleLogin = async (user: string, emailAddress: string, pass: string) => {
    if (!user || !emailAddress || !pass) {
      setResult('Пожалуйста, заполните все поля');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: user.trim(),
          email: emailAddress.trim(),
          password: pass,
        }),
      });

      const data = await response.json();

     if (!response.ok) {
  setResult(data.error || 'Ошибка входа');
} else {
  localStorage.setItem('token', data.token);

  setResult('Вход выполнен');
  onLogin({ username: data.username, email: emailAddress.trim() });
}
    } catch (error) {
      setResult('Ошибка соединения с сервером');
    }
  };

  return (
    <AuthLayout
      theme={theme}
      onToggleTheme={onToggleTheme}
      title="Войти в аккаунт"
      description="Введите свои данные для доступа к CRM."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleLogin(username, email, password);
        }}
      >
        <div className="auth-field">
          <label htmlFor="login-username">Имя пользователя</label>

          <input
            id="login-username"
            type="text"
            placeholder="Введите имя пользователя"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="login-email">Электронная почта</label>
          <input
            id="login-email"
            type="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div className="auth-field">
          <div className="auth-field-heading">
            <label htmlFor="password">Пароль</label>
            <a href="#">Забыли пароль?</a>
          </div>

          <input
            id="password"
            type="password"
            placeholder="Введите пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        <div className="auth-remember">
          <input type="checkbox" id="remember" />
          <label htmlFor="remember">Запомнить меня</label>
        </div>

        <button type="submit" className="auth-submit">
          Войти в CRM
          <span>→</span>
        </button>
      </form>

      {result && <p role="status" className="auth-result">{result}</p>}

      <div className="auth-divider"></div>

      <p className="auth-help">
        Нет доступа? Обратитесь к администратору.
      </p>

      <div className="auth-switch">
        <span>Нет аккаунта?</span>
        <button type="button" onClick={onSwitchToRegister}>
          Создать аккаунт
        </button>
      </div>
    </AuthLayout>
  );
}

export default Login;
