import { BarChart3 } from 'lucide-react';
import { getWeeklyReportStats } from '../../utils/treeAnalytics';
import { EmptyState } from '../shared/EmptyState';

export function ReportView({ entries, nodes }) {
  const { activeNodes, dormantNodes, missingDays, newNodes, totalTracked, weekEntries } = getWeeklyReportStats(nodes, entries);

  return (
    <>
      <header className="main-header">
        <p className="eyebrow">Weekly Report</p>
        <h1>周结构复盘</h1>
        <p>只描述本周结构，不设置下周目标。</p>
      </header>

      {weekEntries.length === 0 ? (
        <EmptyState icon={BarChart3} title="数据不足" desc="至少需要一周的日志才能生成周报" />
      ) : (
        <>
          <div className="report-section">
            <h3>总览</h3>
            <div className="report-summary">
              <SummaryMetric value={`${Math.round(totalTracked / 60)}h`} label="已追踪主动时间" accent />
              <SummaryMetric value={weekEntries.length} label="记录天数" />
              <SummaryMetric value={activeNodes.length} label="活跃节点" />
            </div>
          </div>

          {activeNodes.length > 0 && (
            <div className="report-section">
              <h3>活跃节点</h3>
              <div className="report-node-list">
                {activeNodes.map((node) => (
                  <span key={node.id} className="tag">
                    {node.name} · {Math.round(node.totalMinutes)}min
                  </span>
                ))}
              </div>
            </div>
          )}

          {newNodes.length > 0 && (
            <div className="report-section">
              <h3>新节点</h3>
              <div className="report-node-list">
                {newNodes.map((node) => (
                  <span key={node.id} className="tag">{node.name}</span>
                ))}
              </div>
            </div>
          )}

          {dormantNodes.length > 0 && (
            <div className="report-anomaly">
              <h4>休眠节点</h4>
              <p>
                以下节点连续一段时间没有新记录：{dormantNodes.map((node) => node.name).join('、')}。
                它们现在在你的生活结构里处于什么位置？
              </p>
            </div>
          )}

          {missingDays.length > 0 && (
            <div className="report-section report-gap">
              <h3>记录缺口</h3>
              <p>
                本周有 {missingDays.length} 天没有记录。空白只表示没有写入系统。
              </p>
            </div>
          )}
        </>
      )}
    </>
  );
}

function SummaryMetric({ value, label, accent = false }) {
  return (
    <div className="report-metric">
      <div className={`report-metric-value ${accent ? 'accent' : ''}`}>{value}</div>
      <div className="report-metric-label">{label}</div>
    </div>
  );
}
