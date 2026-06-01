import { CircleDot, GitBranch, Moon } from 'lucide-react';
import { getDashboardStats } from '../../utils/treeAnalytics';
import { NodeList } from './NodeList';
import { PendingNodePanel } from './PendingNodePanel';

export function SkillTreeView({
  entries,
  nodes,
  onAcceptPendingNode,
  onRememberPreference,
  preferenceStatus,
  preferenceTargets,
}) {
  const { activeNodes, dormantNodes, nodeStats, pendingNodes, totals } = getDashboardStats(nodes, entries);
  const systemNodes = nodeStats.filter((node) => node.level === 1);

  return (
    <>
      <header className="main-header">
        <p className="eyebrow">Skill Tree</p>
        <h1>技能树</h1>
        <p>主分类承载经验值，标签保留跨域属性。待确认节点不会阻断继续记录。</p>
      </header>

      <section className="tree-hero">
        <div>
          <p className="eyebrow">Structure</p>
          <h2>{totals.nodes} 个活跃节点</h2>
          <p>当前记录共映射 {Math.round(totals.minutes)} 分钟，累计 {Math.round(totals.exp)} EXP。</p>
        </div>
        <div className="tree-orbit" aria-hidden="true">
          {systemNodes.map((node, index) => (
            <span
              key={node.id}
              className={`tree-orbit-node node-${index}`}
              style={{ '--node-color': node.color }}
            >
              {node.name}
            </span>
          ))}
        </div>
      </section>

      <div className="tree-layout">
        <section className="workspace-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Active</p>
              <h2><CircleDot size={18} /> 活跃节点</h2>
            </div>
          </div>
          <NodeList nodes={activeNodes} emptyText="暂无活跃节点。写入日志后会在这里生成结构。" />
        </section>

        <PendingNodePanel
          nodes={pendingNodes}
          onAccept={onAcceptPendingNode}
          onRemember={onRememberPreference}
          preferenceStatus={preferenceStatus}
          targetNodes={preferenceTargets}
        />

        <section className="workspace-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Dormant</p>
              <h2><Moon size={18} /> 休眠节点</h2>
            </div>
          </div>
          <NodeList nodes={dormantNodes} emptyText="还没有连续 14 天无投入的节点。" />
        </section>

        <section className="workspace-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Domains</p>
              <h2><GitBranch size={18} /> 一级域</h2>
            </div>
          </div>
          <NodeList nodes={systemNodes} emptyText="系统一级域尚未载入。" />
        </section>
      </div>
    </>
  );
}
