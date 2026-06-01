import { AnalysisResult } from './AnalysisResult';
import { JournalInput } from './JournalInput';
import { JournalList } from './JournalList';
import { ErrorNotice } from '../shared/ErrorNotice';

export function JournalView({ entries, journalText, setJournalText, onSubmit, analyzing, analysisError, lastAnalysis }) {
  return (
    <>
      <header className="main-header">
        <h1>日志流</h1>
        <p>用自然语言记录，AI自动分类整理</p>
      </header>

      <JournalInput
        value={journalText}
        onChange={setJournalText}
        onSubmit={onSubmit}
        analyzing={analyzing}
        placeholder="今天发生了什么？描述你做了什么、想了什么、学了什么..."
        rows={3}
        className="journal-page-input"
      />

      <ErrorNotice message={analysisError} />

      {lastAnalysis && <AnalysisResult result={lastAnalysis} />}

      <div className="journal-history">
        <div className="panel-title journal-history-title">历史记录</div>
        <JournalList entries={entries} />
      </div>
    </>
  );
}
