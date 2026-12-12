import { API_URL } from './api';
import { useState } from 'react';
import AuthLayout from './AuthLayout';
import type { Theme } from './ThemeToggle';

interface RegisterProps {
  theme: Theme;
  onToggleTheme: () => void;
  onSwitchToLogin: () => void;
  onLogin: (user: User) => void;
  onResult: (value: string) => void;
}
interface User {
  username: string;
  email?: string;
}

function Register({ theme, onToggleTheme, onSwitchToLogin, onLogin, onResult }: RegisterProps) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [result, setResult] = useState('');
  
  

  const handleRegister = async (user: string, emailAddress: string, pass: string) => {
    if (!user || !emailAddress || !pass) {
      setResult('Пожалуйста, заполните все поля');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: user,
          email: emailAddress.trim(),
          password: pass,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setResult(data.error || 'Ошибка регистрации');
      } else {
        onResult(data.username);

        const loginResponse = await fetch(`${API_URL}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: user.trim(), email: emailAddress.trim(), password: pass }),
        });
        const loginData = await loginResponse.json();

        if (!loginResponse.ok) {
          setResult('Регистрация выполнена. Войдите в аккаунт.');
          return;
        }

        localStorage.setItem('token', loginData.token);
        onLogin({ username: loginData.username, email: loginData.email ?? emailAddress.trim() });
      }
    } catch (error) {
      setResult('Ошибка соединения с сервером');
    }
  };

  return (
    <AuthLayout
      theme={theme}
      onToggleTheme={onToggleTheme}
      title="Создать аккаунт"
      description="Введите данные для регистрации в CRM."
    >
      <form onSubmit={(event) => {
        event.preventDefault();
        handleRegister(username, email, password);
      }}>
        <div className="auth-field">
          <label htmlFor="register-email">Электронная почта</label>
          <input
            id="register-email"
            type="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-username">Имя пользователя</label>
          <input
            id="register-username"
            autoComplete="username"
            placeholder="Введите имя пользователя"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-password">Пароль</label>
          <input
            id="register-password"
            autoComplete="new-password"
            placeholder="Придумайте пароль"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button className="auth-submit" type="submit">
          Создать аккаунт
          <span>→</span>
        </button>
      </form>

      {result && (
        <p role="status" className="auth-result">
          {result}
        </p>
      )}

      <div className="auth-switch">
        <span>Уже есть аккаунт?</span>
        <button type="button" onClick={onSwitchToLogin}>
          Войти
        </button>
      </div>
    </AuthLayout>
  );
}

export default Register;
