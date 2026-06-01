import { Send } from 'lucide-react';

export function JournalInput({
  value,
  onChange,
  onSubmit,
  analyzing,
  placeholder,
  rows = 2,
  className = '',
  submitOnEnter = false,
}) {
  const handleKeyDown = (event) => {
    if (!submitOnEnter || event.key !== 'Enter' || event.shiftKey) {
      return;
    }

    event.preventDefault();
    onSubmit();
  };

  return (
    <div className={`quick-journal ${className}`}>
      <textarea
        className="quick-journal-input"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        rows={rows}
      />
      <button
        className="btn btn-primary"
        onClick={onSubmit}
        disabled={analyzing || !value.trim()}
        type="button"
      >
        {analyzing ? '分析中...' : <Send size={16} />}
      </button>
    </div>
  );
}
