import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { getStudentSession, clearStudentSession, setStudentSession } from '../lib/studentAuth'
import {
  GraduationCap, BookOpen, BarChart3, Mail, UserCircle,
  LogOut, Menu, X, ChevronRight, Eye, EyeOff, CheckCircle
} from 'lucide-react'

const inputCls = 'w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors'

export default function StudentDashboard() {
  const [student, setStudent]       = useState(null)
  const [activeTab, setActiveTab]   = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Force PIN change
  const [showPinChange, setShowPinChange] = useState(false)
  const [newPin, setNewPin]         = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [showNew, setShowNew]       = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [pinError, setPinError]     = useState('')
  const [pinSaving, setPinSaving]   = useState(false)
  const [pinDone, setPinDone]       = useState(false)

  // School subjects
  const [subjects, setSubjects]     = useState([])

  const navItems = [
    { id: 'overview',  label: 'Dashboard',   icon: GraduationCap },
    { id: 'subjects',  label: 'My Subjects',  icon: BookOpen },
    { id: 'results',   label: 'My Results',   icon: BarChart3 },
    { id: 'messages',  label: 'Messages',     icon: Mail },
    { id: 'profile',   label: 'Profile',      icon: UserCircle },
  ]

  useEffect(() => {
    const session = getStudentSession()
    if (!session) { window.location.href = '/student-login'; return }
    setStudent(session)

    // Force PIN change on first login
    if (!session.pin_changed) setShowPinChange(true)

    // Load subjects
    fetchSubjects(session.school_id)
  }, [])

  async function fetchSubjects(schoolId) {
    try {
      const { data } = await supabase
        .from('subjects')
        .select('id, name')
        .eq('school_id', schoolId)
        .order('name', { ascending: true })
      setSubjects(data || [])
    } catch (e) { console.error(e) }
  }

  async function handlePinChange(e) {
    e.preventDefault()
    setPinError('')

    if (newPin.length < 6) { setPinError('PIN must be 6 digits'); return }
    if (!/^\d{6}$/.test(newPin)) { setPinError('PIN must be 6 numbers only'); return }
    if (newPin !== confirmPin) { setPinError('PINs do not match'); return }

    setPinSaving(true)
    try {
      const { error } = await supabase
        .from('student_access')
        .update({ access_pin: newPin, pin_changed: true, updated_at: new Date().toISOString() })
        .eq('id', student.access_id)

      if (error) throw error

      // Update session
      const updated = { ...student, pin_changed: true }
      setStudentSession(updated)
      setStudent(updated)
      setPinDone(true)

      setTimeout(() => {
        setShowPinChange(false)
        setPinDone(false)
        setNewPin('')
        setConfirmPin('')
      }, 1800)
    } catch (err) {
      setPinError('Failed to update PIN. Please try again.')
    } finally {
      setPinSaving(false)
    }
  }

  function handleLogout() {
    clearStudentSession()
    window.location.href = '/student-login'
  }

  if (!student) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">

      {/* ── Sidebar ── */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-indigo-950 flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0`}>
        <div className="px-5 py-5 border-b border-indigo-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-white font-bold text-sm truncate">{student.school_name}</p>
              <p className="text-indigo-400 text-xs">Student Portal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); setSidebarOpen(false) }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === item.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-indigo-300 hover:bg-indigo-900 hover:text-white'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-indigo-900 shrink-0">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {student.first_name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-medium truncate">{student.first_name} {student.surname}</p>
              <p className="text-indigo-400 text-xs">{student.grade_level}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-indigo-300 hover:text-white hover:bg-indigo-900 rounded-lg text-sm transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base font-semibold text-gray-900">{navItems.find(n => n.id === activeTab)?.label}</h1>
              <p className="text-xs text-gray-500 hidden sm:flex items-center gap-1">
                <span>{student.first_name} {student.surname}</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-indigo-600">{navItems.find(n => n.id === activeTab)?.label}</span>
              </p>
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
            {student.first_name?.[0]?.toUpperCase()}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-auto">

          {/* ── OVERVIEW ── */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-fade-in">
              {/* Welcome */}
              <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-6 text-white">
                <p className="text-indigo-200 text-sm mb-1">Good day 👋</p>
                <h2 className="text-2xl font-bold">Hello, {student.first_name}!</h2>
                <p className="text-indigo-200 text-sm mt-1">{student.school_name}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-medium">{student.grade_level}</span>
                  <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-medium font-mono">UPI: {student.upi}</span>
                  <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-medium">Adm: {student.adm_no}</span>
                </div>
              </div>

              {/* Quick stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
                  <div className="p-3 bg-indigo-100 rounded-xl shrink-0">
                    <BookOpen className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Subjects</p>
                    <p className="text-2xl font-bold text-indigo-600">{subjects.length}</p>
                  </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
                  <div className="p-3 bg-amber-100 rounded-xl shrink-0">
                    <BarChart3 className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Assignments</p>
                    <p className="text-2xl font-bold text-amber-600">—</p>
                  </div>
                </div>
              </div>

              {/* Quick actions */}
              <div className="bg-white rounded-xl shadow-sm p-5">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Quick Actions</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setActiveTab('subjects')} className="flex items-center gap-2 px-4 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-sm font-medium transition-colors">
                    <BookOpen className="w-4 h-4" /> My Subjects
                  </button>
                  <button onClick={() => setActiveTab('results')} className="flex items-center gap-2 px-4 py-3 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-xl text-sm font-medium transition-colors">
                    <BarChart3 className="w-4 h-4" /> My Results
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── SUBJECTS ── */}
          {activeTab === 'subjects' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-base font-semibold text-gray-900">My Subjects</h2>
              {subjects.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                  <BookOpen className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-500">No subjects added yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {subjects.map((s, i) => (
                    <div key={s.id} className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-3 hover:shadow-md transition-all">
                      <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm shrink-0">
                        {i + 1}
                      </div>
                      <span className="text-sm font-medium text-gray-800">{s.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── RESULTS ── */}
          {activeTab === 'results' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-base font-semibold text-gray-900">My Results</h2>
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <BarChart3 className="w-14 h-14 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-500 font-semibold">Results Coming Soon</p>
                <p className="text-gray-400 text-sm mt-2">Your exam results will appear here once published by your teacher.</p>
              </div>
            </div>
          )}

          {/* ── MESSAGES ── */}
          {activeTab === 'messages' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-base font-semibold text-gray-900">Messages</h2>
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <Mail className="w-14 h-14 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-500 font-semibold">Messages Coming Soon</p>
                <p className="text-gray-400 text-sm mt-2">You'll be able to receive messages from your teachers here.</p>
              </div>
            </div>
          )}

          {/* ── PROFILE ── */}
          {activeTab === 'profile' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-base font-semibold text-gray-900">My Profile</h2>
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-4 pb-5 border-b border-gray-100 mb-5">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-2xl font-bold shrink-0">
                    {student.first_name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{student.first_name} {student.middle_name || ''} {student.surname}</h3>
                    <p className="text-sm text-gray-500">{student.grade_level} · {student.school_name}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'UPI', value: student.upi, mono: true },
                    { label: 'Admission No', value: student.adm_no },
                    { label: 'Grade', value: student.grade_level },
                    { label: 'School', value: student.school_name },
                  ].map(item => (
                    <div key={item.label} className="p-3 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 mb-0.5">{item.label}</p>
                      <p className={`text-sm font-semibold text-gray-800 ${item.mono ? 'font-mono' : ''}`}>{item.value || '—'}</p>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => { setShowPinChange(true); setPinError(''); setNewPin(''); setConfirmPin('') }}
                  className="mt-5 w-full py-2.5 border border-indigo-200 text-indigo-600 hover:bg-indigo-50 rounded-xl text-sm font-medium transition-colors"
                >
                  Change PIN
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ── Force PIN Change Modal ── */}
      {showPinChange && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8">
            {pinDone ? (
              <div className="text-center py-4">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-emerald-600" />
                </div>
                <p className="text-lg font-bold text-gray-900">PIN Changed!</p>
                <p className="text-sm text-gray-500 mt-1">Your account is now secure.</p>
              </div>
            ) : (
              <>
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-2xl">🔐</span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {student.pin_changed ? 'Change Your PIN' : 'Set Your PIN'}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {student.pin_changed
                      ? 'Enter a new 6-digit PIN for your account.'
                      : 'For your security, please set a new 6-digit PIN before continuing.'}
                  </p>
                </div>

                <form onSubmit={handlePinChange} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">New PIN</label>
                    <div className="relative">
                      <input
                        type={showNew ? 'text' : 'password'}
                        value={newPin}
                        onChange={e => { setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setPinError('') }}
                        className={`${inputCls} font-mono tracking-widest text-center text-xl pr-10`}
                        placeholder="••••••"
                        maxLength={6}
                        required
                      />
                      <button type="button" onClick={() => setShowNew(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                        {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirm PIN</label>
                    <div className="relative">
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        value={confirmPin}
                        onChange={e => { setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setPinError('') }}
                        className={`${inputCls} font-mono tracking-widest text-center text-xl pr-10`}
                        placeholder="••••••"
                        maxLength={6}
                        required
                      />
                      <button type="button" onClick={() => setShowConfirm(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                        {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {pinError && <p className="text-sm text-red-600 text-center">{pinError}</p>}

                  <button
                    type="submit"
                    disabled={pinSaving || newPin.length < 6 || confirmPin.length < 6}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
                  >
                    {pinSaving ? 'Saving...' : 'Save New PIN'}
                  </button>

                  {/* Only allow skip if PIN was already changed before */}
                  {student.pin_changed && (
                    <button
                      type="button"
                      onClick={() => setShowPinChange(false)}
                      className="w-full py-2 text-gray-400 hover:text-gray-600 text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
