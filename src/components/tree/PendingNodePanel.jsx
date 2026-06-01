import { useMemo, useState } from 'react';
import { Check, GitMerge } from 'lucide-react';

export function PendingNodePanel({
  nodes,
  onAccept,
  onRemember,
  preferenceStatus,
  targetNodes = [],
}) {
  const [drafts, setDrafts] = useState({});

  const targetMap = useMemo(
    () => new Map(targetNodes.map((node) => [node.id, node])),
    [targetNodes],
  );

  const updateDraft = (nodeId, patch) => {
    setDrafts((current) => ({
      ...current,
      [nodeId]: {
        ...current[nodeId],
        ...patch,
      },
    }));
  };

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
            <PendingNodeItem
              key={node.id}
              draft={drafts[node.id]}
              node={node}
              onAccept={onAccept}
              onRemember={onRemember}
              onUpdateDraft={updateDraft}
              targetMap={targetMap}
              targetNodes={targetNodes}
            />
          ))}
        </div>
      )}
      {preferenceStatus && (
        <p className={`settings-status ${preferenceStatus.type}`}>{preferenceStatus.text}</p>
      )}
    </section>
  );
}

function PendingNodeItem({
  draft,
  node,
  onAccept,
  onRemember,
  onUpdateDraft,
  targetMap,
  targetNodes,
}) {
  const selectedTargetId = draft?.targetId || getSuggestedTargetId(node, targetNodes);
  const selectedTarget = targetMap.get(selectedTargetId) || targetNodes[0];
  const note = draft?.note || '';

  return (
    <article className="pending-item">
      <div className="pending-copy">
        <h3>{node.name}</h3>
        <p>{node.path?.join(' / ') || node.tags?.slice(0, 3).join(' / ') || '等待确认分类路径'}</p>
      </div>

      <div className="preference-editor">
        <label>
          <span>归入</span>
          <select
            value={selectedTarget?.id || ''}
            onChange={(event) => onUpdateDraft(node.id, { targetId: event.target.value })}
          >
            {targetNodes.map((target) => (
              <option key={target.id} value={target.id}>
                {target.path.join(' / ')}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>记忆规则</span>
          <textarea
            placeholder="例如：无字幕 anime 观看属于日语输入。"
            rows={2}
            value={note}
            onChange={(event) => onUpdateDraft(node.id, { note: event.target.value })}
          />
        </label>
        <div className="pending-actions">
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => onAccept(node)}>
            <Check size={14} className="btn-icon" /> 接受为新节点
          </button>
          <button
            className="btn btn-primary btn-sm"
            type="button"
            onClick={() => onRemember({ sourceNode: node, targetNode: selectedTarget, note })}
            disabled={!selectedTarget}
          >
            <GitMerge size={14} className="btn-icon" /> 记住规则
          </button>
        </div>
      </div>
    </article>
  );
}

function getSuggestedTargetId(node, targetNodes) {
  const source = `${node.name} ${node.path?.join(' ') || ''}`.toLowerCase();

  if ((source.includes('日语') || source.includes('anime')) && targetNodes.some((target) => target.id === 'jp-input')) {
    return 'jp-input';
  }

  return targetNodes[0]?.id || '';
}
