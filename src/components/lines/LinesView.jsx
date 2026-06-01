import { Plus } from 'lucide-react';

export function LinesView({ lines }) {
  return (
    <>
      <header className="main-header">
        <h1>能力线</h1>
        <p>每条线代表一个长期成长方向，下面挂着你定义的原子动作</p>
      </header>

      <div className="lines-grid">
        {lines.map((line) => (
          <div key={line.id} className="line-card">
            <div className="line-card-header">
              <div className="line-card-name">
                <div className="line-dot" style={{ background: line.color }} />
                {line.name}
              </div>
              <button className="btn btn-ghost btn-sm" type="button">
                <Plus size={14} className="btn-icon" /> 原子动作
              </button>
            </div>
            <div className="line-card-desc">{line.desc}</div>
            <div className="atom-list">
              {line.atoms.map((atom) => (
                <span key={atom} className="atom-chip">{atom}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
