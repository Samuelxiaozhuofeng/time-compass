export function NodeStatusBadge({ status }) {
  const labels = {
    active: '活跃',
    dormant: '休眠',
    merged: '已合并',
    pending: '待确认',
    system: '系统',
  };

  return (
    <span className={`status-badge ${status || 'active'}`}>
      {labels[status] || labels.active}
    </span>
  );
}
