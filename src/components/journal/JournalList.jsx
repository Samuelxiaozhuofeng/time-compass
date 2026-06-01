import { BookOpen } from 'lucide-react';
import { EmptyState } from '../shared/EmptyState';

export function JournalList({ entries }) {
  const sortedDates = Object.keys(entries).sort().reverse();

  if (sortedDates.length === 0) {
    return <EmptyState icon={BookOpen} title="还没有日志" desc="写下今天的第一条记录" />;
  }

  return (
    <div className="journal-list">
      {sortedDates.map((date) => (
        entries[date].slice().reverse().map((entry) => (
          <div key={entry.id} className="journal-entry">
            <div className="journal-entry-header">
              <span className="journal-date">{date}</span>
              <span className="journal-count">
                {entry.analysis?.classified?.length || 0} 个节点
              </span>
            </div>
            <div className="journal-preview">{entry.text}</div>
            {entry.analysis?.classified && (
              <div className="classification-tags journal-tags">
                {entry.analysis.classified.map((classification) => (
                  <span key={classification.nodeId || classification.lineId} className="tag">
                    {classification.nodeName || classification.lineName} · {classification.minutes}min
                  </span>
                ))}
              </div>
            )}
          </div>
        ))
      ))}
    </div>
  );
}
