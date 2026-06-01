import { AnalysisResult } from './AnalysisResult';
import { JournalInput } from './JournalInput';
import { JournalList } from './JournalList';
import { ErrorNotice } from '../shared/ErrorNotice';

export function JournalView({ entries, journalText, setJournalText, onSubmit, analyzing, analysisError, lastAnalysis }) {
  return (
    <>
      <header className="main-header">
        <p className="eyebrow">Journal</p>
        <h1>日志流</h1>
        <p>自然语言输入会被解析为原子活动、主分类和标签。</p>
      </header>

      <JournalInput
        value={journalText}
        onChange={setJournalText}
        onSubmit={onSubmit}
        analyzing={analyzing}
        placeholder="今天实际做了什么？写事实即可，不需要写计划。"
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
