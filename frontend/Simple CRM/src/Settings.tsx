import DashboardIcon from "./DashboardIcon";
import { useState } from "react";
import "./Settings.css";
import type { Theme } from "./ThemeToggle";

interface SettingsProps {
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
}

interface SettingsValues {
  workspaceName: string;
  workspaceDescription: string;
  createdDate: string;
  theme: "Light" | "Dark";
  language: string;
  emailAddress: string;
  provider: "Gmail" | "Outlook" | "Custom";
  smtpHost: string;
  smtpPort: string;
  imapHost: string;
  imapPort: string;
}

const defaults: SettingsValues = {
  workspaceName: "Northstar CRM",
  workspaceDescription: "",
  createdDate: "",
  theme: "Light",
  language: "Русский",
  emailAddress: "",
  provider: "Gmail",
  smtpHost: "",
  smtpPort: "587",
  imapHost: "",
  imapPort: "993",
};

function Settings({ theme, onThemeChange }: SettingsProps) {
  const username = localStorage.getItem("username") ?? "";
  const email = localStorage.getItem("email") ?? "";
  const [values, setValues] = useState<SettingsValues>(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem("crm_settings") ?? "{}") };
    } catch {
      return defaults;
    }
  });
  const [saved, setSaved] = useState(false);
  const [mailMessage, setMailMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  function update<Key extends keyof SettingsValues>(key: Key, value: SettingsValues[Key]) {
    setValues((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    localStorage.setItem("crm_settings", JSON.stringify({ ...values, language: "Русский", theme: theme === "dark" ? "Dark" : "Light" }));
    setSaved(true);
  }

  function testEmailConnection() {
    setMailMessage("Для проверки требуется настроенный почтовый сервер.");
  }
return (
    <section className="settings-page">
      <header className="settings-heading">
        <div>
          <h1>Настройки</h1>
        </div>
        <div className="settings-account-chip">
          <span className="settings-account-avatar">{username.charAt(0).toUpperCase() || "?"}</span>
          <span><strong>{username || "Ваш аккаунт"}</strong><small>{email || "Участник"}</small></span>
          <span className="settings-online-dot" />
        </div>
      </header>

      <form className="settings-form" onSubmit={save}>
        <section className="settings-section">
          <div className="settings-section-heading">
            <span className="settings-section-icon"><DashboardIcon name="clients" /></span>
            <div>
              <h2>Профиль</h2>
            </div>
          </div>
          <div className="settings-fields">
            <label className="settings-field">
              <span>Имя пользователя</span>
              <input value={username} readOnly />
            </label>
            <label className="settings-field">
              <span>Почта</span>
              <input type="email" value={email} readOnly placeholder="you@example.com" />
            </label>
            <div className="settings-field settings-avatar-field">
              <span>Аватар</span>
              <div className="settings-avatar-row">
                <div className="settings-avatar">{username.charAt(0).toUpperCase() || "?"}</div>
                <span>Загрузка аватара пока недоступна.</span>
              </div>
            </div>
            <div className="settings-field">
              <span>Пароль</span>
              <button className="settings-secondary-button" type="button" onClick={() => setPasswordMessage("Изменение пароля пока недоступно.")}>Изменить пароль</button>
              {passwordMessage && <span className="settings-inline-message" role="status">{passwordMessage}</span>}
            </div>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-heading">
            <span className="settings-section-icon"><DashboardIcon name="projects" /></span>
            <div>
              <h2>Рабочее пространство</h2>
            </div>
          </div>
          <div className="settings-fields">
            <label className="settings-field">
              <span>Название пространства</span>
              <input value={values.workspaceName} onChange={(event) => update("workspaceName", event.target.value)} />
            </label>
            <label className="settings-field">
              <span>Описание пространства</span>
              <textarea value={values.workspaceDescription} onChange={(event) => update("workspaceDescription", event.target.value)} rows={3} />
            </label>
            <label className="settings-field">
              <span>Дата создания</span>
              <input value={values.createdDate || "Не указана"} readOnly />
            </label>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-heading">
            <span className="settings-section-icon"><DashboardIcon name="settings" /></span>
            <div>
              <h2>Оформление</h2>
            </div>
          </div>
          <div className="settings-fields settings-fields-inline">
            <label className="settings-field">
              <span id="settings-theme-label">Тема</span>
              <select aria-labelledby="settings-theme-label" value={theme === "dark" ? "Dark" : "Light"} onChange={(event) => {
                const nextTheme = event.target.value as SettingsValues["theme"];
                setSaved(false);
                onThemeChange(nextTheme.toLowerCase() as Theme);
              }}>
                <option value="Light">Светлая</option>
                <option value="Dark">Тёмная</option>
              </select>
            </label>
            <label className="settings-field">
              <span>Язык</span>
              <input value="Русский" readOnly />
            </label>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section-heading">
            <span className="settings-section-icon"><DashboardIcon name="bell" /></span>
            <div>
              <h2>Почтовые аккаунты</h2>
            </div>
          </div>
          <div className="settings-fields">
            <label className="settings-field">
              <span>Электронная почта</span>
              <input type="email" value={values.emailAddress} onChange={(event) => update("emailAddress", event.target.value)} placeholder="name@example.com" />
            </label>
            <label className="settings-field">
              <span>Провайдер</span>
              <select value={values.provider} onChange={(event) => update("provider", event.target.value as SettingsValues["provider"])}>
                <option>Gmail</option>
                <option>Outlook</option>
                <option value="Custom">Другой</option>
              </select>
            </label>
            <div className="settings-subheading">Настройки SMTP</div>
            <label className="settings-field">
              <span>Сервер SMTP</span>
              <input value={values.smtpHost} onChange={(event) => update("smtpHost", event.target.value)} placeholder="smtp.example.com" />
            </label>
            <label className="settings-field">
              <span>Порт SMTP</span>
              <input value={values.smtpPort} onChange={(event) => update("smtpPort", event.target.value)} inputMode="numeric" />
            </label>
            <div className="settings-subheading">Настройки IMAP</div>
            <label className="settings-field">
              <span>Сервер IMAP</span>
              <input value={values.imapHost} onChange={(event) => update("imapHost", event.target.value)} placeholder="imap.example.com" />
            </label>
            <label className="settings-field">
              <span>Порт IMAP</span>
              <input value={values.imapPort} onChange={(event) => update("imapPort", event.target.value)} inputMode="numeric" />
            </label>
            <div className="settings-mail-status">
              <span className="settings-status-dot" />
              Соединение отсутствует
            </div>
            {mailMessage && <p className="settings-mail-message" role="status">{mailMessage}</p>}
            <div className="settings-mail-actions">
              <button className="settings-secondary-button" type="button" onClick={testEmailConnection}>Проверить соединение</button>
              <button className="settings-secondary-button" type="button" onClick={() => setMailMessage("Почтовый аккаунт не подключён.")}>Отключить аккаунт</button>
            </div>
          </div>
        </section>

        <footer className="settings-footer">
          <button className="settings-save-button" type="submit">{saved ? "Изменения сохранены" : "Сохранить изменения"}</button>
        </footer>
      </form>
    </section>
  );
}

export default Settings;
