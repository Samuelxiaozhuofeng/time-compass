import { GitBranch, Moon, Sparkles } from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { AnalysisResult } from '../journal/AnalysisResult';
import { JournalInput } from '../journal/JournalInput';
import { ErrorNotice } from '../shared/ErrorNotice';
import { EmptyState } from '../shared/EmptyState';
import { NodeList } from '../tree/NodeList';
import { PendingNodePanel } from '../tree/PendingNodePanel';

export function Dashboard({
  stats,
  pieData,
  journalText,
  setJournalText,
  onSubmit,
  analyzing,
  analysisError,
  lastAnalysis,
  onAcceptPendingNode,
  onRememberPreference,
  preferenceStatus,
  preferenceTargets,
}) {
  return (
    <>
      <header className="main-header">
        <p className="eyebrow">TimeCompass</p>
        <h1>工作台</h1>
        <p>记录已经发生的行为，观察它们如何映射到技能树。</p>
      </header>

      <section className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <p className="eyebrow">Today</p>
          <h2>写一条真实发生的记录。</h2>
          <p>系统只拆解事实：主分类、标签、时间和经验值。</p>
        </div>
        <JournalInput
          value={journalText}
          onChange={setJournalText}
          onSubmit={onSubmit}
          analyzing={analyzing}
          placeholder="例如：教了6小时雅思阅读课，课间15分钟日语听力，晚上30分钟西语语法。"
          submitOnEnter
        />
      </section>

      <ErrorNotice message={analysisError} />
      {lastAnalysis && <AnalysisResult result={lastAnalysis} />}

      <div className="metrics-strip">
        <Metric value={stats.totals.nodes} label="活跃节点" />
        <Metric value={`${Math.round(stats.totals.minutes)} min`} label="已记录时间" accent />
        <Metric value={Math.round(stats.totals.exp)} label="累计 EXP" />
        <Metric value={stats.totals.pending} label="待确认" />
      </div>

      <div className="dashboard-grid">
        <NodeSummaryPanel stats={stats} />
        <PiePanel pieData={pieData} />
        <PendingNodePanel
          nodes={stats.pendingNodes}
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
          <NodeList nodes={stats.dormantNodes.slice(0, 4)} emptyText="暂时没有休眠节点。" />
        </section>
      </div>
    </>
  );
}

function Metric({ value, label, accent = false }) {
  return (
    <div className={`metric ${accent ? 'accent' : ''}`}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function NodeSummaryPanel({ stats }) {
  return (
    <section className="workspace-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Active</p>
          <h2><GitBranch size={18} /> 技能树摘要</h2>
        </div>
      </div>
      <NodeList nodes={stats.activeNodes.slice(0, 5)} emptyText="还没有活跃节点。先写一条日志。" />
    </section>
  );
}

function PiePanel({ pieData }) {
  return (
    <section className="workspace-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">7 Days</p>
          <h2><Sparkles size={18} /> 时间结构</h2>
        </div>
      </div>
      <div className="chart-container">
        {pieData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={62}
                outerRadius={104}
                paddingAngle={3}
                dataKey="value"
              >
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: '#161616',
                  border: '1px solid #2a2a2a',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
                formatter={(value) => [`${Math.round(value)} min`, '']}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState icon={GitBranch} title="还没有结构" desc="写入日志后会显示一级域分布" />
        )}
      </div>
    </section>
  );
}
