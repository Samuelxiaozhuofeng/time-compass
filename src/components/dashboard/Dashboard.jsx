import { Compass } from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { AnalysisResult } from '../journal/AnalysisResult';
import { JournalInput } from '../journal/JournalInput';
import { ErrorNotice } from '../shared/ErrorNotice';
import { EmptyState } from '../shared/EmptyState';

export function Dashboard({
  radarData,
  pieData,
  journalText,
  setJournalText,
  onSubmit,
  analyzing,
  analysisError,
  lastAnalysis,
}) {
  return (
    <>
      <header className="main-header">
        <h1>能力线罗盘</h1>
        <p>过去7天各能力线的投入密度</p>
      </header>

      <div className="dashboard-grid">
        <RadarPanel radarData={radarData} />
        <PiePanel pieData={pieData} />

        <div className="dashboard-panel full">
          <div className="panel-title">快速记录</div>
          <JournalInput
            value={journalText}
            onChange={setJournalText}
            onSubmit={onSubmit}
            analyzing={analyzing}
            placeholder="今天做了什么？比如：教了6个小时课，课间看了15分钟海贼王，晚上读了半小时哲学..."
            submitOnEnter
          />

          <ErrorNotice message={analysisError} />

          {lastAnalysis && (
            <AnalysisResult result={lastAnalysis} />
          )}
        </div>
      </div>
    </>
  );
}

function RadarPanel({ radarData }) {
  return (
    <div className="dashboard-panel">
      <div className="panel-title">投入密度 · 7天</div>
      <div className="chart-container">
        {radarData.some((item) => item.minutes > 0) ? (
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#2a2a2a" />
              <PolarAngleAxis dataKey="line" tick={{ fill: '#888', fontSize: 11 }} />
              <PolarRadiusAxis tick={false} axisLine={false} />
              <Radar
                name="投入分钟"
                dataKey="minutes"
                stroke="#0057FF"
                fill="#0057FF"
                fillOpacity={0.15}
                strokeWidth={1.5}
              />
            </RadarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState icon={Compass} title="还没有数据" desc="先写一条日志，AI会帮你分析归类" />
        )}
      </div>
    </div>
  );
}

function PiePanel({ pieData }) {
  return (
    <div className="dashboard-panel">
      <div className="panel-title">时间结构 · 7天</div>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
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
              formatter={(value) => [`${Math.round(value / 60)}h`, '']}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
