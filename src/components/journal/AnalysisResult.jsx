export function AnalysisResult({ result }) {
  return (
    <div className="analysis-card">
      <h3>AI 分析结果</h3>
      <div className="classification-list">
        {result.classified.map((classification) => (
          <div key={classification.lineId} className="classification-item">
            <div className="classification-line">
              <div className="line-dot" style={{ background: classification.color }} />
              {classification.lineName}
            </div>
            <div className="classification-meta">
              <div className="classification-tags">
                {classification.tags.slice(0, 2).map((tag) => (
                  <span key={tag} className="tag">{tag}</span>
                ))}
              </div>
              <span className="classification-time">{classification.minutes} min</span>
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
