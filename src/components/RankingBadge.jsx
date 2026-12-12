
export function RankingBadge({ type, value, size = 'md', showPrefix = true }) {
  if (value === undefined || value === null) return null;

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs font-semibold rounded',
    md: 'px-2.5 py-1 text-xs font-semibold rounded-md',
    lg: 'px-3 py-1.5 text-sm font-bold rounded-md'
  }[size] || 'px-2.5 py-1 text-xs font-semibold rounded-md';

  let colorClasses = 'bg-slate-100 text-slate-700 border border-slate-200';

  if (type === 'abdc') {
    switch (value) {
      case 'A*':
        colorClasses = 'bg-indigo-950 text-indigo-100 border border-indigo-800 shadow-sm';
        break;
      case 'A':
        colorClasses = 'bg-indigo-100 text-indigo-800 border border-indigo-200';
        break;
      case 'B':
        colorClasses = 'bg-blue-100 text-blue-800 border border-blue-200';
        break;
      case 'C':
        colorClasses = 'bg-slate-100 text-slate-700 border border-slate-300';
        break;
      default:
        break;
    }
  } else if (type === 'abs') {
    switch (value) {
      case '4*':
        colorClasses = 'bg-amber-950 text-amber-100 border border-amber-800 shadow-sm';
        break;
      case '4':
        colorClasses = 'bg-amber-100 text-amber-900 border border-amber-300';
        break;
      case '3':
        colorClasses = 'bg-amber-50 text-amber-800 border border-amber-200';
        break;
      case '2':
      case '1':
        colorClasses = 'bg-slate-100 text-slate-700 border border-slate-300';
        break;
      default:
        break;
    }
  } else if (type === 'scimago') {
    switch (value) {
      case 'Q1':
        colorClasses = 'bg-emerald-100 text-emerald-900 border border-emerald-300';
        break;
      case 'Q2':
        colorClasses = 'bg-teal-100 text-teal-800 border border-teal-200';
        break;
      case 'Q3':
        colorClasses = 'bg-cyan-100 text-cyan-800 border border-cyan-200';
        break;
      case 'Q4':
        colorClasses = 'bg-slate-100 text-slate-700 border border-slate-200';
        break;
      default:
        break;
    }
  } else if (type === 'ft50') {
    if (value === true || value === 'Included' || value === 'Yes') {
      colorClasses = 'bg-purple-100 text-purple-900 border border-purple-300';
      return (
        <span className={`${sizeClasses} ${colorClasses} inline-flex items-center gap-1 font-bold`}>
          <svg className="w-3 h-3 text-purple-700 fill-current" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          {showPrefix ? 'FT50' : 'Included'}
        </span>
      );
    } else {
      colorClasses = 'bg-slate-100 text-slate-400 border border-slate-200';
      return <span className={`${sizeClasses} ${colorClasses}`}>{showPrefix ? 'Not FT50' : 'Not Included'}</span>;
    }
  } else if (type === 'repec') {
    colorClasses = 'bg-sky-100 text-sky-900 border border-sky-200';
  }

  return (
    <span className={`${sizeClasses} ${colorClasses} inline-block font-mono tracking-tight text-center font-bold`}>
      {showPrefix && type ? `${type.toUpperCase()}: ` : ''}{value}
    </span>
  );
}
