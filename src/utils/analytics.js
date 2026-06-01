const WAKING_MINUTES_PER_WEEK = 7 * 16 * 60;

function getRecentEntries(entries, days) {
  const now = new Date();
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  return Object.entries(entries).filter(([dateStr]) => new Date(dateStr) >= since);
}

export function getWeeklyDensity(lines, entries) {
  const densities = Object.fromEntries(lines.map((line) => [line.id, 0]));
  const recentEntries = getRecentEntries(entries, 7);

  recentEntries.forEach(([, dayEntries]) => {
    dayEntries.forEach((entry) => {
      entry.analysis?.classified?.forEach((classification) => {
        densities[classification.lineId] = (densities[classification.lineId] || 0) + classification.minutes;
      });
    });
  });

  return lines.map((line) => ({
    line: line.name,
    minutes: Math.min(densities[line.id] || 0, 600),
    full: line.name,
  }));
}

export function getTimeStructure(entries) {
  const recentEntries = getRecentEntries(entries, 7);
  let tracked = 0;
  let teaching = 0;

  recentEntries.forEach(([, dayEntries]) => {
    dayEntries.forEach((entry) => {
      entry.analysis?.classified?.forEach((classification) => {
        tracked += classification.minutes;
        if (classification.lineId === 'teaching') {
          teaching += classification.minutes;
        }
      });
    });
  });

  const learning = tracked - teaching;
  const untracked = Math.max(0, WAKING_MINUTES_PER_WEEK - tracked);

  return [
    { name: '教学', value: teaching, color: '#FFD600' },
    { name: '主动学习', value: learning, color: '#0057FF' },
    { name: '未追踪', value: untracked, color: '#2a2a2a' },
  ].filter((item) => item.value > 0);
}

export function getWeeklyReportStats(entries, lines) {
  const recentEntries = getRecentEntries(entries, 7);
  const totalTracked = recentEntries.reduce((sum, [, dayEntries]) => (
    sum + dayEntries.reduce((daySum, entry) => (
      daySum + (entry.analysis?.classified?.reduce((total, item) => total + item.minutes, 0) || 0)
    ), 0)
  ), 0);
  const activeLines = new Set();

  recentEntries.forEach(([, dayEntries]) => {
    dayEntries.forEach((entry) => {
      entry.analysis?.classified?.forEach((classification) => activeLines.add(classification.lineId));
    });
  });

  return {
    activeLines,
    missingLines: lines.filter((line) => !activeLines.has(line.id)),
    missingDays: getMissingDays(recentEntries),
    totalTracked,
    weekEntries: recentEntries,
  };
}

function getMissingDays(recentEntries) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const daysWithEntries = new Set(recentEntries.map(([date]) => date));
  const allDays = [];

  for (const day = new Date(weekAgo); day <= now; day.setDate(day.getDate() + 1)) {
    allDays.push(new Date(day).toISOString().split('T')[0]);
  }

  return allDays.filter((day) => !daysWithEntries.has(day));
}
