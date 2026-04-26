import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import * as XLSX from 'xlsx'
import {
  GraduationCap, Users, BookOpen, Bell, Search, Plus, Upload, Download,
  CheckCircle, XCircle, Clock, Send, BarChart3, ChevronDown, Filter,
  MoreVertical, UserPlus, FileSpreadsheet, Menu, X, LogOut, Mail,
  LayoutDashboard, ChevronRight, School
} from 'lucide-react'

// ── Shared primitives ─────────────────────────────────────────────────────────

function Badge({ variant = 'default', children }) {
  const styles = {
    pending:  'bg-amber-50 text-amber-700 border border-amber-200',
    approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    active:   'bg-emerald-50 text-emerald-700 border border-emerald-200',
    rejected: 'bg-red-50 text-red-700 border border-red-200',
    default:  'bg-gray-100 text-gray-600 border border-gray-200',
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[variant] || styles.default}`}>
      {children}
    </span>
  )
}

function StatCard({ icon: Icon, label, value, color }) {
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
      </div>
    </div>
  )
}

function Modal({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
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

function FormField({ label, required, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  )
}

const inputCls = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors'

// ── Main Component ────────────────────────────────────────────────────────────

function SchoolDashboard() {
  const [user, setUser] = useState(null)
  const [school, setSchool] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Teachers
  const [pendingTeachers, setPendingTeachers] = useState([])
  const [approvedTeachers, setApprovedTeachers] = useState([])
  const [teacherLoading, setTeacherLoading] = useState(false)
  const [teacherError, setTeacherError] = useState(null)

  // Stats
  const [stats, setStats] = useState({ totalStudents: 0, totalTeachers: 0, totalParents: 0, totalClasses: 0 })

  // Students
  const [students, setStudents] = useState([])
  const [showStudentForm, setShowStudentForm] = useState(false)
  const [showExcelModal, setShowExcelModal] = useState(false)
  const [studentLoading, setStudentLoading] = useState(false)
  const [studentError, setStudentError] = useState(null)
  const [studentSuccess, setStudentSuccess] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')

  const [formData, setFormData] = useState({
    upi: '', assessment_no: '', surname: '', first_name: '', middle_name: '',
    birth_cert_no: '', dob: '', gender: '', nationality: '', county: '',
    sub_county: '', grade_level: '', adm_no: '', parent_name: '',
    parent_id: '', parent_phone: '', special_needs: '',
  })

  // Excel
  const fileInputRef = useRef(null)
  const [excelFile, setExcelFile] = useState(null)
  const [excelHeaders, setExcelHeaders] = useState([])
  const [columnMapping, setColumnMapping] = useState({})
  const [excelPreview, setExcelPreview] = useState([])
  const [isMappingMode, setIsMappingMode] = useState(false)
  const [excelError, setExcelError] = useState(null)

  // Classes
  const [classes, setClasses] = useState([])
  const [showStudentsModal, setShowStudentsModal] = useState(false)
  const [selectedClass, setSelectedClass] = useState(null)
  const [classStudents, setClassStudents] = useState([])
  const [showClassConfig, setShowClassConfig] = useState(false)
  const [classConfig, setClassConfig] = useState([])
  const [selectedCurriculum, setSelectedCurriculum] = useState('')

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
  const [broadcastRecipients, setBroadcastRecipients] = useState({ teachers: false, parents: false, students: false })
  const [messageSubject, setMessageSubject] = useState('')
  const [messageContent, setMessageContent] = useState('')
  const [messageSentTab, setMessageSentTab] = useState('inbox')
  const [expandedMessages, setExpandedMessages] = useState(new Set())
  const [unreadCount, setUnreadCount] = useState(0)
  const messagesChannelRef = useRef(null)

  const navItems = [
    { id: 'overview',  label: 'Dashboard', icon: LayoutDashboard },
    { id: 'teachers',  label: 'Teachers',  icon: Users },
    { id: 'students',  label: 'Students',  icon: GraduationCap },
    { id: 'classes',   label: 'Classes',   icon: BookOpen },
    { id: 'messages',  label: 'Messages',  icon: Mail },
  ]

  const cleanupChannel = () => {
    if (messagesChannelRef.current) {
      try { supabase.removeChannel(messagesChannelRef.current) } catch (e) { /* ignore */ }
      messagesChannelRef.current = null
    }
  }

  useEffect(() => {
    async function loadData() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { window.location.href = '/login'; return }
        setUser(user)

        const { data: adminData, error: adminError } = await supabase
          .from('school_admins').select('id').eq('user_id', user.id).maybeSingle()
        if (adminError || !adminData) return

        const { data: schoolData, error: schoolError } = await supabase
          .from('schools').select('*').eq('school_admin_id', adminData.id).maybeSingle()
        if (schoolError) return

        setSchool(schoolData)
        // Pass schoolData directly — React state (school) hasn't updated yet at this point
        await Promise.all([
          fetchStats(schoolData),
          fetchTeachers(schoolData),
          fetchStudents(schoolData),
          fetchClasses(schoolData),
        ])
      } catch (error) {
        console.error('Error in loadData:', error)
      }
    }
    loadData()
    const handleOnline = () => syncPendingStudents()
    window.addEventListener('online', handleOnline)
    return () => window.removeEventListener('online', handleOnline)
  }, [])

  async function fetchStats(schoolData) {
    const s = schoolData || school
    if (!s) return
    try {
      const [{ count: sc }, { count: tc }, { count: cc }, { count: pc }] = await Promise.all([
        supabase.from('students').select('*', { count: 'exact', head: true }).eq('school_id', s.id),
        supabase.from('teachers').select('*', { count: 'exact', head: true }).eq('school_id', s.id).eq('status', 'approved'),
        supabase.from('classes').select('*', { count: 'exact', head: true }).eq('school_id', s.id),
        supabase.from('students').select('parent_id', { count: 'exact', head: true }).eq('school_id', s.id).not('parent_id', 'is', null),
      ])
      setStats({ totalStudents: sc || 0, totalTeachers: tc || 0, totalClasses: cc || 0, totalParents: pc || 0 })
    } catch (e) { console.error(e) }
  }

  async function fetchMessages() {
    if (!school || !user) return
    try {
      const { data } = await supabase.from('messages').select('*')
        .eq('school_id', school.id).eq('receiver_id', user.id).order('created_at', { ascending: false })
      setMessages(data || [])
      setUnreadCount((data || []).filter(m => !m.is_read).length)
    } catch (e) { setMessageError('Failed to load messages') }
  }

  async function fetchSentMessages() {
    if (!school || !user) return
    try {
      const { data } = await supabase.from('messages').select('*')
        .eq('school_id', school.id).eq('sender_id', user.id).order('created_at', { ascending: false })
      setSentMessages(data || [])
    } catch (e) { setMessageError('Failed to load sent messages') }
  }

  function getFilteredRecipients() {
    if (!recipientSearch.trim()) return []
    const search = recipientSearch.toLowerCase()
    switch (recipientType) {
      case 'superadmin': return [{ id: 'superadmin', name: 'Super Admin', email: 'superadmin@eduscent.com' }]
      case 'teacher': return approvedTeachers.filter(t => t.full_name.toLowerCase().includes(search) || t.email.toLowerCase().includes(search)).map(t => ({ id: t.id, name: t.full_name, email: t.email })).slice(0, 10)
      case 'parent': return students.filter(s => s.parent_name?.toLowerCase().includes(search) || s.parent_phone?.includes(search)).map(s => ({ id: s.parent_id || s.id, name: s.parent_name, email: s.parent_phone || 'N/A', student: `${s.surname} ${s.first_name}` })).slice(0, 10)
      case 'student': return students.filter(s => `${s.surname} ${s.first_name}`.toLowerCase().includes(search) || s.upi.includes(search)).map(s => ({ id: s.id, name: `${s.surname} ${s.first_name}`, email: s.upi, adm_no: s.adm_no })).slice(0, 10)
      default: return []
    }
  }

  function getRecipientName(msg) {
    if (!msg) return 'Unknown'
    switch (msg.receiver_type) {
      case 'superadmin': return 'Super Admin'
      case 'teacher': { const t = approvedTeachers.find(t => t.id === msg.receiver_id); return t ? t.full_name : 'Teacher' }
      case 'parent': { const p = students.find(s => (s.parent_id || s.id) === msg.receiver_id); return p ? p.parent_name : 'Parent' }
      case 'student': { const s = students.find(s => s.id === msg.receiver_id); return s ? `${s.surname} ${s.first_name}` : 'Student' }
      default: return 'Unknown'
    }
  }

  async function sendMessage() {
    if (!school || !user) return
    if (composeMode === 'individual' && !selectedRecipient) { setMessageError('Please select a recipient'); return }
    if (composeMode === 'broadcast' && !Object.values(broadcastRecipients).some(v => v)) { setMessageError('Please select at least one recipient group'); return }
    if (!messageSubject.trim() || !messageContent.trim()) { setMessageError('Please fill in subject and message'); return }
    setMessageLoading(true); setMessageError(null)
    try {
      if (composeMode === 'individual') {
        const { error } = await supabase.from('messages').insert([{
          school_id: school.id, sender_id: user.id, sender_type: 'school_admin',
          sender_name: user.email?.split('@')[0] || 'Admin',
          receiver_id: selectedRecipient.id, receiver_type: recipientType,
          subject: messageSubject, content: messageContent, created_at: new Date().toISOString(),
        }])
        if (error) throw error
      } else {
        const recipients = []
        if (broadcastRecipients.teachers) approvedTeachers.forEach(t => recipients.push({ school_id: school.id, sender_id: user.id, sender_type: 'school_admin', sender_name: user.email?.split('@')[0] || 'Admin', receiver_id: t.id, receiver_type: 'teacher', subject: messageSubject, content: messageContent, created_at: new Date().toISOString() }))
        if (broadcastRecipients.parents) { const up = [...new Map(students.map(s => [s.parent_id || s.id, s])).values()]; up.forEach(p => recipients.push({ school_id: school.id, sender_id: user.id, sender_type: 'school_admin', sender_name: user.email?.split('@')[0] || 'Admin', receiver_id: p.parent_id || p.id, receiver_type: 'parent', subject: messageSubject, content: messageContent, created_at: new Date().toISOString() })) }
        if (broadcastRecipients.students) students.forEach(s => recipients.push({ school_id: school.id, sender_id: user.id, sender_type: 'school_admin', sender_name: user.email?.split('@')[0] || 'Admin', receiver_id: s.id, receiver_type: 'student', subject: messageSubject, content: messageContent, created_at: new Date().toISOString() }))
        if (recipients.length > 0) { const { error } = await supabase.from('messages').insert(recipients); if (error) throw error }
      }
      setMessageSubject(''); setMessageContent(''); setSelectedRecipient(null); setRecipientSearch('')
      setBroadcastRecipients({ teachers: false, parents: false, students: false })
      setShowComposeForm(false); setMessageSuccess('Message sent successfully!')
      await Promise.all([fetchMessages(), fetchSentMessages()])
      setTimeout(() => setMessageSuccess(null), 3000)
    } catch (e) { setMessageError('Failed to send message') } finally { setMessageLoading(false) }
  }

  function toggleMessageExpand(id) {
    const s = new Set(expandedMessages)
    s.has(id) ? s.delete(id) : s.add(id)
    setExpandedMessages(s)
  }

  function subscribeToMessages() {
    if (!user || !school) return
    cleanupChannel()
    const channel = supabase.channel('messages-channel').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `school_id=eq.${school.id}` }, (payload) => {
      const m = payload.new
      if (m.receiver_id === user.id || m.sender_id === user.id) {
        if (messageSentTab === 'inbox' && m.receiver_id === user.id) { setMessages(prev => [m, ...prev]); if (!m.is_read) setUnreadCount(prev => prev + 1) }
        else if (messageSentTab === 'sent' && m.sender_id === user.id) setSentMessages(prev => [m, ...prev])
      }
    }).subscribe()
    messagesChannelRef.current = channel
  }

  useEffect(() => {
    if (school) { messageSentTab === 'inbox' ? fetchMessages() : fetchSentMessages() }
    subscribeToMessages()
    return () => cleanupChannel()
  }, [school, messageSentTab])

  useEffect(() => {
    if (!school) return
    const interval = setInterval(() => fetchStats(), 30000)
    return () => clearInterval(interval)
  }, [school])

  async function validateStudent(data) {
    const errors = []
    if (data.upi) { const { count } = await supabase.from('students').select('*', { count: 'exact', head: true }).eq('upi', data.upi).eq('school_id', school.id); if (count > 0) errors.push(`UPI ${data.upi} already exists`) }
    if (data.birth_cert_no) { const { count } = await supabase.from('students').select('*', { count: 'exact', head: true }).eq('birth_cert_no', data.birth_cert_no).eq('school_id', school.id); if (count > 0) errors.push(`Birth Cert ${data.birth_cert_no} already registered`) }
    return errors
  }

  async function insertStudent(data) {
    const { error } = await supabase.from('students').insert([{ ...data, school_id: school.id, admission_date: new Date().toISOString().split('T')[0] }]).select()
    if (error) throw error
  }

  async function syncPendingStudents() {
    if (!navigator.onLine) return
    const pending = JSON.parse(localStorage.getItem('pendingStudents') || '[]')
    if (!pending.length) return
    for (const s of pending) { try { await insertStudent(s) } catch (e) { console.error(e) } }
    localStorage.removeItem('pendingStudents')
    await fetchStudents()
  }

  async function fetchStudents(schoolData) {
    const s = schoolData || school
    if (!s) return
    try {
      const { data } = await supabase.from('students').select('*').eq('school_id', s.id).order('created_at', { ascending: false })
      setStudents(data || [])
    } catch (e) { console.error(e) }
  }

  async function fetchTeachers(schoolData) {
    const s = schoolData || school
    if (!s) return
    try {
      setTeacherLoading(true); setTeacherError(null)
      const [{ data: pending, error: pe }, { data: approved, error: ae }] = await Promise.all([
        supabase.from('teachers').select('*').eq('school_id', s.id).eq('status', 'pending').order('created_at', { ascending: false }),
        supabase.from('teachers').select('*').eq('school_id', s.id).eq('status', 'approved').order('created_at', { ascending: false }),
      ])
      if (pe) setTeacherError('Failed to load pending teachers'); else setPendingTeachers(pending || [])
      if (ae) setTeacherError('Failed to load approved teachers'); else setApprovedTeachers(approved || [])
    } catch (e) { setTeacherError('Failed to load teachers') } finally { setTeacherLoading(false) }
  }

  function generateTeacherCode(name) {
    return name.replace(/[^a-zA-Z]/g, '').substring(0, 4).toUpperCase() + Math.floor(100 + Math.random() * 900)
  }

  async function approveTeacher(teacher) {
    try {
      setTeacherLoading(true)
      const code = generateTeacherCode(teacher.full_name)
      const { error } = await supabase.from('teachers').update({ status: 'approved', teacher_code: code }).eq('id', teacher.id)
      if (error) { setTeacherError('Failed to approve teacher'); return }
      if (teacher.class_assigned) await supabase.from('classes').update({ teacher_id: teacher.id }).eq('class_name', teacher.class_assigned).eq('school_id', school.id)
      await fetchTeachers()
    } catch (e) { setTeacherError('Failed to approve teacher') } finally { setTeacherLoading(false) }
  }

  async function rejectTeacher(id) {
    try {
      setTeacherLoading(true)
      const { error } = await supabase.from('teachers').update({ status: 'rejected' }).eq('id', id)
      if (error) { setTeacherError('Failed to reject teacher'); return }
      await fetchTeachers()
    } catch (e) { setTeacherError('Failed to reject teacher') } finally { setTeacherLoading(false) }
  }

  function handleFileChange(e) {
    const file = e.target.files[0]; if (!file) return
    setExcelFile(file); setIsMappingMode(true); setExcelHeaders([]); setColumnMapping({}); setExcelPreview([]); setExcelError(null)
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' })
        const sheet = wb.Sheets[wb.SheetNames[0]]
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1 })
        const headers = json[0] || []
        setExcelHeaders(headers)
        setExcelPreview(json.slice(1, 6).map(row => { const o = {}; headers.forEach((h, i) => { o[h] = row[i] || '' }); return o }))
        const mapping = {}
        headers.forEach(h => {
          const l = h.toLowerCase()
          if (l.includes('upi')) mapping.upi = h
          else if (l.includes('assessment')) mapping.assessment_no = h
          else if (l.includes('surname') || l.includes('last')) mapping.surname = h
          else if (l.includes('first')) mapping.first_name = h
          else if (l.includes('middle')) mapping.middle_name = h
          else if (l.includes('birth') && l.includes('cert')) mapping.birth_cert_no = h
          else if (l.includes('dob') || (l.includes('date') && l.includes('birth'))) mapping.dob = h
          else if (l.includes('gender')) mapping.gender = h
          else if (l.includes('national')) mapping.nationality = h
          else if (l.includes('sub') && l.includes('county')) mapping.sub_county = h
          else if (l.includes('county')) mapping.county = h
          else if (l.includes('grade') || l.includes('class')) mapping.grade_level = h
          else if (l.includes('adm') || l.includes('admission')) mapping.adm_no = h
          else if (l.includes('parent') && l.includes('name')) mapping.parent_name = h
          else if (l.includes('parent') && l.includes('id')) mapping.parent_id = h
          else if (l.includes('parent') && l.includes('phone')) mapping.parent_phone = h
          else if (l.includes('special')) mapping.special_needs = h
        })
        setColumnMapping(mapping)
      } catch (e) { setExcelError('Failed to read Excel file') }
    }
    reader.readAsArrayBuffer(file)
  }

  function processExcelData() {
    if (!excelFile || !Object.keys(columnMapping).length) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' })
        const sheet = wb.Sheets[wb.SheetNames[0]]
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1 })
        const headers = json[0] || []
        const list = []
        for (let i = 1; i < json.length; i++) {
          const row = json[i]; const s = {}
          Object.entries(columnMapping).forEach(([field, header]) => { const idx = headers.indexOf(header); s[field] = idx !== -1 ? row[idx] || '' : '' })
          if (!s.assessment_no) s.assessment_no = null
          if (!s.middle_name) s.middle_name = null
          if (!s.special_needs) s.special_needs = null
          Object.keys(s).forEach(k => { if (typeof s[k] === 'string') s[k] = s[k].trim() })
          list.push(s)
        }
        await importStudentsFromExcel(list)
        setShowExcelModal(false)
      } catch (e) { setExcelError('Failed to process Excel file') }
    }
    reader.readAsArrayBuffer(excelFile)
  }

  async function importStudentsFromExcel(list) {
    setStudentLoading(true); setStudentError(null); setStudentSuccess(null)
    let ok = 0, fail = 0; const errors = []
    for (const s of list) {
      if (!s.upi || !s.surname || !s.first_name) continue
      try {
        const ve = await validateStudent(s)
        if (ve.length) { errors.push(`${s.upi}: ${ve.join(', ')}`); fail++; continue }
        if (navigator.onLine) { await insertStudent(s) }
        else { const p = JSON.parse(localStorage.getItem('pendingStudents') || '[]'); p.push(s); localStorage.setItem('pendingStudents', JSON.stringify(p)) }
        ok++
      } catch (e) { errors.push(`${s.upi}: ${e.message}`); fail++ }
    }
    setStudentLoading(false)
    if (ok > 0) { setStudentSuccess(`Imported ${ok} student(s)${fail > 0 ? ` (${fail} failed)` : ''}`); await fetchStudents(); await fetchStats() }
    else if (fail > 0) setStudentError(`Import failed: ${errors.join('; ')}`)
  }

  async function handleSubmit(e) {
    e.preventDefault(); setStudentLoading(true); setStudentError(null); setStudentSuccess(null)
    try {
      const ve = await validateStudent(formData)
      if (ve.length) throw new Error(ve.join('\n'))
      const data = { ...formData }
      if (!data.assessment_no) data.assessment_no = null
      if (!data.middle_name) data.middle_name = null
      if (!data.special_needs) data.special_needs = null
      if (navigator.onLine) { await insertStudent(data) }
      else { const p = JSON.parse(localStorage.getItem('pendingStudents') || '[]'); p.push(data); localStorage.setItem('pendingStudents', JSON.stringify(p)); setStudentSuccess('Saved offline. Will sync when reconnected.') }
      setFormData({ upi: '', assessment_no: '', surname: '', first_name: '', middle_name: '', birth_cert_no: '', dob: '', gender: '', nationality: '', county: '', sub_county: '', grade_level: '', adm_no: '', parent_name: '', parent_id: '', parent_phone: '', special_needs: '' })
      setShowStudentForm(false)
      setStudentSuccess(`Student ${formData.surname}, ${formData.first_name} added!`)
      await fetchStudents(); await fetchStats()
    } catch (e) { setStudentError(e.message || 'Failed to add student') } finally { setStudentLoading(false) }
  }

  async function fetchClasses(schoolData) {
    const s = schoolData || school
    if (!s) return
    try {
      const { data } = await supabase.from('classes').select('id, class_name, grade_level, curriculum_type, teacher_id').eq('school_id', s.id).order('grade_level', { ascending: true })
      setClasses(data || [])
    } catch (e) { console.error(e) }
  }

  async function fetchClassStudents(gradeLevel) {
    if (!school) return
    try {
      const { data } = await supabase.from('students').select('*').eq('school_id', school.id).eq('grade_level', gradeLevel).order('surname', { ascending: true })
      setClassStudents(data || [])
    } catch (e) { console.error(e) }
  }

  function initializeClassConfig(curriculum) {
    const map = {
      'CBC': ['Grade 1','Grade 2','Grade 3','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8','Grade 9','Grade 10','Grade 11','Grade 12'],
      '8-4-4': ['Standard 1','Standard 2','Standard 3','Standard 4','Standard 5','Standard 6','Standard 7','Standard 8','Form 1','Form 2','Form 3','Form 4'],
      'American': ['Grade 1','Grade 2','Grade 3','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8','Grade 9','Grade 10','Grade 11','Grade 12'],
      'British': ['Year 1','Year 2','Year 3','Year 4','Year 5','Year 6','Year 7','Year 8','Year 9','Year 10','Year 11','Year 12','Year 13'],
    }
    const base = map[curriculum] || map['CBC']
    setClassConfig(base.map(name => ({ name, streams: ['A'], newStream: '' })))
    setSelectedCurriculum(curriculum || 'CBC')
  }

  function openClassConfig() {
    if (!school) return
    if (!selectedCurriculum) setSelectedCurriculum('CBC')
    if (classConfig.length === 0) initializeClassConfig(selectedCurriculum || 'CBC')
    setShowClassConfig(true)
  }

  async function generateClassesFromConfig() {
    if (!school || !classConfig.length) return
    try {
      const toInsert = []
      const { data: existing } = await supabase.from('classes').select('class_name').eq('school_id', school.id)
      const existingNames = existing?.map(c => c.class_name) || []
      for (const item of classConfig) {
        if (!item.name.trim()) continue
        const names = item.streams.length ? item.streams.map(s => `${item.name.trim()} ${s.trim()}`) : [item.name.trim()]
        names.forEach(n => { if (!existingNames.includes(n)) toInsert.push({ school_id: school.id, class_name: n, grade_level: item.name.trim(), curriculum_type: selectedCurriculum }) })
      }
      if (toInsert.length) { const { error } = await supabase.from('classes').insert(toInsert); if (error) throw error }
      setShowClassConfig(false); setSelectedCurriculum(''); setClassConfig([])
      await fetchClasses(); await fetchStats()
    } catch (e) { alert('Failed to generate classes. Please try again.') }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  if (!user || !school) {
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
              <p className="text-white font-bold text-sm truncate">{school.school_name}</p>
              <p className="text-indigo-400 text-xs font-mono">{school.school_code}</p>
            </div>
          </div>
        </div>

        {/* Nav items */}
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
              {item.id === 'teachers' && pendingTeachers.length > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${activeTab === item.id ? 'bg-indigo-500 text-white' : 'bg-amber-500 text-white'}`}>
                  {pendingTeachers.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* User */}
        <div className="px-4 py-4 border-t border-indigo-900 shrink-0">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {user.email?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-medium truncate">{user.email}</p>
              <p className="text-indigo-400 text-xs">School Admin</p>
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
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base font-semibold text-gray-900 capitalize">
                {navItems.find(n => n.id === activeTab)?.label || 'Dashboard'}
              </h1>
              <p className="text-xs text-gray-500 hidden sm:flex items-center gap-1">
                <span>{school.school_name}</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-indigo-600 capitalize">{navItems.find(n => n.id === activeTab)?.label}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
              <Bell className="w-5 h-5" />
              {(unreadCount > 0 || pendingTeachers.length > 0) && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
              {user.email?.[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6 overflow-auto">

          {/* ── OVERVIEW ── */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={GraduationCap} label="Total Students" value={stats.totalStudents} color="indigo"  />
                <StatCard icon={Users}         label="Total Teachers" value={stats.totalTeachers} color="emerald" />
                <StatCard icon={BookOpen}      label="Total Classes"  value={stats.totalClasses}  color="violet"  />
                <StatCard icon={Users}         label="Total Parents"  value={stats.totalParents}  color="amber"   />
              </div>

              {/* Quick actions */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">Quick Actions</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button onClick={() => setActiveTab('students')} className="flex items-center gap-3 px-4 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-sm font-medium transition-colors">
                    <UserPlus className="w-5 h-5" /> Add Student
                  </button>
                  <button onClick={() => setActiveTab('teachers')} className="flex items-center gap-3 px-4 py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-sm font-medium transition-colors">
                    <CheckCircle className="w-5 h-5" /> Approve Teachers
                    {pendingTeachers.length > 0 && <span className="ml-auto bg-amber-500 text-white text-xs px-1.5 py-0.5 rounded-full">{pendingTeachers.length}</span>}
                  </button>
                  <button onClick={() => setActiveTab('messages')} className="flex items-center gap-3 px-4 py-3 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-xl text-sm font-medium transition-colors">
                    <Mail className="w-5 h-5" /> Send Message
                  </button>
                </div>
              </div>

              {/* School info */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">School Details</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div><p className="text-xs text-gray-500 mb-0.5">Level</p><p className="font-medium text-gray-800 capitalize">{school.school_level}</p></div>
                  <div><p className="text-xs text-gray-500 mb-0.5">Location</p><p className="font-medium text-gray-800">{school.school_location}</p></div>
                  <div><p className="text-xs text-gray-500 mb-0.5">Status</p><Badge variant="active">Active</Badge></div>
                </div>
              </div>
            </div>
          )}

          {/* ── TEACHERS ── */}
          {activeTab === 'teachers' && (
            <div className="space-y-6 animate-fade-in">
              {teacherError && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{teacherError}</div>}

              {/* Pending */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <h2 className="text-sm font-semibold text-gray-700">Pending Approvals</h2>
                  {pendingTeachers.length > 0 && <Badge variant="pending">{pendingTeachers.length}</Badge>}
                </div>
                {teacherLoading && pendingTeachers.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">Loading...</div>
                ) : pendingTeachers.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm p-8 text-center">
                    <CheckCircle className="w-10 h-10 text-emerald-300 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm">No pending teacher approvals</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingTeachers.map(teacher => (
                      <div key={teacher.id} className="bg-white rounded-xl shadow-sm p-5 border-l-4 border-amber-400 transition-all duration-200 hover:shadow-md">
                        <div className="flex items-start gap-3 mb-4">
                          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-sm shrink-0">
                            {teacher.full_name?.[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900 truncate">{teacher.full_name}</p>
                            <p className="text-xs text-gray-500 truncate">{teacher.email}</p>
                          </div>
                          <Badge variant="pending">Pending</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 mb-4">
                          <div><span className="text-gray-400">Subject:</span> {teacher.subject_assigned || '—'}</div>
                          <div><span className="text-gray-400">Class:</span> {teacher.class_assigned || '—'}</div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => approveTeacher(teacher)} disabled={teacherLoading} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                            <CheckCircle className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button onClick={() => rejectTeacher(teacher.id)} disabled={teacherLoading} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Approved */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                  <h2 className="text-sm font-semibold text-gray-700">Approved Teachers</h2>
                  {approvedTeachers.length > 0 && <Badge variant="approved">{approvedTeachers.length}</Badge>}
                </div>
                {approvedTeachers.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">No approved teachers yet</div>
                ) : (
                  <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200">
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Code</th>
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Class</th>
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Subject</th>
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {approvedTeachers.map(teacher => (
                            <tr key={teacher.id} className="hover:bg-gray-50 transition-colors">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 text-xs font-bold shrink-0">
                                    {teacher.full_name?.[0]?.toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-gray-900 truncate">{teacher.full_name}</p>
                                    <p className="text-xs text-gray-500 truncate">{teacher.email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 hidden sm:table-cell">
                                <span className="font-mono text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded">{teacher.teacher_code}</span>
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600 hidden md:table-cell">{teacher.class_assigned || '—'}</td>
                              <td className="py-3 px-4 text-sm text-gray-600 hidden md:table-cell">{teacher.subject_assigned || '—'}</td>
                              <td className="py-3 px-4"><Badge variant="approved">Approved</Badge></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── STUDENTS ── */}
          {activeTab === 'students' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h2 className="text-base font-semibold text-gray-900">Student Management</h2>
                <div className="flex gap-2">
                  <button onClick={() => setShowExcelModal(true)} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors">
                    <Upload className="w-4 h-4" /> Upload Excel
                  </button>
                  <button onClick={() => setShowStudentForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors">
                    <Plus className="w-4 h-4" /> Add Student
                  </button>
                </div>
              </div>

              {studentError && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{studentError}</div>}
              {studentSuccess && <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm">{studentSuccess}</div>}

              <div className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex flex-col sm:flex-row gap-3 mb-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input type="text" placeholder="Search by name, UPI, parent..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" />
                  </div>
                  <select value={gradeFilter} onChange={e => setGradeFilter(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white">
                    <option value="">All Grades</option>
                    {['PP1','PP2','Grade 1','Grade 2','Grade 3','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8'].map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>

                {studentLoading ? (
                  <div className="text-center py-10 text-gray-400 text-sm">Loading students...</div>
                ) : students.length === 0 ? (
                  <div className="text-center py-12">
                    <GraduationCap className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">No students yet</p>
                    <button onClick={() => setShowStudentForm(true)} className="mt-3 text-indigo-600 hover:text-indigo-800 text-sm font-medium">Add your first student →</button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">UPI</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Parent</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Phone</th>
                          <th className="text-right py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {students
                          .filter(s => {
                            const name = `${s.surname} ${s.first_name}`.toLowerCase()
                            const q = searchQuery.toLowerCase()
                            const matchSearch = !q || name.includes(q) || s.upi?.includes(q) || s.parent_name?.toLowerCase().includes(q) || s.parent_phone?.includes(q)
                            const matchGrade = !gradeFilter || s.grade_level === gradeFilter
                            return matchSearch && matchGrade
                          })
                          .map(student => (
                            <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                              <td className="py-3 px-4 font-mono text-xs text-gray-600">{student.upi}</td>
                              <td className="py-3 px-4 text-sm font-medium text-gray-900">{student.surname}, {student.first_name} {student.middle_name || ''}</td>
                              <td className="py-3 px-4">
                                <span className="bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full font-medium">{student.grade_level}</span>
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600 hidden md:table-cell">{student.parent_name}</td>
                              <td className="py-3 px-4 text-sm text-gray-600 hidden md:table-cell">{student.parent_phone}</td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  onClick={async () => {
                                    if (window.confirm(`Delete student ${student.upi}?`)) {
                                      await supabase.from('students').delete().eq('id', student.id)
                                      await fetchStudents(); await fetchStats()
                                    }
                                  }}
                                  className="text-xs text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors"
                                >
                                  Delete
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

          {/* ── CLASSES ── */}
          {activeTab === 'classes' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h2 className="text-base font-semibold text-gray-900">Class Management</h2>
                <button onClick={openClassConfig} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors">
                  <Plus className="w-4 h-4" /> Generate Classes
                </button>
              </div>

              {classes.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                  <BookOpen className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">No classes yet</p>
                  <p className="text-gray-400 text-sm mt-1">Click "Generate Classes" to set up your class structure</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Grade</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Curriculum</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
                          <th className="text-right py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {classes.map(cls => {
                          const teacher = approvedTeachers.find(t => t.id === cls.teacher_id)
                          return (
                            <tr key={cls.id} className="hover:bg-gray-50 transition-colors">
                              <td className="py-3 px-4 text-sm font-medium text-gray-900">{cls.class_name}</td>
                              <td className="py-3 px-4 text-sm text-gray-600 hidden sm:table-cell">{cls.grade_level}</td>
                              <td className="py-3 px-4 hidden md:table-cell">
                                <span className="bg-violet-50 text-violet-700 text-xs px-2 py-0.5 rounded-full font-medium">{cls.curriculum_type || '—'}</span>
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={cls.teacher_id || ''}
                                  onChange={e => {
                                    const { error } = supabase.from('classes').update({ teacher_id: e.target.value || null }).eq('id', cls.id).then(() => fetchClasses())
                                  }}
                                  className="text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white max-w-[160px]"
                                >
                                  <option value="">Unassigned</option>
                                  {approvedTeachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  onClick={async () => {
                                    await fetchClassStudents(cls.grade_level)
                                    setSelectedClass(cls)
                                    setShowStudentsModal(true)
                                  }}
                                  className="text-xs text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-2 py-1 rounded-lg transition-colors"
                                >
                                  View Students
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── MESSAGES ── */}
          {activeTab === 'messages' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-900">Messages</h2>
                <button onClick={() => setShowComposeForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors">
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
                  <button key={t.id} onClick={() => setMessageSentTab(t.id)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${messageSentTab === t.id ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {messageLoading && <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">Loading messages...</div>}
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
                  <div key={msg.id} className={`bg-white rounded-xl shadow-sm p-4 border-l-4 transition-all duration-200 hover:shadow-md ${!msg.is_read && messageSentTab === 'inbox' ? 'border-indigo-500 bg-indigo-50/30' : 'border-transparent'}`}>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 text-sm">
                          {messageSentTab === 'inbox' ? msg.sender_name : `To: ${getRecipientName(msg)}`}
                        </p>
                        <p className="text-sm text-gray-600 font-medium">{msg.subject}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!msg.is_read && messageSentTab === 'inbox' && <span className="w-2 h-2 bg-indigo-500 rounded-full" />}
                        <span className="text-xs text-gray-400">{new Date(msg.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{expandedMessages.has(msg.id) ? msg.content : msg.content.substring(0, 120) + (msg.content.length > 120 ? '...' : '')}</p>
                    {msg.content.length > 120 && (
                      <button onClick={() => toggleMessageExpand(msg.id)} className="mt-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium">
                        {expandedMessages.has(msg.id) ? 'Show less' : 'Read more'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ── MODALS ── */}

      {/* Compose Message */}
      <Modal open={showComposeForm} onClose={() => { setShowComposeForm(false); setSelectedRecipient(null); setRecipientSearch(''); setRecipientType(''); setComposeMode('individual'); setBroadcastRecipients({ teachers: false, parents: false, students: false }); setMessageSubject(''); setMessageContent(''); setMessageError(null) }} title="Compose Message">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Send To</label>
            <div className="flex gap-4">
              {['individual', 'broadcast'].map(m => (
                <label key={m} className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="composeMode" checked={composeMode === m} onChange={() => setComposeMode(m)} className="accent-indigo-600" />
                  <span className="text-sm text-gray-700 capitalize">{m}</span>
                </label>
              ))}
            </div>
          </div>

          {composeMode === 'individual' ? (
            <>
              <FormField label="Recipient Type">
                <select value={recipientType} onChange={e => { setRecipientType(e.target.value); setSelectedRecipient(null); setRecipientSearch('') }} className={inputCls}>
                  <option value="">Select type</option>
                  <option value="superadmin">Super Admin</option>
                  <option value="teacher">Teacher</option>
                  <option value="parent">Parent</option>
                  <option value="student">Student</option>
                </select>
              </FormField>
              {recipientType && (
                <FormField label="Select Recipient">
                  <input type="text" placeholder={`Search ${recipientType}...`} value={recipientSearch} onChange={e => setRecipientSearch(e.target.value)} className={inputCls} />
                  {recipientSearch && getFilteredRecipients().length > 0 && (
                    <div className="mt-1 border border-gray-200 rounded-lg max-h-40 overflow-y-auto shadow-sm">
                      {getFilteredRecipients().map(r => (
                        <div key={r.id} onClick={() => { setSelectedRecipient(r); setRecipientSearch('') }} className="px-3 py-2 hover:bg-indigo-50 cursor-pointer border-b border-gray-100 last:border-0">
                          <p className="text-sm font-medium text-gray-900">{r.name}</p>
                          <p className="text-xs text-gray-500">{r.email}</p>
                          {r.student && <p className="text-xs text-gray-400">Student: {r.student}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                  {selectedRecipient && <div className="mt-2 px-3 py-2 bg-indigo-50 rounded-lg text-sm text-indigo-700">Selected: <strong>{selectedRecipient.name}</strong></div>}
                </FormField>
              )}
            </>
          ) : (
            <FormField label="Broadcast To">
              <div className="space-y-2 mt-1">
                {[
                  { key: 'teachers', label: `All Teachers (${approvedTeachers.length})` },
                  { key: 'parents', label: `All Parents (${new Set(students.map(s => s.parent_id || s.id)).size})` },
                  { key: 'students', label: `All Students (${students.length})` },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={broadcastRecipients[key]} onChange={e => setBroadcastRecipients({ ...broadcastRecipients, [key]: e.target.checked })} className="accent-indigo-600 w-4 h-4" />
                    <span className="text-sm text-gray-700">{label}</span>
                  </label>
                ))}
              </div>
            </FormField>
          )}

          <FormField label="Subject" required>
            <input type="text" value={messageSubject} onChange={e => setMessageSubject(e.target.value)} className={inputCls} placeholder="Message subject" />
          </FormField>
          <FormField label="Message" required>
            <textarea value={messageContent} onChange={e => setMessageContent(e.target.value)} rows={5} className={inputCls} placeholder="Type your message..." />
          </FormField>

          {messageError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{messageError}</div>}

          <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
            <button onClick={() => setShowComposeForm(false)} className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium transition-colors">Cancel</button>
            <button onClick={sendMessage} disabled={messageLoading} className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
              <Send className="w-4 h-4" /> {messageLoading ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </div>
      </Modal>

      {/* View Class Students */}
      <Modal open={showStudentsModal && !!selectedClass} onClose={() => { setShowStudentsModal(false); setSelectedClass(null); setClassStudents([]) }} title={selectedClass ? `Students in ${selectedClass.class_name}` : ''} maxWidth="max-w-3xl">
        {classStudents.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">No students enrolled in this class yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">UPI</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Parent</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Phone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {classStudents.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">{s.surname}, {s.first_name} {s.middle_name || ''}</td>
                    <td className="py-3 px-4 font-mono text-xs text-gray-600">{s.upi}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 hidden sm:table-cell">{s.parent_name}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 hidden sm:table-cell">{s.parent_phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {/* Add Student Form */}
      <Modal open={showStudentForm} onClose={() => setShowStudentForm(false)} title="Add New Student" maxWidth="max-w-3xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="UPI" required><input type="text" value={formData.upi} onChange={e => setFormData({...formData, upi: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Assessment No"><input type="text" value={formData.assessment_no} onChange={e => setFormData({...formData, assessment_no: e.target.value})} className={inputCls} /></FormField>
            <FormField label="Surname" required><input type="text" value={formData.surname} onChange={e => setFormData({...formData, surname: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="First Name" required><input type="text" value={formData.first_name} onChange={e => setFormData({...formData, first_name: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Middle Name"><input type="text" value={formData.middle_name} onChange={e => setFormData({...formData, middle_name: e.target.value})} className={inputCls} /></FormField>
            <FormField label="Birth Certificate No" required><input type="text" value={formData.birth_cert_no} onChange={e => setFormData({...formData, birth_cert_no: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Date of Birth" required><input type="date" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Gender" required>
              <select value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})} className={inputCls} required>
                <option value="">Select Gender</option>
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </FormField>
            <FormField label="Nationality" required><input type="text" value={formData.nationality} onChange={e => setFormData({...formData, nationality: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="County" required><input type="text" value={formData.county} onChange={e => setFormData({...formData, county: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Sub County" required><input type="text" value={formData.sub_county} onChange={e => setFormData({...formData, sub_county: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Grade Level" required>
              <select value={formData.grade_level} onChange={e => setFormData({...formData, grade_level: e.target.value})} className={inputCls} required>
                <option value="">Select Grade</option>
                {['PP1','PP2','Grade 1','Grade 2','Grade 3','Grade 4','Grade 5','Grade 6','Grade 7','Grade 8'].map(g => <option key={g}>{g}</option>)}
              </select>
            </FormField>
            <FormField label="Admission No" required><input type="text" value={formData.adm_no} onChange={e => setFormData({...formData, adm_no: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Parent Name" required><input type="text" value={formData.parent_name} onChange={e => setFormData({...formData, parent_name: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Parent ID" required><input type="text" value={formData.parent_id} onChange={e => setFormData({...formData, parent_id: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Parent Phone" required><input type="tel" value={formData.parent_phone} onChange={e => setFormData({...formData, parent_phone: e.target.value})} className={inputCls} required /></FormField>
            <FormField label="Special Needs"><input type="text" value={formData.special_needs} onChange={e => setFormData({...formData, special_needs: e.target.value})} className={inputCls} /></FormField>
          </div>

          {studentError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{studentError}</div>}

          <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
            <button type="button" onClick={() => setShowStudentForm(false)} className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium transition-colors">Cancel</button>
            <button type="submit" disabled={studentLoading} className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
              <Plus className="w-4 h-4" /> {studentLoading ? 'Adding...' : 'Add Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Excel Upload Modal */}
      <Modal open={showExcelModal} onClose={() => { setShowExcelModal(false); setExcelFile(null); setExcelHeaders([]); setColumnMapping({}); setExcelPreview([]); setIsMappingMode(false); setExcelError(null) }} title="Upload Students via Excel" maxWidth="max-w-3xl">
        <div className="space-y-4">
          {!isMappingMode ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors"
            >
              <FileSpreadsheet className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 font-medium">Click to select Excel file</p>
              <p className="text-gray-400 text-sm mt-1">.xlsx or .xls files supported</p>
              <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleFileChange} className="hidden" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-lg">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span className="text-sm text-emerald-700 font-medium">{excelFile?.name}</span>
                <button onClick={() => { setIsMappingMode(false); setExcelFile(null); setExcelHeaders([]); setColumnMapping({}); setExcelPreview([]) }} className="ml-auto text-gray-400 hover:text-gray-600">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-3">Map Excel columns to student fields</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: 'upi', label: 'UPI', required: true },
                    { key: 'surname', label: 'Surname', required: true },
                    { key: 'first_name', label: 'First Name', required: true },
                    { key: 'middle_name', label: 'Middle Name' },
                    { key: 'birth_cert_no', label: 'Birth Cert No', required: true },
                    { key: 'dob', label: 'Date of Birth', required: true },
                    { key: 'gender', label: 'Gender', required: true },
                    { key: 'nationality', label: 'Nationality', required: true },
                    { key: 'county', label: 'County', required: true },
                    { key: 'sub_county', label: 'Sub County', required: true },
                    { key: 'grade_level', label: 'Grade Level', required: true },
                    { key: 'adm_no', label: 'Admission No', required: true },
                    { key: 'parent_name', label: 'Parent Name', required: true },
                    { key: 'parent_id', label: 'Parent ID', required: true },
                    { key: 'parent_phone', label: 'Parent Phone', required: true },
                    { key: 'assessment_no', label: 'Assessment No' },
                    { key: 'special_needs', label: 'Special Needs' },
                  ].map(field => (
                    <div key={field.key}>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        {field.label} {field.required && <span className="text-red-500">*</span>}
                      </label>
                      <select
                        value={columnMapping[field.key] || ''}
                        onChange={e => setColumnMapping({ ...columnMapping, [field.key]: e.target.value })}
                        className="w-full px-2 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                      >
                        <option value="">— not mapped —</option>
                        {excelHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {excelPreview.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Preview (first 5 rows)</p>
                  <div className="overflow-x-auto border border-gray-200 rounded-lg">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          {excelHeaders.map(h => <th key={h} className="py-2 px-3 text-left font-medium text-gray-500">{h}</th>)}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {excelPreview.map((row, i) => (
                          <tr key={i} className="hover:bg-gray-50">
                            {excelHeaders.map(h => <td key={h} className="py-2 px-3 text-gray-600">{row[h]}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {excelError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{excelError}</div>}
            </>
          )}

          <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
            <button onClick={() => setShowExcelModal(false)} className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium transition-colors">Cancel</button>
            {isMappingMode && (
              <button onClick={processExcelData} disabled={studentLoading || !Object.keys(columnMapping).length} className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                <Upload className="w-4 h-4" /> {studentLoading ? 'Importing...' : 'Import Students'}
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* Class Config Modal */}
      <Modal open={showClassConfig} onClose={() => setShowClassConfig(false)} title="Generate Classes" maxWidth="max-w-2xl">
        <div className="space-y-4">
          <FormField label="Curriculum">
            <select value={selectedCurriculum} onChange={e => { setSelectedCurriculum(e.target.value); initializeClassConfig(e.target.value) }} className={inputCls}>
              <option value="CBC">CBC (Competency Based)</option>
              <option value="8-4-4">8-4-4</option>
              <option value="American">American</option>
              <option value="British">British</option>
            </select>
          </FormField>

          <div>
            <p className="text-sm font-medium text-gray-700 mb-3">Configure Streams per Grade</p>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {classConfig.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700 w-28 shrink-0">{item.name}</span>
                  <div className="flex flex-wrap gap-1.5 flex-1">
                    {item.streams.map((stream, si) => (
                      <span key={si} className="flex items-center gap-1 bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full">
                        {stream}
                        <button onClick={() => {
                          const nc = [...classConfig]; nc[idx].streams = nc[idx].streams.filter((_, i) => i !== si); setClassConfig(nc)
                        }} className="hover:text-red-600 ml-0.5">×</button>
                      </span>
                    ))}
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        placeholder="+ stream"
                        value={item.newStream || ''}
                        onChange={e => { const nc = [...classConfig]; nc[idx].newStream = e.target.value; setClassConfig(nc) }}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && item.newStream?.trim()) {
                            const nc = [...classConfig]; nc[idx].streams.push(nc[idx].newStream.trim()); nc[idx].newStream = ''; setClassConfig(nc)
                          }
                        }}
                        className="w-20 px-2 py-0.5 border border-gray-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
            <button onClick={() => setShowClassConfig(false)} className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg text-sm font-medium transition-colors">Cancel</button>
            <button onClick={generateClassesFromConfig} className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors">
              <BookOpen className="w-4 h-4" /> Generate Classes
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default SchoolDashboard
