export function AnalysisResult({ result }) {
  return (
    <div className="analysis-card">
      <h3>解析结果</h3>
      <div className="classification-list">
        {result.classified.map((classification) => (
          <div key={classification.nodeId || classification.lineId} className="classification-item">
            <div className="classification-line">
              <div className="line-dot" style={{ background: classification.color }} />
              <div>
                <strong>{classification.nodeName || classification.lineName}</strong>
                {classification.nodePath && (
                  <span className="classification-path">{classification.nodePath.join(' / ')}</span>
                )}
              </div>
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
      {result.pendingNodes?.length > 0 && (
        <div className="pending-note">
          {result.pendingNodes.length} 个分类路径等待确认。
        </div>
      )}
      {result.insight && (
        <div className="insight-box">{result.insight}</div>
      )}
    </div>
  );
}
