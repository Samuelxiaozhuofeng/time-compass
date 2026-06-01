import { BarChart3, BookOpen, GitBranch, LayoutDashboard, Settings } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', icon: LayoutDashboard, label: '工作台' },
  { id: 'journal', icon: BookOpen, label: '日志' },
  { id: 'tree', icon: GitBranch, label: '技能树' },
  { id: 'report', icon: BarChart3, label: '周报' },
  { id: 'settings', icon: Settings, label: '设置' },
];

export function Sidebar({ view, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">Time<span>Compass</span></div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${view === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
            type="button"
          >
            <item.icon size={18} />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">v0.2 · 结构映射</div>
    </aside>
  );
}
