import { GitMerge, Pencil, Plus } from 'lucide-react';

export function PendingNodePanel({ nodes }) {
  return (
    <section className="workspace-panel pending-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Pending Nodes</p>
          <h2>待确认节点</h2>
        </div>
        <span className="count-pill">{nodes.length}</span>
      </div>

      {nodes.length === 0 ? (
        <p className="muted-line">没有待确认节点。新的分类会在日志解析后出现在这里。</p>
      ) : (
        <div className="pending-list">
          {nodes.map((node) => (
            <article key={node.id} className="pending-item">
              <div>
                <h3>{node.name}</h3>
                <p>{node.tags?.slice(0, 3).join(' / ') || '等待确认分类路径'}</p>
              </div>
              <div className="pending-actions" aria-label={`${node.name} actions`}>
                <button className="icon-btn" type="button" title="接受节点">
                  <Plus size={15} />
                </button>
                <button className="icon-btn" type="button" title="重命名节点">
                  <Pencil size={15} />
                </button>
                <button className="icon-btn" type="button" title="合并到已有节点">
                  <GitMerge size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
