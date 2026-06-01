import { useState } from 'react';
import { signInWithEmail, signUpWithEmail } from '../../services/authService';

export function AuthView({ onAuthenticated }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setStatus(null);

    try {
      if (mode === 'signin') {
        await signInWithEmail({ email, password });
        onAuthenticated();
        return;
      }

      await signUpWithEmail({ email, password });
      setStatus({ type: 'success', text: '注册请求已提交。若开启邮箱确认，请先完成确认。' });
    } catch (error) {
      setStatus({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <div className="sidebar-brand auth-brand">Time<span>Compass</span></div>
        <h1>{mode === 'signin' ? '登录' : '注册'}</h1>
        <form className="settings-form" onSubmit={handleSubmit}>
          <label>
            <span>Email</span>
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              autoComplete="email"
              required
            />
          </label>
          <label>
            <span>Password</span>
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              minLength={6}
              required
            />
          </label>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? '处理中...' : mode === 'signin' ? '登录' : '注册'}
          </button>
        </form>
        <button
          className="auth-switch"
          type="button"
          onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
        >
          {mode === 'signin' ? '没有账号？注册' : '已有账号？登录'}
        </button>
        {status && <p className={`settings-status ${status.type}`}>{status.text}</p>}
      </section>
    </main>
  );
}
