import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard, BookOpen, Layers, BarChart3, Compass,
  Send, Plus, Clock, AlertCircle
} from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

/* ============ Mock Data ============ */

const DEFAULT_LINES = [
  { id: 'jp-input', name: '日语输入', color: '#0057FF', desc: '动画、播客、阅读等沉浸式输入', atoms: ['看一集海贼王', '听15分钟日语播客', '读一篇NHK新闻', 'Anki复习日语'] },
  { id: 'jp-output', name: '日语输出', color: '#00C853', desc: '口语练习、写作、影子跟读', atoms: ['影子跟读10分钟', '写一段日语日记', '口语录音自评'] },
  { id: 'es-input', name: '西语输入', color: '#FF6D00', desc: '阅读、听力、词汇积累', atoms: ['读一页西语文章', '听西语播客', '单词卡片复习'] },
  { id: 'es-output', name: '西语输出', color: '#AA00FF', desc: '口语chunk练习、写作', atoms: ['口语chunk跟练5组', '写一段西语日记'] },
  { id: 'teaching', name: '教学打磨', color: '#FFD600', desc: '教案优化、解题思路整理、学生反馈分析', atoms: ['整理一道难题的推理路径', '打磨一段课堂讲解', '分析一份学生答卷'] },
  { id: 'subtitle', name: '字幕技能', color: '#00B0FF', desc: '字幕翻译、技术调试、质量提升', atoms: ['翻译15分钟字幕', '调整字幕样式', '研究ffmpeg参数'] },
  { id: 'reading', name: '阅读输入', color: '#FF1744', desc: '哲学、方法论、文学等深度阅读', atoms: ['读一章书', '写一段读书笔记', '做一个概念类比'] },
];

const LINE_COLORS = DEFAULT_LINES.reduce((acc, l) => ({ ...acc, [l.id]: l.color }), {});

const PI_COLORS = ['#0057FF', '#00C853', '#FF6D00', '#AA00FF', '#FFD600', '#00B0FF', '#FF1744'];

/* ============ AI Mock ============ */

function mockAnalyze(text, lines) {
  const lower = text.toLowerCase();
  const classified = [];
  let remaining = text;

  const patterns = {
    'jp-input': [/海贼王|动漫|动画|日语.*看|日语.*听|日语.*读|nhk|日语播客|日语anki|日语.*复习/i, 25],
    'jp-output': [/日语.*说|日语.*写|日语.*口语|影子跟读|日语日记|日语.*录音/i, 20],
    'es-input': [/西语.*读|西语.*听|西语.*词|西班牙语.*读|西班牙语.*听|西语播客|西语卡片/i, 20],
    'es-output': [/西语.*说|西语.*写|西语.*口语|西语chunk|西语日记/i, 20],
    'teaching': [/教.*课|上课|学生|雅思|dse|试卷|考题|解题|备课|课堂|讲解/i, 180],
    'subtitle': [/字幕|ffmpeg|压制|翻译.*视频|烧录|srt/i, 45],
    'reading': [/读书|看书|阅读|哲学|文学|方法论|一章|笔记/i, 40],
  };

  for (const [lineId, [regex, defaultMinutes]] of Object.entries(patterns)) {
    if (regex.test(lower)) {
      const line = lines.find(l => l.id === lineId);
      if (line) {
        // Try to extract actual minutes
        const timeMatch = text.match(new RegExp(`(${line.name.replace(/[.*+?^${}()|[\]\\]/g, '')})[^\\d]*(\\d+)\\s*(分钟|min|小时|h)`, 'i'));
        let minutes = defaultMinutes;
        if (timeMatch) {
          minutes = timeMatch[3] === '小时' || timeMatch[3] === 'h' ? parseInt(timeMatch[2]) * 60 : parseInt(timeMatch[2]);
        }
        classified.push({ lineId, lineName: line.name, color: line.color, minutes, tags: line.atoms.slice(0, 2) });
      }
    }
  }

  // Generate insight
  let insight = null;
  if (classified.length === 0) {
    insight = '没有检测到明确的能力线投入。今天主要是休息、事务还是深度工作难以归类？可以试着描述得更具体一些，比如读了什么、练了什么。';
  } else if (classified.every(c => c.minutes >= 60)) {
    insight = '今天投入比较均衡，多条线都有覆盖。注意长期来看，每个阶段聚焦1-2条主线的效果通常比均匀铺开更好。';
  } else {
    const maxLine = classified.reduce((a, b) => a.minutes > b.minutes ? a : b);
    const teachingEntry = classified.find(c => c.lineId === 'teaching');
    if (teachingEntry && teachingEntry.minutes > 200) {
      insight = `今天教学占据了大量时间（${Math.round(teachingEntry.minutes / 60)}小时+）。教学是你的收入主线，这本身没问题。但注意主动线（${maxLine.lineId === 'teaching' ? classified.filter(c => c.lineId !== 'teaching').map(c => c.lineName).join('、') : maxLine.lineName}）是否在间隙中被挤压——一天6小时教学后，晚上还剩下多少认知资源？`;
    } else if (classified.length >= 3) {
      insight = `今天在${classified.map(c => c.lineName).join('、')}等${classified.length}条线上有投入。${maxLine.lineName}投入最多。回顾一下：这些投入是主动选择的，还是惯性使然？`;
    }
  }

  return { classified, insight };
}

/* ============ Storage ============ */

function loadData() {
  try {
    const raw = localStorage.getItem('time-compass-data');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { lines: DEFAULT_LINES, entries: {} };
}

function saveData(data) {
  localStorage.setItem('time-compass-data', JSON.stringify(data));
}

/* ============ App ============ */

export default function App() {
  const [view, setView] = useState('dashboard');
  const [data, setData] = useState(loadData);
  const [journalText, setJournalText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState(null);

  const persist = useCallback((newData) => {
    setData(newData);
    saveData(newData);
  }, []);

  const handleJournalSubmit = () => {
    if (!journalText.trim()) return;
    setAnalyzing(true);

    // Simulate AI processing delay
    setTimeout(() => {
      const result = mockAnalyze(journalText, data.lines);
      const today = new Date().toISOString().split('T')[0];

      const newEntries = { ...data.entries };
      if (!newEntries[today]) newEntries[today] = [];
      newEntries[today].push({
        id: Date.now(),
        text: journalText,
        analysis: result,
        timestamp: new Date().toISOString(),
      });

      setLastAnalysis(result);
      persist({ ...data, entries: newEntries });
      setJournalText('');
      setAnalyzing(false);
    }, 800);
  };

  // Compute weekly density for radar chart
  const getWeeklyDensity = () => {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const densities = {};

    for (const line of data.lines) {
      densities[line.id] = 0;
    }

    Object.entries(data.entries).forEach(([dateStr, dayEntries]) => {
      const entryDate = new Date(dateStr);
      if (entryDate >= weekAgo) {
        dayEntries.forEach(entry => {
          if (entry.analysis?.classified) {
            entry.analysis.classified.forEach(c => {
              densities[c.lineId] = (densities[c.lineId] || 0) + c.minutes;
            });
          }
        });
      }
    });

    return data.lines.map(line => ({
      line: line.name,
      minutes: Math.min(densities[line.id] || 0, 600),
      full: line.name,
    }));
  };

  // Compute time structure for pie
  const getTimeStructure = () => {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    let tracked = 0;

    Object.entries(data.entries).forEach(([dateStr, dayEntries]) => {
      const entryDate = new Date(dateStr);
      if (entryDate >= weekAgo) {
        dayEntries.forEach(entry => {
          if (entry.analysis?.classified) {
            entry.analysis.classified.forEach(c => {
              tracked += c.minutes;
            });
          }
        });
      }
    });

    const teaching = Object.entries(data.entries).reduce((sum, [dateStr, dayEntries]) => {
      const entryDate = new Date(dateStr);
      if (entryDate >= weekAgo) {
        dayEntries.forEach(entry => {
          if (entry.analysis?.classified) {
            entry.analysis.classified.forEach(c => {
              if (c.lineId === 'teaching') sum += c.minutes;
            });
          }
        });
      }
      return sum;
    }, 0);

    const learning = tracked - teaching;
    const untracked = Math.max(0, 7 * 16 * 60 - tracked); // Assume ~16 waking hours

    return [
      { name: '教学', value: teaching, color: '#FFD600' },
      { name: '主动学习', value: learning, color: '#0057FF' },
      { name: '未追踪', value: untracked, color: '#2a2a2a' },
    ].filter(d => d.value > 0);
  };

  const radarData = getWeeklyDensity();
  const pieData = getTimeStructure();

  return (
    <div className="app">
      <Sidebar view={view} onNavigate={setView} />
      <main className="main">
        {view === 'dashboard' && (
          <Dashboard
            radarData={radarData}
            pieData={pieData}
            journalText={journalText}
            setJournalText={setJournalText}
            onSubmit={handleJournalSubmit}
            analyzing={analyzing}
            lastAnalysis={lastAnalysis}
          />
        )}
        {view === 'journal' && (
          <JournalView
            entries={data.entries}
            journalText={journalText}
            setJournalText={setJournalText}
            onSubmit={handleJournalSubmit}
            analyzing={analyzing}
            lastAnalysis={lastAnalysis}
          />
        )}
        {view === 'lines' && (
          <LinesView lines={data.lines} />
        )}
        {view === 'report' && (
          <ReportView entries={data.entries} lines={data.lines} />
        )}
      </main>
    </div>
  );
}

/* ============ Sidebar ============ */

function Sidebar({ view, onNavigate }) {
  const items = [
    { id: 'dashboard', icon: Compass, label: '罗盘' },
    { id: 'journal', icon: BookOpen, label: '日志' },
    { id: 'lines', icon: Layers, label: '能力线' },
    { id: 'report', icon: BarChart3, label: '周报' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">Time<span>Compass</span></div>
      <nav className="sidebar-nav">
        {items.map(item => (
          <button
            key={item.id}
            className={`nav-item ${view === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <item.icon size={18} />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">v0.1 · 本地原型</div>
    </aside>
  );
}

/* ============ Dashboard ============ */

function Dashboard({ radarData, pieData, journalText, setJournalText, onSubmit, analyzing, lastAnalysis }) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <>
      <header className="main-header">
        <h1>能力线罗盘</h1>
        <p>过去7天各能力线的投入密度</p>
      </header>

      <div className="dashboard-grid">
        {/* Radar Chart */}
        <div className="dashboard-panel">
          <div className="panel-title">投入密度 · 7天</div>
          <div className="chart-container">
            {radarData.some(d => d.minutes > 0) ? (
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

        {/* Pie Chart */}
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
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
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

        {/* Quick Journal */}
        <div className="dashboard-panel full">
          <div className="panel-title">快速记录</div>
          <div className="quick-journal">
            <textarea
              className="quick-journal-input"
              placeholder="今天做了什么？比如：教了6个小时课，课间看了15分钟海贼王，晚上读了半小时哲学..."
              value={journalText}
              onChange={e => setJournalText(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
            />
            <button className="btn btn-primary" onClick={onSubmit} disabled={analyzing || !journalText.trim()}>
              {analyzing ? '分析中...' : <Send size={16} />}
            </button>
          </div>

          {lastAnalysis && (
            <AnalysisResult result={lastAnalysis} />
          )}
        </div>
      </div>
    </>
  );
}

/* ============ Journal View ============ */

function JournalView({ entries, journalText, setJournalText, onSubmit, analyzing, lastAnalysis }) {
  const sortedDates = Object.keys(entries).sort().reverse();

  return (
    <>
      <header className="main-header">
        <h1>日志流</h1>
        <p>用自然语言记录，AI自动分类整理</p>
      </header>

      <div className="quick-journal" style={{ marginBottom: 28 }}>
        <textarea
          className="quick-journal-input"
          placeholder="今天发生了什么？描述你做了什么、想了什么、学了什么..."
          value={journalText}
          onChange={e => setJournalText(e.target.value)}
          rows={3}
        />
        <button className="btn btn-primary" onClick={onSubmit} disabled={analyzing || !journalText.trim()}>
          {analyzing ? '分析中...' : <Send size={16} />}
        </button>
      </div>

      {lastAnalysis && <AnalysisResult result={lastAnalysis} />}

      <div style={{ marginTop: 28 }}>
        <div className="panel-title" style={{ marginBottom: 12 }}>历史记录</div>
        {sortedDates.length === 0 ? (
          <EmptyState icon={BookOpen} title="还没有日志" desc="写下今天的第一条记录" />
        ) : (
          <div className="journal-list">
            {sortedDates.map(date => (
              entries[date].slice().reverse().map(entry => (
                <div key={entry.id} className="journal-entry">
                  <div className="journal-entry-header">
                    <span className="journal-date">{date}</span>
                    <span className="journal-count">
                      {entry.analysis?.classified?.length || 0} 条能力线
                    </span>
                  </div>
                  <div className="journal-preview">{entry.text}</div>
                  {entry.analysis?.classified && (
                    <div className="classification-tags" style={{ marginTop: 8 }}>
                      {entry.analysis.classified.map((c, i) => (
                        <span key={i} className="tag">{c.lineName} · {c.minutes}min</span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/* ============ Lines View ============ */

function LinesView({ lines }) {
  return (
    <>
      <header className="main-header">
        <h1>能力线</h1>
        <p>每条线代表一个长期成长方向，下面挂着你定义的原子动作</p>
      </header>

      <div className="lines-grid">
        {lines.map(line => (
          <div key={line.id} className="line-card">
            <div className="line-card-header">
              <div className="line-card-name">
                <div className="line-dot" style={{ background: line.color }} />
                {line.name}
              </div>
              <button className="btn btn-ghost btn-sm">
                <Plus size={14} style={{ marginRight: 4 }} /> 原子动作
              </button>
            </div>
            <div className="line-card-desc">{line.desc}</div>
            <div className="atom-list">
              {line.atoms.map((atom, i) => (
                <span key={i} className="atom-chip">{atom}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ============ Report View ============ */

function ReportView({ entries, lines }) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const weekEntries = Object.entries(entries).filter(([dateStr]) => {
    return new Date(dateStr) >= weekAgo;
  });

  const totalTracked = weekEntries.reduce((sum, [, dayEntries]) => {
    return sum + dayEntries.reduce((s, e) => {
      return s + (e.analysis?.classified?.reduce((t, c) => t + c.minutes, 0) || 0);
    }, 0);
  }, 0);

  // Find lines with zero activity
  const activeLines = new Set();
  weekEntries.forEach(([, dayEntries]) => {
    dayEntries.forEach(e => {
      e.analysis?.classified?.forEach(c => activeLines.add(c.lineId));
    });
  });

  const missingLines = lines.filter(l => !activeLines.has(l.id));

  // Find days without entries
  const daysWithEntries = new Set(weekEntries.map(([d]) => d));
  const allDays = [];
  for (let d = new Date(weekAgo); d <= now; d.setDate(d.getDate() + 1)) {
    allDays.push(new Date(d).toISOString().split('T')[0]);
  }
  const missingDays = allDays.filter(d => !daysWithEntries.has(d));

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
            <div style={{ display: 'flex', gap: 20 }}>
              <div className="line-card" style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--accent)' }}>
                  {Math.round(totalTracked / 60)}h
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>已追踪主动时间</div>
              </div>
              <div className="line-card" style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{weekEntries.length}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>记录天数</div>
              </div>
              <div className="line-card" style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700 }}>{activeLines.size}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>活跃能力线</div>
              </div>
            </div>
          </div>

          {missingLines.length > 0 && (
            <div className="report-anomaly">
              <h4>⚠ 休眠线</h4>
              <p>
                以下能力线本周没有任何记录：{missingLines.map(l => l.name).join('、')}。
                {missingLines.length >= 2
                  ? '多条线同时休眠可能是注意力自然集中到了其他方向，也可能是被教学节奏挤压了。哪种情况更接近你的感受？'
                  : '是这周节奏太快没顾上，还是这条线的优先级发生了变化？'}
              </p>
            </div>
          )}

          {missingDays.length > 0 && (
            <div className="report-section" style={{ marginTop: 24 }}>
              <h3>记录缺口</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                本周有 {missingDays.length} 天没有记录。空白不意味着什么都没做，只意味着没有"被看见"。
              </p>
            </div>
          )}
        </>
      )}
    </>
  );
}

/* ============ Shared Components ============ */

function AnalysisResult({ result }) {
  return (
    <div className="analysis-card">
      <h3>AI 分析结果</h3>
      <div className="classification-list">
        {result.classified.map((c, i) => (
          <div key={i} className="classification-item">
            <div className="classification-line">
              <div className="line-dot" style={{ background: c.color }} />
              {c.lineName}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="classification-tags">
                {c.tags.slice(0, 2).map((t, j) => (
                  <span key={j} className="tag">{t}</span>
                ))}
              </div>
              <span className="classification-time">{c.minutes} min</span>
            </div>
          </div>
        ))}
      </div>
      {result.insight && (
        <div className="insight-box">{result.insight}</div>
      )}
    </div>
  );
}

function EmptyState({ icon: Icon, title, desc }) {
  return (
    <div className="empty-state">
      <Icon size={48} />
      <h3>{title}</h3>
      <p>{desc}</p>
    </div>
  );
}
