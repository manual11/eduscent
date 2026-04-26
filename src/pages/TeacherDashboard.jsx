import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import {
  GraduationCap, Users, BookOpen, Mail, LayoutDashboard,
  LogOut, Bell, Search, Send, X, Menu, ChevronRight,
  CheckCircle, XCircle, UserCircle, ClipboardList, BarChart3,
  Hash, School, BookMarked, Phone
} from 'lucide-react'

// ── Shared primitives (same design system as admin) ───────────────────────────

function Badge({ variant = 'default', children }) {
  const styles = {
    pending:  'bg-amber-50 text-amber-700 border border-amber-200',
    approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    active:   'bg-emerald-50 text-emerald-700 border border-emerald-200',
    rejected: 'bg-red-50 text-red-700 border border-red-200',
    indigo:   'bg-indigo-50 text-indigo-700 border border-indigo-200',
    default:  'bg-gray-100 text-gray-600 border border-gray-200',
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[variant] || styles.default}`}>
      {children}
    </span>
  )
}

function StatCard({ icon: Icon, label, value, color, sub }) {
  const colors = {
    indigo:  { bg: 'bg-indigo-100', text: 'text-indigo-600' },
    emerald: { bg: 'bg-emerald-100', text: 'text-emerald-600' },
    amber:   { bg: 'bg-amber-100',   text: 'text-amber-600'  },
    violet:  { bg: 'bg-violet-100',  text: 'text-violet-600' },
  }
  const c = colors[color] || colors.indigo
  return (
    <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4 transition-all duration-200 hover:shadow-md">
      <div className={`p-3 rounded-xl ${c.bg} shrink-0`}>
        <Icon className={`w-5 h-5 ${c.text}`} />
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className={`text-2xl font-bold ${c.text}`}>{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function Modal({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className={`bg-white rounded-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col shadow-xl`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

const inputCls = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors'

// ── Main Component ────────────────────────────────────────────────────────────

function TeacherDashboard() {
  const [user, setUser] = useState(null)
  const [teacher, setTeacher] = useState(null)
  const [school, setSchool] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Classes
  const [classes, setClasses] = useState([])
  const [classesLoading, setClassesLoading] = useState(false)

  // Students
  const [students, setStudents] = useState([])
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [studentSearch, setStudentSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')
  const [selectedStudent, setSelectedStudent] = useState(null)

  // Class students modal
  const [showClassStudents, setShowClassStudents] = useState(false)
  const [selectedClass, setSelectedClass] = useState(null)
  const [classStudents, setClassStudents] = useState([])

  // Stats
  const [stats, setStats] = useState({ totalClasses: 0, totalStudents: 0 })

  // Messages
  const [messages, setMessages] = useState([])
  const [sentMessages, setSentMessages] = useState([])
  const [messageLoading, setMessageLoading] = useState(false)
  const [messageError, setMessageError] = useState(null)
  const [messageSuccess, setMessageSuccess] = useState(null)
  const [showComposeForm, setShowComposeForm] = useState(false)
  const [composeMode, setComposeMode] = useState('individual')
  const [recipientType, setRecipientType] = useState('')
  const [selectedRecipient, setSelectedRecipient] = useState(null)
  const [recipientSearch, setRecipientSearch] = useState('')
  const [messageSubject, setMessageSubject] = useState('')
  const [messageContent, setMessageContent] = useState('')
  const [messageSentTab, setMessageSentTab] = useState('inbox')
  const [expandedMessages, setExpandedMessages] = useState(new Set())
  const [unreadCount, setUnreadCount] = useState(0)
  const messagesChannelRef = useRef(null)

  const navItems = [
    { id: 'overview',  label: 'Dashboard',   icon: LayoutDashboard },
    { id: 'classes',   label: 'My Classes',  icon: BookOpen },
    { id: 'students',  label: 'My Students', icon: GraduationCap },
    { id: 'attendance',label: 'Attendance',  icon: ClipboardList },
    { id: 'results',   label: 'Results',     icon: BarChart3 },
    { id: 'messages',  label: 'Messages',    icon: Mail },
    { id: 'profile',   label: 'Profile',     icon: UserCircle },
  ]

  const cleanupChannel = () => {
    if (messagesChannelRef.current) {
      try { supabase.removeChannel(messagesChannelRef.current) } catch (e) { /* ignore */ }
      messagesChannelRef.current = null
    }
  }

  // ── Load data on mount ──
  useEffect(() => {
    async function loadData() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { window.location.href = '/login'; return }
        setUser(user)

        // Get teacher record
        const { data: teacherData, error: teacherError } = await supabase
          .from('teachers')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'approved')
          .maybeSingle()

        if (teacherError || !teacherData) {
          // Not approved yet or not a teacher
          window.location.href = '/login'
          return
        }
        setTeacher(teacherData)

        // Get school
        const { data: schoolData } = await supabase
          .from('schools')
          .select('*')
          .eq('id', teacherData.school_id)
          .maybeSingle()
        setSchool(schoolData)

        // Load classes, students
        await Promise.all([
          fetchClasses(teacherData),
          fetchStudents(teacherData),
        ])
      } catch (err) {
        console.error('Error loading teacher data:', err)
      }
    }
    loadData()
    return () => cleanupChannel()
  }, [])

  async function fetchClasses(teacherData) {
    const t = teacherData || teacher
    if (!t) return
    try {
      setClassesLoading(true)
      const { data } = await supabase
        .from('classes')
        .select('*')
        .eq('teacher_id', t.id)
        .order('grade_level', { ascending: true })
      setClasses(data || [])
      setStats(prev => ({ ...prev, totalClasses: data?.length || 0 }))
    } catch (e) { console.error(e) } finally { setClassesLoading(false) }
  }

  async function fetchStudents(teacherData) {
    const t = teacherData || teacher
    if (!t) return
    try {
      setStudentsLoading(true)
      // Get grade levels from teacher's classes
      const { data: teacherClasses } = await supabase
        .from('classes')
        .select('grade_level')
        .eq('teacher_id', t.id)

      if (!teacherClasses || teacherClasses.length === 0) {
        setStudents([])
        setStats(prev => ({ ...prev, totalStudents: 0 }))
        return
      }

      const gradeLevels = [...new Set(teacherClasses.map(c => c.grade_level))]

      const { data } = await supabase
        .from('students')
        .select('*')
        .eq('school_id', t.school_id)
        .in('grade_level', gradeLevels)
        .order('surname', { ascending: true })

      setStudents(data || [])
      setStats(prev => ({ ...prev, totalStudents: data?.length || 0 }))
    } catch (e) { console.error(e) } finally { setStudentsLoading(false) }
  }

  async function fetchClassStudents(gradeLevel) {
    if (!teacher) return
    try {
      const { data } = await supabase
        .from('students')
        .select('*')
        .eq('school_id', teacher.school_id)
        .eq('grade_level', gradeLevel)
        .order('surname', { ascending: true })
      setClassStudents(data || [])
    } catch (e) { console.error(e) }
  }

  // ── Messages ──
  async function fetchMessages() {
    if (!teacher || !user) return
    try {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('school_id', teacher.school_id)
        .eq('receiver_id', user.id)
        .order('created_at', { ascending: false })
      setMessages(data || [])
      setUnreadCount((data || []).filter(m => !m.is_read).length)
    } catch (e) { setMessageError('Failed to load messages') }
  }

  async function fetchSentMessages() {
    if (!teacher || !user) return
    try {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('school_id', teacher.school_id)
        .eq('sender_id', user.id)
        .order('created_at', { ascending: false })
      setSentMessages(data || [])
    } catch (e) { setMessageError('Failed to load sent messages') }
  }

  function getFilteredRecipients() {
    if (!recipientSearch.trim()) return []
    const q = recipientSearch.toLowerCase()
    switch (recipientType) {
      case 'superadmin':
        return [{ id: 'superadmin', name: 'Super Admin', email: 'superadmin@eduscent.com' }]
      case 'school_admin':
        return [{ id: teacher?.school_id, name: `${school?.school_name} Admin`, email: 'admin' }]
      case 'parent':
        return students
          .filter(s => s.parent_name?.toLowerCase().includes(q) || s.parent_phone?.includes(q))
          .map(s => ({ id: s.parent_id || s.id, name: s.parent_name, email: s.parent_phone || 'N/A', student: `${s.surname} ${s.first_name}` }))
          .slice(0, 10)
      case 'student':
        return students
          .filter(s => `${s.surname} ${s.first_name}`.toLowerCase().includes(q) || s.upi?.includes(q))
          .map(s => ({ id: s.id, name: `${s.surname} ${s.first_name}`, email: s.upi, adm_no: s.adm_no }))
          .slice(0, 10)
      default: return []
    }
  }

  async function sendMessage() {
    if (!teacher || !user) return
    if (!selectedRecipient) { setMessageError('Please select a recipient'); return }
    if (!messageSubject.trim() || !messageContent.trim()) { setMessageError('Please fill in subject and message'); return }
    setMessageLoading(true); setMessageError(null)
    try {
      const { error } = await supabase.from('messages').insert([{
        school_id: teacher.school_id,
        sender_id: user.id,
        sender_type: 'teacher',
        sender_name: teacher.full_name,
        receiver_id: selectedRecipient.id,
        receiver_type: recipientType,
        subject: messageSubject,
        content: messageContent,
        created_at: new Date().toISOString(),
      }])
      if (error) throw error
      setMessageSubject(''); setMessageContent(''); setSelectedRecipient(null)
      setRecipientSearch(''); setRecipientType(''); setShowComposeForm(false)
      setMessageSuccess('Message sent!')
      await Promise.all([fetchMessages(), fetchSentMessages()])
      setTimeout(() => setMessageSuccess(null), 3000)
    } catch (e) { setMessageError('Failed to send message') } finally { setMessageLoading(false) }
  }

  function toggleExpand(id) {
    const s = new Set(expandedMessages)
    s.has(id) ? s.delete(id) : s.add(id)
    setExpandedMessages(s)
  }

  function subscribeToMessages() {
    if (!user || !teacher) return
    cleanupChannel()
    const channel = supabase.channel('teacher-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `school_id=eq.${teacher.school_id}` }, (payload) => {
        const m = payload.new
        if (m.receiver_id === user.id) { setMessages(prev => [m, ...prev]); if (!m.is_read) setUnreadCount(p => p + 1) }
        else if (m.sender_id === user.id) setSentMessages(prev => [m, ...prev])
      })
      .subscribe()
    messagesChannelRef.current = channel
  }

  useEffect(() => {
    if (teacher) { messageSentTab === 'inbox' ? fetchMessages() : fetchSentMessages() }
    subscribeToMessages()
    return () => cleanupChannel()
  }, [teacher, messageSentTab])

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  // ── Loading state ──
  if (!user || !teacher) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">

      {/* ── Sidebar ── */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-indigo-950 flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0`}>
        {/* Logo */}
        <div className="px-5 py-5 border-b border-indigo-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-white font-bold text-sm truncate">{school?.school_name || 'Eduscent'}</p>
              <p className="text-indigo-400 text-xs">Teacher Portal</p>
            </div>
          </div>
        </div>

        {/* Nav */}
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
              <span className="flex-1 text-left">{item.label}</span>
              {item.id === 'messages' && unreadCount > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${activeTab === item.id ? 'bg-indigo-500 text-white' : 'bg-red-500 text-white'}`}>
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Teacher code + user */}
        <div className="px-4 py-4 border-t border-indigo-900 shrink-0">
          {teacher.teacher_code && (
            <div className="mb-3 px-3 py-2 bg-indigo-900 rounded-lg">
              <p className="text-indigo-400 text-xs mb-0.5">Teacher Code</p>
              <p className="text-white font-mono font-bold text-base tracking-widest">{teacher.teacher_code}</p>
            </div>
          )}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {teacher.full_name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-medium truncate">{teacher.full_name}</p>
              <p className="text-indigo-400 text-xs truncate">{teacher.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-indigo-300 hover:text-white hover:bg-indigo-900 rounded-lg text-sm transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Sidebar overlay (mobile) */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base font-semibold text-gray-900">
                {navItems.find(n => n.id === activeTab)?.label}
              </h1>
              <p className="text-xs text-gray-500 hidden sm:flex items-center gap-1">
                <span>{teacher.full_name}</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-indigo-600">{navItems.find(n => n.id === activeTab)?.label}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />}
            </button>
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
              {teacher.full_name?.[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6 overflow-auto">

          {/* ══ OVERVIEW ══ */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-fade-in">

              {/* Welcome card */}
              <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-2xl p-6 text-white">
                <p className="text-indigo-200 text-sm font-medium mb-1">Welcome back</p>
                <h2 className="text-2xl font-bold mb-1">{teacher.full_name}</h2>
                <p className="text-indigo-200 text-sm">{school?.school_name}</p>
                {teacher.teacher_code && (
                  <div className="mt-4 inline-flex items-center gap-2 bg-indigo-500/40 px-4 py-2 rounded-xl">
                    <Hash className="w-4 h-4 text-indigo-200" />
                    <span className="text-indigo-100 text-xs">Teacher Code</span>
                    <span className="font-mono font-bold text-white text-lg tracking-widest">{teacher.teacher_code}</span>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                <StatCard icon={BookOpen}      label="My Classes"      value={stats.totalClasses}  color="indigo"  />
                <StatCard icon={GraduationCap} label="My Students"     value={stats.totalStudents} color="emerald" />
                <StatCard icon={ClipboardList} label="Today's Classes" value="—" color="amber" sub="Coming soon" />
              </div>

              {/* Teacher info card */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                  <UserCircle className="w-4 h-4 text-indigo-500" />
                  Teacher Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-indigo-50 rounded-lg shrink-0">
                      <Hash className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Teacher Code</p>
                      <p className="font-mono font-bold text-indigo-600 text-lg tracking-widest">{teacher.teacher_code || '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-emerald-50 rounded-lg shrink-0">
                      <BookMarked className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Subject</p>
                      <p className="font-medium text-gray-800">{teacher.subject_assigned || '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-violet-50 rounded-lg shrink-0">
                      <BookOpen className="w-4 h-4 text-violet-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Class Assigned</p>
                      <p className="font-medium text-gray-800">{teacher.class_assigned || '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-amber-50 rounded-lg shrink-0">
                      <School className="w-4 h-4 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">School</p>
                      <p className="font-medium text-gray-800">{school?.school_name || '—'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick schedule placeholder */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-indigo-500" />
                  Today's Schedule
                </h3>
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <ClipboardList className="w-10 h-10 text-gray-200 mb-3" />
                  <p className="text-gray-400 text-sm font-medium">Schedule coming soon</p>
                  <p className="text-gray-300 text-xs mt-1">Timetable management will be available in a future update</p>
                </div>
              </div>
            </div>
          )}

          {/* ══ MY CLASSES ══ */}
          {activeTab === 'classes' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-base font-semibold text-gray-900">My Classes</h2>

              {classesLoading ? (
                <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-400 text-sm">Loading classes...</div>
              ) : classes.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                  <BookOpen className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">No classes assigned yet</p>
                  <p className="text-gray-400 text-sm mt-1">Your school admin will assign classes to you</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {classes.map(cls => {
                    const count = students.filter(s => s.grade_level === cls.grade_level).length
                    return (
                      <div key={cls.id} className="bg-white rounded-xl shadow-sm p-5 transition-all duration-200 hover:shadow-md border border-gray-100">
                        <div className="flex items-start justify-between mb-3">
                          <div className="p-2.5 bg-indigo-100 rounded-xl">
                            <BookOpen className="w-5 h-5 text-indigo-600" />
                          </div>
                          {cls.curriculum_type && (
                            <span className="bg-violet-50 text-violet-700 text-xs px-2 py-0.5 rounded-full font-medium border border-violet-200">
                              {cls.curriculum_type}
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-gray-900 mb-0.5">{cls.class_name}</h3>
                        <p className="text-xs text-gray-500 mb-3">{cls.grade_level}</p>

                        <div className="flex items-center gap-2 mb-4">
                          <GraduationCap className="w-3.5 h-3.5 text-gray-400" />
                          <span className="text-xs text-gray-500">{count} student{count !== 1 ? 's' : ''}</span>
                          {teacher.subject_assigned && (
                            <>
                              <span className="text-gray-300">·</span>
                              <BookMarked className="w-3.5 h-3.5 text-gray-400" />
                              <span className="text-xs text-gray-500">{teacher.subject_assigned}</span>
                            </>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={async () => {
                              await fetchClassStudents(cls.grade_level)
                              setSelectedClass(cls)
                              setShowClassStudents(true)
                            }}
                            className="flex-1 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                          >
                            View Students
                          </button>
                          <button
                            onClick={() => setActiveTab('attendance')}
                            className="flex-1 py-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                          >
                            Attendance
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ══ MY STUDENTS ══ */}
          {activeTab === 'students' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-base font-semibold text-gray-900">My Students</h2>

              <div className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex flex-col sm:flex-row gap-3 mb-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search by name, UPI, parent..."
                      value={studentSearch}
                      onChange={e => setStudentSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  <select
                    value={gradeFilter}
                    onChange={e => setGradeFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">All Grades</option>
                    {[...new Set(classes.map(c => c.grade_level))].map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>

                {studentsLoading ? (
                  <div className="text-center py-10 text-gray-400 text-sm">Loading students...</div>
                ) : students.length === 0 ? (
                  <div className="text-center py-12">
                    <GraduationCap className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">No students found</p>
                    <p className="text-gray-400 text-sm mt-1">Students will appear here once enrolled in your classes</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">UPI</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Gender</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Parent Contact</th>
                          <th className="text-right py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Profile</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {students
                          .filter(s => {
                            const name = `${s.surname} ${s.first_name}`.toLowerCase()
                            const q = studentSearch.toLowerCase()
                            const matchSearch = !q || name.includes(q) || s.upi?.includes(q) || s.parent_name?.toLowerCase().includes(q) || s.parent_phone?.includes(q)
                            const matchGrade = !gradeFilter || s.grade_level === gradeFilter
                            return matchSearch && matchGrade
                          })
                          .map(student => (
                            <tr key={student.id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setSelectedStudent(student)}>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xs font-bold shrink-0">
                                    {student.surname?.[0]?.toUpperCase()}
                                  </div>
                                  <span className="text-sm font-medium text-gray-900">{student.surname}, {student.first_name}</span>
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono text-xs text-gray-500 hidden sm:table-cell">{student.upi}</td>
                              <td className="py-3 px-4">
                                <span className="bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full font-medium">{student.grade_level}</span>
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600 hidden md:table-cell">{student.gender}</td>
                              <td className="py-3 px-4 hidden md:table-cell">
                                <div className="text-xs">
                                  <p className="text-gray-700 font-medium">{student.parent_name}</p>
                                  <p className="text-gray-400">{student.parent_phone}</p>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button className="text-xs text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-2 py-1 rounded-lg transition-colors">
                                  View
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══ ATTENDANCE ══ */}
          {activeTab === 'attendance' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-base font-semibold text-gray-900">Attendance</h2>
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <ClipboardList className="w-14 h-14 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-500 font-semibold text-lg">Attendance Coming Soon</p>
                <p className="text-gray-400 text-sm mt-2 max-w-sm mx-auto">
                  Mark and track daily attendance for your classes. This feature will be available in the next update.
                </p>
              </div>
            </div>
          )}

          {/* ══ RESULTS ══ */}
          {activeTab === 'results' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-base font-semibold text-gray-900">Results & Grades</h2>
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <BarChart3 className="w-14 h-14 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-500 font-semibold text-lg">Results Coming Soon</p>
                <p className="text-gray-400 text-sm mt-2 max-w-sm mx-auto">
                  Enter and manage student grades and exam results. This feature will be available in the next update.
                </p>
              </div>
            </div>
          )}

          {/* ══ MESSAGES ══ */}
          {activeTab === 'messages' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-900">Messages</h2>
                <button
                  onClick={() => setShowComposeForm(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  <Send className="w-4 h-4" /> Compose
                </button>
              </div>

              {messageError && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{messageError}</div>}
              {messageSuccess && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm">{messageSuccess}</div>}

              <div className="flex gap-2">
                {[
                  { id: 'inbox', label: `Inbox${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
                  { id: 'sent', label: 'Sent' },
                ].map(t => (
                  <button
                    key={t.id}
                    onClick={() => setMessageSentTab(t.id)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${messageSentTab === t.id ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {messageLoading && <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">Loading...</div>}

                {!messageLoading && messageSentTab === 'inbox' && messages.length === 0 && (
                  <div className="bg-white rounded-xl shadow-sm p-10 text-center">
                    <Mail className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                    <p className="text-gray-400 text-sm">No messages in inbox</p>
                  </div>
                )}
                {!messageLoading && messageSentTab === 'sent' && sentMessages.length === 0 && (
                  <div className="bg-white rounded-xl shadow-sm p-10 text-center">
                    <Send className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                    <p className="text-gray-400 text-sm">No sent messages</p>
                  </div>
                )}

                {(messageSentTab === 'inbox' ? messages : sentMessages).map(msg => (
                  <div
                    key={msg.id}
                    className={`bg-white rounded-xl shadow-sm p-4 border-l-4 transition-all duration-200 hover:shadow-md ${!msg.is_read && messageSentTab === 'inbox' ? 'border-indigo-500 bg-indigo-50/30' : 'border-transparent'}`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 text-sm">
                          {messageSentTab === 'inbox' ? msg.sender_name : `To: ${msg.receiver_type}`}
                        </p>
                        <p className="text-sm text-gray-600 font-medium">{msg.subject}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!msg.is_read && messageSentTab === 'inbox' && <span className="w-2 h-2 bg-indigo-500 rounded-full" />}
                        <span className="text-xs text-gray-400">{new Date(msg.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">
                      {expandedMessages.has(msg.id) ? msg.content : msg.content?.substring(0, 120) + (msg.content?.length > 120 ? '...' : '')}
                    </p>
                    {msg.content?.length > 120 && (
                      <button onClick={() => toggleExpand(msg.id)} className="mt-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium">
                        {expandedMessages.has(msg.id) ? 'Show less' : 'Read more'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══ PROFILE ══ */}
          {activeTab === 'profile' && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="text-base font-semibold text-gray-900">My Profile</h2>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-5 mb-6 pb-6 border-b border-gray-100">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-2xl font-bold shrink-0">
                    {teacher.full_name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{teacher.full_name}</h3>
                    <p className="text-gray-500 text-sm">{teacher.email}</p>
                    <div className="mt-1.5"><Badge variant="approved">Approved</Badge></div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {[
                    { label: 'Teacher Code', value: teacher.teacher_code, mono: true, color: 'text-indigo-600' },
                    { label: 'Subject', value: teacher.subject_assigned || '—' },
                    { label: 'Class Assigned', value: teacher.class_assigned || '—' },
                    { label: 'School', value: school?.school_name || '—' },
                    { label: 'School Code', value: school?.school_code, mono: true },
                    { label: 'School Level', value: school?.school_level, capitalize: true },
                  ].map(item => (
                    <div key={item.label} className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">{item.label}</p>
                      <p className={`font-semibold text-gray-800 ${item.mono ? 'font-mono tracking-wider' : ''} ${item.color || ''} ${item.capitalize ? 'capitalize' : ''}`}>
                        {item.value || '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ══ MODALS ══ */}

      {/* Compose Message */}
      <Modal
        open={showComposeForm}
        onClose={() => { setShowComposeForm(false); setSelectedRecipient(null); setRecipientSearch(''); setRecipientType(''); setMessageSubject(''); setMessageContent(''); setMessageError(null) }}
        title="Compose Message"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Type</label>
            <select
              value={recipientType}
              onChange={e => { setRecipientType(e.target.value); setSelectedRecipient(null); setRecipientSearch('') }}
              className={inputCls}
            >
              <option value="">Select type</option>
              <option value="superadmin">Super Admin</option>
              <option value="school_admin">School Admin</option>
              <option value="parent">Parent</option>
              <option value="student">Student</option>
            </select>
          </div>

          {recipientType && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Recipient</label>
              {recipientType === 'superadmin' || recipientType === 'school_admin' ? (
                <div
                  onClick={() => setSelectedRecipient(getFilteredRecipients()[0] || null)}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm cursor-pointer hover:bg-indigo-50 transition-colors"
                >
                  {recipientType === 'superadmin' ? 'Super Admin' : `${school?.school_name} Admin`}
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder={`Search ${recipientType}...`}
                    value={recipientSearch}
                    onChange={e => setRecipientSearch(e.target.value)}
                    className={inputCls}
                  />
                  {recipientSearch && getFilteredRecipients().length > 0 && (
                    <div className="mt-1 border border-gray-200 rounded-lg max-h-40 overflow-y-auto shadow-sm">
                      {getFilteredRecipients().map(r => (
                        <div
                          key={r.id}
                          onClick={() => { setSelectedRecipient(r); setRecipientSearch('') }}
                          className="px-3 py-2 hover:bg-indigo-50 cursor-pointer border-b border-gray-100 last:border-0"
                        >
                          <p className="text-sm font-medium text-gray-900">{r.name}</p>
                          <p className="text-xs text-gray-500">{r.email}</p>
                          {r.student && <p className="text-xs text-gray-400">Student: {r.student}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
              {selectedRecipient && (
                <div className="mt-2 px-3 py-2 bg-indigo-50 rounded-lg text-sm text-indigo-700">
                  Selected: <strong>{selectedRecipient.name}</strong>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subject <span className="text-red-500">*</span></label>
            <input type="text" value={messageSubject} onChange={e => setMessageSubject(e.target.value)} className={inputCls} placeholder="Message subject" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Message <span className="text-red-500">*</span></label>
            <textarea value={messageContent} onChange={e => setMessageContent(e.target.value)} rows={5} className={inputCls} placeholder="Type your message..." />
          </div>

          {messageError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{messageError}</div>}

          <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
            <button onClick={() => setShowComposeForm(false)} className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium transition-colors">
              Cancel
            </button>
            <button onClick={sendMessage} disabled={messageLoading} className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
              <Send className="w-4 h-4" /> {messageLoading ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Class Students Modal */}
      <Modal
        open={showClassStudents && !!selectedClass}
        onClose={() => { setShowClassStudents(false); setSelectedClass(null); setClassStudents([]) }}
        title={selectedClass ? `Students — ${selectedClass.class_name}` : ''}
        maxWidth="max-w-3xl"
      >
        {classStudents.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">No students enrolled in this class yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">UPI</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Gender</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Parent</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Phone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {classStudents.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => { setSelectedStudent(s); setShowClassStudents(false) }}>
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">{s.surname}, {s.first_name} {s.middle_name || ''}</td>
                    <td className="py-3 px-4 font-mono text-xs text-gray-500">{s.upi}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 hidden sm:table-cell">{s.gender}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 hidden sm:table-cell">{s.parent_name}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 hidden md:table-cell">{s.parent_phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {/* Student Profile Modal */}
      <Modal
        open={!!selectedStudent}
        onClose={() => setSelectedStudent(null)}
        title="Student Profile"
        maxWidth="max-w-lg"
      >
        {selectedStudent && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
              <div className="w-14 h-14 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-700 text-xl font-bold shrink-0">
                {selectedStudent.surname?.[0]?.toUpperCase()}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">{selectedStudent.surname}, {selectedStudent.first_name} {selectedStudent.middle_name || ''}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full font-medium">{selectedStudent.grade_level}</span>
                  <span className="font-mono text-xs text-gray-500">{selectedStudent.upi}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Admission No', value: selectedStudent.adm_no },
                { label: 'Gender', value: selectedStudent.gender },
                { label: 'Date of Birth', value: selectedStudent.dob },
                { label: 'Nationality', value: selectedStudent.nationality },
                { label: 'County', value: selectedStudent.county },
                { label: 'Sub County', value: selectedStudent.sub_county },
              ].map(item => (
                <div key={item.label} className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500 mb-0.5">{item.label}</p>
                  <p className="text-sm font-medium text-gray-800">{item.value || '—'}</p>
                </div>
              ))}
            </div>

            <div className="p-4 bg-indigo-50 rounded-xl">
              <p className="text-xs font-semibold text-indigo-700 mb-2 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" /> Parent / Guardian
              </p>
              <p className="text-sm font-medium text-gray-900">{selectedStudent.parent_name}</p>
              <p className="text-sm text-gray-600">{selectedStudent.parent_phone}</p>
            </div>

            {selectedStudent.special_needs && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <p className="text-xs font-semibold text-amber-700 mb-1">Special Needs</p>
                <p className="text-sm text-amber-800">{selectedStudent.special_needs}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

    </div>
  )
}

export default TeacherDashboard
