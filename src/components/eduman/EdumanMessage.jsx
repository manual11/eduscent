// Single suggestion message bubble used inside the chat panel

const LEVEL_STYLES = {
  critical: {
    dot: 'bg-red-500',
    badge: 'bg-red-50 text-red-700 border-red-200',
    btn: 'bg-red-600 hover:bg-red-700',
    label: 'Critical',
  },
  important: {
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    btn: 'bg-amber-500 hover:bg-amber-600',
    label: 'Important',
  },
  optional: {
    dot: 'bg-indigo-400',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    btn: 'bg-indigo-600 hover:bg-indigo-700',
    label: 'Tip',
  },
}

export default function EdumanMessage({ suggestion, onAction }) {
  const style = LEVEL_STYLES[suggestion.level] || LEVEL_STYLES.optional

  return (
    <div className="flex gap-3 items-start">
      {/* Robot avatar */}
      <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 mt-0.5 overflow-hidden">
        <img src="/robot.png" alt="Eduman" className="w-5 h-5 object-contain" />
      </div>

      <div className="flex-1 min-w-0">
        {/* Level badge */}
        <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border mb-1.5 ${style.badge}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
          {style.label}
        </span>

        {/* Message bubble */}
        <div className="bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-gray-800 leading-relaxed">
          {suggestion.message}
        </div>

        {/* CTA */}
        {suggestion.action_label && (
          <button
            onClick={() => onAction(suggestion.action_tab)}
            className={`mt-2 flex items-center gap-1.5 px-3 py-1.5 ${style.btn} text-white rounded-lg text-xs font-medium transition-colors`}
          >
            {suggestion.action_label} →
          </button>
        )}
      </div>
    </div>
  )
}
