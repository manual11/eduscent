// Today's Tasks card — shown at the top of the Overview tab

const LEVEL_STYLES = {
  critical: { bar: 'bg-red-500', text: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', dot: 'bg-red-500' },
  important: { bar: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-500' },
  optional: { bar: 'bg-indigo-400', text: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200', dot: 'bg-indigo-400' },
}

export default function TaskCard({ suggestions, onAction }) {
  if (!suggestions || suggestions.length === 0) return null

  const allGood = suggestions.length === 1 && suggestions[0].id === 'all_good'

  if (allGood) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-5 py-4 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
          <span className="text-emerald-600 text-base">✓</span>
        </div>
        <div>
          <p className="text-sm font-semibold text-emerald-800">All systems go!</p>
          <p className="text-xs text-emerald-600 mt-0.5">Your school is fully set up and running smoothly.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
      <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
          <p className="text-sm font-semibold text-gray-800">Eduman Suggestions</p>
        </div>
        <span className="text-xs text-gray-400">{suggestions.length} action{suggestions.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="divide-y divide-gray-100">
        {suggestions.map(s => {
          const style = LEVEL_STYLES[s.level] || LEVEL_STYLES.optional
          return (
            <div key={s.id} className={`flex items-start gap-3 px-5 py-3.5 ${style.bg}`}>
              <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${style.dot}`} />
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-semibold uppercase tracking-wide mb-0.5 ${style.text}`}>
                  {s.level === 'critical' ? 'Critical' : s.level === 'important' ? 'Important' : 'Tip'}
                </p>
                <p className="text-sm text-gray-700">{s.message}</p>
              </div>
              {s.action_label && (
                <button
                  onClick={() => onAction(s.action_tab)}
                  className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-lg text-white transition-colors ${
                    s.level === 'critical' ? 'bg-red-600 hover:bg-red-700' :
                    s.level === 'important' ? 'bg-amber-500 hover:bg-amber-600' :
                    'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {s.action_label}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
