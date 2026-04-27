import { useState, useEffect, useRef } from 'react'
import { X, ChevronDown, RefreshCw } from 'lucide-react'
import EdumanMessage from './EdumanMessage'

// ── Keyframe styles injected once ────────────────────────────────────────────
const STYLES = `
  @keyframes eduman-bounce {
    0%, 100% { transform: translateY(0px) rotate(0deg); }
    25%       { transform: translateY(-8px) rotate(-4deg); }
    75%       { transform: translateY(-4px) rotate(4deg); }
  }
  @keyframes eduman-wave {
    0%, 100% { transform: rotate(0deg); }
    20%       { transform: rotate(-15deg); }
    40%       { transform: rotate(15deg); }
    60%       { transform: rotate(-10deg); }
    80%       { transform: rotate(10deg); }
  }
  @keyframes eduman-intro {
    0%   { opacity: 0; transform: translateY(20px) scale(0.8); }
    60%  { transform: translateY(-6px) scale(1.05); }
    100% { opacity: 1; transform: translateY(0px) scale(1); }
  }
  @keyframes eduman-bubble-in {
    0%   { opacity: 0; transform: translateX(12px) scale(0.9); }
    100% { opacity: 1; transform: translateX(0px) scale(1); }
  }
  @keyframes eduman-bubble-out {
    0%   { opacity: 1; transform: translateX(0px) scale(1); }
    100% { opacity: 0; transform: translateX(12px) scale(0.9); }
  }
  @keyframes eduman-dot {
    0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
    40%            { transform: scale(1);   opacity: 1;   }
  }
  .eduman-bounce  { animation: eduman-bounce 2.4s ease-in-out infinite; }
  .eduman-wave    { animation: eduman-wave 1s ease-in-out; }
  .eduman-intro   { animation: eduman-intro 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards; }
  .eduman-bubble-in  { animation: eduman-bubble-in  0.35s cubic-bezier(0.34,1.56,0.64,1) forwards; }
  .eduman-bubble-out { animation: eduman-bubble-out 0.2s ease-in forwards; }
  .eduman-dot-1 { animation: eduman-dot 1.2s 0.0s infinite; }
  .eduman-dot-2 { animation: eduman-dot 1.2s 0.2s infinite; }
  .eduman-dot-3 { animation: eduman-dot 1.2s 0.4s infinite; }
`

export default function EdumanWidget({ suggestions, onAction, onRefresh, loading }) {
  const [open, setOpen]           = useState(false)
  const [hasNew, setHasNew]       = useState(false)
  const [showGreet, setShowGreet] = useState(false)   // "Hey it's Eduman" bubble
  const [greetDone, setGreetDone] = useState(false)   // bubble has been shown once
  const [waving, setWaving]       = useState(false)
  const [introduced, setIntroduced] = useState(false) // robot has done intro animation
  const panelRef  = useRef(null)
  const greetTimer = useRef(null)
  const hideTimer  = useRef(null)

  // Inject keyframes once
  useEffect(() => {
    if (document.getElementById('eduman-styles')) return
    const tag = document.createElement('style')
    tag.id = 'eduman-styles'
    tag.textContent = STYLES
    document.head.appendChild(tag)
  }, [])

  // On mount: intro animation → then show greeting bubble after 1.2s
  // Bubble stays until user clicks the robot or takes an action
  useEffect(() => {
    const introTimer = setTimeout(() => {
      setIntroduced(true)
      greetTimer.current = setTimeout(() => {
        setShowGreet(true)
        setWaving(true)
        // Stop waving after 1s but keep bubble visible
        hideTimer.current = setTimeout(() => setWaving(false), 1000)
      }, 600)
    }, 400)

    return () => {
      clearTimeout(introTimer)
      clearTimeout(greetTimer.current)
      clearTimeout(hideTimer.current)
    }
  }, [])

  // Re-show bubble whenever suggestions update (action taken → new state)
  useEffect(() => {
    if (!introduced) return
    const actionable = suggestions.filter(s => s.id !== 'all_good')
    // Always show bubble when there are suggestions or when all is resolved
    setShowGreet(true)
    setWaving(true)
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setWaving(false), 1000)
  }, [suggestions])

  // Notification dot
  useEffect(() => {
    const urgent = suggestions.some(s => s.level === 'critical' || s.level === 'important')
    setHasNew(urgent)
  }, [suggestions])

  // Close on outside click
  useEffect(() => {
    function handleClick(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  function handleOpen() {
    clearTimeout(hideTimer.current)
    setShowGreet(false)   // hide bubble when opening chat
    setWaving(false)
    setOpen(o => !o)
    setHasNew(false)
  }

  function handleAction(tab) {
    setOpen(false)
    // Bubble will reappear via the suggestions useEffect after Eduman refreshes
    onAction(tab)
  }

  const allGood = suggestions.length === 1 && suggestions[0].id === 'all_good'

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2" ref={panelRef}>

      {/* ── Chat panel ── */}
      {open && (
        <div className="w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden eduman-intro">
          {/* Header */}
          <div className="bg-indigo-600 px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center overflow-hidden shrink-0">
                <img src="/robot.png" alt="Eduman" className="w-6 h-6 object-contain" />
              </div>
              <div>
                <p className="text-white text-sm font-semibold">Eduman</p>
                <p className="text-indigo-200 text-xs">School Intelligence Assistant</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={onRefresh}
                disabled={loading}
                className="p-1.5 text-indigo-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title="Refresh"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 text-indigo-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-96">
            {/* Greeting message */}
            <div className="flex gap-3 items-start eduman-bubble-in">
              <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 overflow-hidden">
                <img src="/robot.png" alt="Eduman" className="w-5 h-5 object-contain" />
              </div>
              <div className="bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-gray-700">
                {loading ? (
                  <span className="flex items-center gap-1.5">
                    Thinking
                    <span className="flex gap-1 ml-1">
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full eduman-dot-1" />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full eduman-dot-2" />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full eduman-dot-3" />
                    </span>
                  </span>
                ) : allGood
                  ? "Everything looks great! Your school is fully set up. Keep up the good work 🎉"
                  : (() => {
                      const actionable = suggestions.filter(s => s.id !== 'all_good')
                      const total = actionable.length
                      const hasCritical = actionable.some(s => s.level === 'critical')
                      const hasImportant = actionable.some(s => s.level === 'important')
                      const word = hasCritical ? 'urgent' : hasImportant ? 'important' : 'pending'
                      return `I've found ${total} ${word} action${total !== 1 ? 's' : ''} that need${total === 1 ? 's' : ''} your attention.`
                    })()
                }
              </div>
            </div>

            {/* Suggestions */}
            {!loading && !allGood && suggestions.map((s, i) => (
              <div key={s.id} className="eduman-bubble-in" style={{ animationDelay: `${i * 120}ms` }}>
                <EdumanMessage suggestion={s} onAction={handleAction} />
              </div>
            ))}

            {!loading && allGood && (
              <div className="flex gap-3 items-start eduman-bubble-in" style={{ animationDelay: '120ms' }}>
                <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 overflow-hidden">
                  <img src="/robot.png" alt="Eduman" className="w-5 h-5 object-contain" />
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-emerald-700">
                  ✓ Students enrolled · ✓ Classes created · ✓ Teachers approved · ✓ Subjects added
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 shrink-0">
            <p className="text-xs text-gray-400 text-center">Eduman · Rule-based school assistant</p>
          </div>
        </div>
      )}

      {/* ── "Hey it's Eduman" greeting bubble ── */}
      {showGreet && !open && (
        <div className="eduman-bubble-in flex flex-col items-end mr-1">
          <div className="bg-white border border-indigo-200 shadow-lg rounded-2xl rounded-br-sm px-4 py-2.5 max-w-[210px]">
            {(() => {
              // Use the actual suggestions shown in the chat panel
              const actionable = suggestions.filter(s => s.id !== 'all_good')
              const total = actionable.length  // this is exactly what the chat shows (max 3)
              const hasCritical  = actionable.some(s => s.level === 'critical')
              const hasImportant = actionable.some(s => s.level === 'important')

              if (total === 0 || suggestions[0]?.id === 'all_good') {
                return (
                  <p className="text-sm font-semibold text-emerald-600 whitespace-nowrap">
                    All good! 🎉
                  </p>
                )
              }

              const urgencyColor = hasCritical
                ? 'text-red-600'
                : hasImportant
                ? 'text-amber-600'
                : 'text-indigo-600'

              const urgencyWord = hasCritical
                ? 'urgent'
                : hasImportant
                ? 'important'
                : 'pending'

              return (
                <>
                  <p className="text-sm font-bold text-indigo-700">Hey, I'm Eduman 👋</p>
                  <p className={`text-xs font-medium mt-0.5 ${urgencyColor}`}>
                    {total} {urgencyWord} action{total !== 1 ? 's' : ''} need{total === 1 ? 's' : ''} you!
                  </p>
                </>
              )
            })()}
          </div>
          {/* tail */}
          <div className="w-3 h-2 overflow-hidden mr-3">
            <div className="w-3 h-3 bg-white border-r border-b border-indigo-200 rotate-45 translate-y-[-6px] translate-x-[2px]" />
          </div>
        </div>
      )}

      {/* ── Floating robot button ── */}
      <button
        onClick={handleOpen}
        className="relative flex items-center justify-center w-16 h-16 transition-transform duration-200 hover:scale-110 focus:outline-none"
        title="Eduman"
      >
        <img
          src="/robot.png"
          alt="Eduman"
          className={`w-16 h-16 object-contain drop-shadow-lg select-none
            ${!introduced ? 'opacity-0' : ''}
            ${introduced && !open ? (waving ? 'eduman-wave' : 'eduman-bounce') : ''}
            ${introduced && !open ? 'eduman-intro' : ''}
          `}
          style={!introduced ? { opacity: 0 } : {}}
        />

        {/* Close X when open */}
        {open && (
          <span className="absolute inset-0 flex items-center justify-center">
            <X className="w-6 h-6 text-gray-500" />
          </span>
        )}

        {/* Notification dot */}
        {!open && hasNew && (
          <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white animate-pulse" />
        )}
      </button>
    </div>
  )
}
