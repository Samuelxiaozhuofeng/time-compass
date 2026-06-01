import { useState } from 'react';
import { listLlmModels, saveLlmSettings } from '../../services/llmSettingsService';
import { isSupabaseConfigured } from '../../services/supabaseClient';

export function SettingsView() {
  const [apiBaseUrl, setApiBaseUrl] = useState('https://api.openai.com/v1');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [models, setModels] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const formDisabled = !isSupabaseConfigured || loading;

  const handleListModels = async () => {
    setLoading(true);
    setStatus(null);

    try {
      const nextModels = await listLlmModels({ apiBaseUrl, apiKey });
      setModels(nextModels);
      setStatus({ type: 'success', text: `读取到 ${nextModels.length} 个模型。` });
    } catch (error) {
      setStatus({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setLoading(true);
    setStatus(null);

    try {
      await saveLlmSettings({ apiBaseUrl, apiKey, model });
      setApiKey('');
      setStatus({ type: 'success', text: '模型配置已保存。' });
    } catch (error) {
      setStatus({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <header className="main-header">
        <p className="eyebrow">Settings</p>
        <h1>设置</h1>
        <p>配置 OpenAI 兼容模型。API Key 只提交给 Edge Function。</p>
      </header>

      <div className="settings-grid">
        <section className="workspace-panel settings-panel">
          <div className="panel-title">Supabase</div>
          <div className="status-row">
            <span className={`status-dot ${isSupabaseConfigured ? 'ready' : 'pending'}`} />
            <span>{isSupabaseConfigured ? '环境变量已配置' : '等待 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY'}</span>
          </div>
          <p className="settings-help">
            前端只使用 Supabase anon key。服务端密钥与部署 token 不应写入仓库。
          </p>
        </section>

        <section className="workspace-panel settings-panel">
          <div className="panel-title">模型配置</div>
          <form className="settings-form" onSubmit={handleSave}>
            <label>
              <span>API URL</span>
              <input
                placeholder="https://api.openai.com/v1"
                value={apiBaseUrl}
                onChange={(event) => setApiBaseUrl(event.target.value)}
                disabled={formDisabled}
              />
            </label>
            <label>
              <span>API Key</span>
              <input
                placeholder="只会提交到 Edge Function"
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                disabled={formDisabled}
              />
            </label>
            <label>
              <span>模型</span>
              <input
                list="llm-models"
                placeholder="gpt-4.1-mini"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                disabled={formDisabled}
              />
            </label>
            <datalist id="llm-models">
              {models.map((modelId) => (
                <option key={modelId} value={modelId} />
              ))}
            </datalist>
            <div className="settings-actions">
              <button
                className="btn btn-ghost"
                type="button"
                onClick={handleListModels}
                disabled={formDisabled || !apiBaseUrl || !apiKey}
              >
                拉取模型
              </button>
              <button
                className="btn btn-primary"
                type="submit"
                disabled={formDisabled || !apiBaseUrl || !apiKey || !model}
              >
                保存配置
              </button>
            </div>
            {status && (
              <p className={`settings-status ${status.type}`}>{status.text}</p>
            )}
          </form>
        </section>
      </div>
    </>
  );
}
