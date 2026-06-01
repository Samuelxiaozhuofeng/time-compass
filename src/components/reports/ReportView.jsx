import { BarChart3 } from 'lucide-react';
import { getWeeklyReportStats } from '../../utils/analytics';
import { EmptyState } from '../shared/EmptyState';

export function ReportView({ entries, lines }) {
  const { activeLines, missingDays, missingLines, totalTracked, weekEntries } = getWeeklyReportStats(entries, lines);

  return (
    <>
      <header className="main-header">
        <h1>周结构复盘</h1>
        <p>自动生成的7日结构分析</p>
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
              <SummaryMetric value={activeLines.size} label="活跃能力线" />
            </div>
          </div>

          {missingLines.length > 0 && (
            <div className="report-anomaly">
              <h4>⚠ 休眠线</h4>
              <p>
                以下能力线本周没有任何记录：{missingLines.map((line) => line.name).join('、')}。
                {missingLines.length >= 2
                  ? '多条线同时休眠可能是注意力自然集中到了其他方向，也可能是被教学节奏挤压了。哪种情况更接近你的感受？'
                  : '是这周节奏太快没顾上，还是这条线的优先级发生了变化？'}
              </p>
            </div>
          )}

          {missingDays.length > 0 && (
            <div className="report-section report-gap">
              <h3>记录缺口</h3>
              <p>
                本周有 {missingDays.length} 天没有记录。空白不意味着什么都没做，只意味着没有“被看见”。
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
    <div className="line-card report-metric">
      <div className={`report-metric-value ${accent ? 'accent' : ''}`}>{value}</div>
      <div className="report-metric-label">{label}</div>
    </div>
  );
}
