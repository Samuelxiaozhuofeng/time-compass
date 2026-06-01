import { NodeStatusBadge } from './NodeStatusBadge';

export function NodeList({ nodes, emptyText }) {
  if (nodes.length === 0) {
    return <p className="muted-line">{emptyText}</p>;
  }

  return (
    <div className="node-list">
      {nodes.map((node) => (
        <article key={node.id} className="node-row">
          <div className="node-row-main">
            <span className="node-color" style={{ background: node.color }} />
            <div>
              <div className="node-row-title">{node.name}</div>
              <div className="node-row-meta">
                {Math.round(node.totalMinutes || 0)} min · {Math.round(node.totalExp || 0)} EXP · {node.stage}
              </div>
            </div>
          </div>
          <NodeStatusBadge status={node.status} />
        </article>
      ))}
    </div>
  );
}
