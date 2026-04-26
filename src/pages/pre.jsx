import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import * as XLSX from 'xlsx'
import {
  GraduationCap,
  Users,
  BookOpen,
  Bell,
  Search,
  Plus,
  Upload,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  Send,
  Home,
  BarChart3,
  ChevronDown,
  Filter,
  MoreVertical,
  UserPlus,
  FileSpreadsheet,
  Menu,
  X,
  LogOut,
  Settings,
  Mail,
  FileText,
  Calendar,
  ClipboardList,
  LayoutDashboard
} from 'lucide-react'

function SchoolDashboard() {
  const [user, setUser] = useState(null)
  const [school, setSchool] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [pendingTeachers, setPendingTeachers] = useState([])
  const [approvedTeachers, setApprovedTeachers] = useState([])
  const [teacherLoading, setTeacherLoading] = useState(false)
  const [teacherError, setTeacherError] = useState(null)
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalParents: 0,
    totalClasses: 0,
  })

  // Student onboarding state
  const [students, setStudents] = useState([])
  const [showStudentForm, setShowStudentForm] = useState(false)
  const [showExcelModal, setShowExcelModal] = useState(false)
  const [studentLoading, setStudentLoading] = useState(false)
  const [studentError, setStudentError] = useState(null)
  const [studentSuccess, setStudentSuccess] = useState(null)

  // Form data for manual entry
  const [formData, setFormData] = useState({
    upi: '',
    assessment_no: '',
    surname: '',
    first_name: '',
    middle_name: '',
    birth_cert_no: '',
    dob: '',
    gender: '',
    nationality: '',
    county: '',
    sub_county: '',
    grade_level: '',
    adm_no: '',
    parent_name: '',
    parent_id: '',
    parent_phone: '',
    special_needs: '',
  })

  // Excel upload state
  const fileInputRef = useRef(null)
  const [excelFile, setExcelFile] = useState(null)
  const [excelHeaders, setExcelHeaders] = useState([])
  const [columnMapping, setColumnMapping] = useState({})
  const [excelPreview, setExcelPreview] = useState([])
  const [isMappingMode, setIsMappingMode] = useState(false)

  // Classes state
  const [classes, setClasses] = useState([])
  const [showStudentsModal, setShowStudentsModal] = useState(false)
  const [selectedClass, setSelectedClass] = useState(null)
  const [classStudents, setClassStudents] = useState([])

  // Class generation config state
  const [selectedCurriculum, setSelectedCurriculum] = useState('')

  // Navigation items
  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'teachers', label: 'Teachers', icon: Users },
    { id: 'students', label: 'Students', icon: GraduationCap },
    { id: 'classes', label: 'Classes', icon: BookOpen },
    { id: 'messages', label: 'Messages', icon: Mail },
  ]
  const [showClassConfig, setShowClassConfig] = useState(false)
  const [classConfig, setClassConfig] = useState([]) // [{ name: 'Grade 1', streams: ['A', 'B'] }]

  // Students list state
  const [searchQuery, setSearchQuery] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')
  const [excelError, setExcelError] = useState(null)

  // Messaging state
  const [messages, setMessages] = useState([])
  const [sentMessages, setSentMessages] = useState([])
  const [messageLoading, setMessageLoading] = useState(false)
  const [messageError, setMessageError] = useState(null)
  const [messageSuccess, setMessageSuccess] = useState(null)
  const [showComposeForm, setShowComposeForm] = useState(false)
  const [composeMode, setComposeMode] = useState('individual') // 'individual' | 'broadcast'
  const [recipientType, setRecipientType] = useState('') // 'superadmin' | 'teacher' | 'parent' | 'student'
   const [selectedRecipient, setSelectedRecipient] = useState(null) // {id, name, email}
   const [recipientSearch, setRecipientSearch] = useState('')
   const [broadcastRecipients, setBroadcastRecipients] = useState({
    teachers: false,
    parents: false,
    students: false,
  })
  const [messageSubject, setMessageSubject] = useState('')
  const [messageContent, setMessageContent] = useState('')
  const [messageSentTab, setMessageSentTab] = useState('inbox') // 'inbox' | 'sent'
  const [expandedMessages, setExpandedMessages] = useState(new Set())
  const [unreadCount, setUnreadCount] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const messagesChannelRef = useRef(null)

  // Cleanup function for channel
  const cleanupChannel = () => {
    if (messagesChannelRef.current) {
      try {
        supabase.removeChannel(messagesChannelRef.current)
      } catch (e) {
        console.log('Channel cleanup error (may already be removed):', e)
      }
      messagesChannelRef.current = null
    }
  }

  useEffect(() => {
    async function loadData() {
      try {
        // 1. Get current user
        console.log('1. Getting current user...')
        const { data: { user } } = await supabase.auth.getUser()
        console.log('User:', user)
        
        if (!user) {
          console.log('No user found, redirecting to login')
          window.location.href = '/login'
          return
        }
        setUser(user)

        // 2. Query school_admins where user_id = user.id
        console.log('2. Querying school_admins for user_id:', user.id)
        const { data: adminData, error: adminError } = await supabase
          .from('school_admins')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle()

        console.log('Admin data:', adminData, 'Error:', adminError)

        if (adminError) {
          console.error('Error fetching admin data:', adminError)
          return
        }

        if (!adminData) {
          console.log('No admin record found for user')
          return
        }

        // 3. Query schools where school_admin_id = admin.id
        console.log('3. Querying schools for school_admin_id:', adminData.id)
        const { data: schoolData, error: schoolError } = await supabase
          .from('schools')
          .select('*')
          .eq('school_admin_id', adminData.id)
          .maybeSingle()

        console.log('School data:', schoolData, 'Error:', schoolError)

        if (schoolError) {
          console.error('Error fetching school data:', schoolError)
          return
        }

        setSchool(schoolData)
        
        // Fetch stats, teachers, students, and classes after school is loaded
        await Promise.all([fetchStats(), fetchTeachers(), fetchStudents(), fetchClasses()])
      } catch (error) {
        console.error('Error in loadData:', error)
      }
    }
    
    loadData()

    // Offline sync on reconnect
    const handleOnline = () => {
      syncPendingStudents()
    }

    window.addEventListener('online', handleOnline)
    return () => window.removeEventListener('online', handleOnline)
  }, [])

   async function fetchStats() {
     if (!school) return

     try {
       // Fetch students count
       const { count: studentCount } = await supabase
         .from('students')
         .select('*', { count: 'exact', head: true })
         .eq('school_id', school.id)

       // Fetch approved teachers count
       const { count: teacherCount } = await supabase
         .from('teachers')
         .select('*', { count: 'exact', head: true })
         .eq('school_id', school.id)
         .eq('status', 'approved')

       // Fetch classes count
       const { count: classCount } = await supabase
         .from('classes')
         .select('*', { count: 'exact', head: true })
         .eq('school_id', school.id)

       // Fetch distinct parent count from students (parents table may not be used)
       const { count: parentCount } = await supabase
         .from('students')
         .select('parent_id', { count: 'exact', head: true })
         .eq('school_id', school.id)
         .not('parent_id', 'is', null)

       setStats({
         totalStudents: studentCount || 0,
         totalTeachers: teacherCount || 0,
         totalClasses: classCount || 0,
         totalParents: parentCount || 0,
       })
     } catch (error) {
       console.error('Error fetching stats:', error)
     }
   }

  // Fetch inbox messages
  async function fetchMessages() {
    if (!school || !user) return

    try {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('school_id', school.id)
        .eq('receiver_id', user.id)
        .order('created_at', { ascending: false })

      setMessages(data || [])
      
      // Count unread
      const unread = (data || []).filter(m => !m.is_read).length
      setUnreadCount(unread)
    } catch (error) {
      console.error('Error fetching messages:', error)
      setMessageError('Failed to load messages')
    }
  }

  // Fetch sent messages
  async function fetchSentMessages() {
    if (!school || !user) return

    try {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('school_id', school.id)
        .eq('sender_id', user.id)
        .order('created_at', { ascending: false })

      setSentMessages(data || [])
    } catch (error) {
      console.error('Error fetching sent messages:', error)
      setMessageError('Failed to load sent messages')
    }
  }

  // Get available recipients based on type
  function getFilteredRecipients() {
    if (!recipientSearch.trim()) return []

    const search = recipientSearch.toLowerCase()

    switch (recipientType) {
      case 'superadmin':
        return [{ id: 'superadmin', name: 'Super Admin', email: 'superadmin@eduscent.com' }].slice(0, 10)
      case 'teacher':
        return approvedTeachers
          .filter(t => t.full_name.toLowerCase().includes(search) || t.email.toLowerCase().includes(search))
          .map(t => ({ id: t.id, name: t.full_name, email: t.email }))
          .slice(0, 10)
      case 'parent':
        return students
          .filter(s => s.parent_name.toLowerCase().includes(search) || s.parent_phone.includes(search))
          .map(s => ({ 
            id: s.parent_id || s.id, 
            name: s.parent_name, 
            email: s.parent_phone || 'N/A',
            student: `${s.surname} ${s.first_name}` 
          }))
          .slice(0, 10)
      case 'student':
        return students
          .filter(s => `${s.surname} ${s.first_name}`.toLowerCase().includes(search) || s.upi.includes(search))
          .map(s => ({ 
            id: s.id, 
            name: `${s.surname} ${s.first_name}`, 
            email: s.upi,
            adm_no: s.adm_no 
          }))
          .slice(0, 10)
      default:
        return []
    }
  }

   // Get recipient name for sent messages
   function getRecipientName(msg) {
     if (!msg) return 'Unknown'
     
      switch (msg.receiver_type) {
        case 'superadmin':
          return 'Super Admin'
        case 'teacher': {
          const teacher = approvedTeachers.find(t => t.id === msg.receiver_id)
          return teacher ? teacher.full_name : 'Teacher'
        }
        case 'parent': {
          // Find parent from students
          const parent = students.find(s => (s.parent_id || s.id) === msg.receiver_id)
          return parent ? parent.parent_name : 'Parent'
        }
        case 'student': {
          const student = students.find(s => s.id === msg.receiver_id)
          return student ? `${student.surname} ${student.first_name}` : 'Student'
        }
        default:
          return 'Unknown'
      }
   }

   // Send message
  async function sendMessage() {
    if (!school || !user) return

    // Validate
    if (composeMode === 'individual') {
      if (!selectedRecipient) {
        setMessageError('Please select a recipient')
        return
      }
    } else {
      if (!Object.values(broadcastRecipients).some(v => v)) {
        setMessageError('Please select at least one recipient group')
        return
      }
    }

    if (!messageSubject.trim() || !messageContent.trim()) {
      setMessageError('Please fill in subject and message')
      return
    }

    setMessageLoading(true)
    setMessageError(null)

    try {
      if (composeMode === 'individual') {
        // Single recipient
        const { error } = await supabase.from('messages').insert([{
          school_id: school.id,
          sender_id: user.id,
          sender_type: 'school_admin',
          sender_name: user.email?.split('@')[0] || 'Admin',
          receiver_id: selectedRecipient.id,
          receiver_type: recipientType,
          subject: messageSubject,
          content: messageContent,
          created_at: new Date().toISOString(),
        }])

        if (error) throw error
      } else {
        // Broadcast: send to multiple groups
        const recipients = []

        if (broadcastRecipients.teachers) {
          approvedTeachers.forEach(teacher => {
            recipients.push({
              school_id: school.id,
              sender_id: user.id,
              sender_type: 'school_admin',
              sender_name: user.email?.split('@')[0] || 'Admin',
              receiver_id: teacher.id,
              receiver_type: 'teacher',
              subject: messageSubject,
              content: messageContent,
              created_at: new Date().toISOString(),
            })
          })
        }

        if (broadcastRecipients.parents) {
          // Get unique parents from students
          const uniqueParents = [...new Map(students.map(s => [s.parent_id || s.id, s])).values()]
          uniqueParents.forEach(parent => {
            recipients.push({
              school_id: school.id,
              sender_id: user.id,
              sender_type: 'school_admin',
              sender_name: user.email?.split('@')[0] || 'Admin',
              receiver_id: parent.parent_id || parent.id,
              receiver_type: 'parent',
              subject: messageSubject,
              content: messageContent,
              created_at: new Date().toISOString(),
            })
          })
        }

        if (broadcastRecipients.students) {
          students.forEach(student => {
            recipients.push({
              school_id: school.id,
              sender_id: user.id,
              sender_type: 'school_admin',
              sender_name: user.email?.split('@')[0] || 'Admin',
              receiver_id: student.id,
              receiver_type: 'student',
              subject: messageSubject,
              content: messageContent,
              created_at: new Date().toISOString(),
            })
          })
        }

        if (recipients.length > 0) {
          const { error } = await supabase.from('messages').insert(recipients)
          if (error) throw error
        }
      }

      // Reset form and show success
      setMessageSubject('')
      setMessageContent('')
      setSelectedRecipient(null)
      setRecipientSearch('')
      setBroadcastRecipients({ teachers: false, parents: false, students: false })
      setShowComposeForm(false)
      setMessageSuccess('Message sent successfully!')

      // Refresh messages
      await Promise.all([fetchMessages(), fetchSentMessages()])

      setTimeout(() => setMessageSuccess(null), 3000)
    } catch (error) {
      console.error('Error sending message:', error)
      setMessageError('Failed to send message')
    } finally {
      setMessageLoading(false)
    }
  }

  // Toggle message expansion
  function toggleMessageExpand(messageId) {
    const newExpanded = new Set(expandedMessages)
    if (newExpanded.has(messageId)) {
      newExpanded.delete(messageId)
    } else {
      newExpanded.add(messageId)
    }
    setExpandedMessages(newExpanded)
  }

  // Real-time subscription
  function subscribeToMessages() {
    if (!user || !school) return

    // Clean up existing channel if any
    cleanupChannel()

    // Create new channel
    const channel = supabase
      .channel('messages-channel')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `school_id=eq.${school.id}`,
        },
        (payload) => {
          const newMessage = payload.new
          // Only add if it's for current user or sent by current user
          if (newMessage.receiver_id === user.id || newMessage.sender_id === user.id) {
            if (messageSentTab === 'inbox' && newMessage.receiver_id === user.id) {
              setMessages(prev => [newMessage, ...prev])
              if (!newMessage.is_read) {
                setUnreadCount(prev => prev + 1)
              }
            } else if (messageSentTab === 'sent' && newMessage.sender_id === user.id) {
              setSentMessages(prev => [newMessage, ...prev])
            }
          }
        }
      )
      .subscribe()

    messagesChannelRef.current = channel
  }

   useEffect(() => {
     // Load messages
     if (school) {
       if (messageSentTab === 'inbox') {
         // eslint-disable-next-line react-hooks/set-state-in-effect
         fetchMessages()
       } else {
         // eslint-disable-next-line react-hooks/set-state-in-effect
         fetchSentMessages()
       }
     }

      // Set up real-time subscription
      subscribeToMessages()

      return () => {
        cleanupChannel()
      }
    }, [school, messageSentTab])

  // Auto-refresh stats every 30 seconds
  useEffect(() => {
    if (!school) return

    const interval = setInterval(() => {
      fetchStats()
    }, 30000) // 30 seconds

    return () => clearInterval(interval)
  }, [school])

  function getRequiredKeys() {
    return ['upi', 'surname', 'first_name', 'birth_cert_no', 'dob', 'gender', 
            'nationality', 'county', 'sub_county', 'grade_level', 'adm_no', 
            'parent_name', 'parent_id', 'parent_phone']
  }

  // Validates if student already exists by UPI or Birth_Cert_No
  async function validateStudent(studentData) {
    const errors = []

    if (studentData.upi) {
      const { count } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('upi', studentData.upi)
        .eq('school_id', school.id)
      
      if (count > 0) {
        errors.push(`Student with UPI ${studentData.upi} already exists`)
      }
    }

    if (studentData.birth_cert_no) {
      const { count } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('birth_cert_no', studentData.birth_cert_no)
        .eq('school_id', school.id)
      
      if (count > 0) {
        errors.push(`Birth Certificate ${studentData.birth_cert_no} already registered`)
      }
    }

    return errors
  }

  // Insert single student record
  async function insertStudent(studentData) {
    try {
      const { data, error } = await supabase.from('students').insert([{
        ...studentData,
        school_id: school.id,
        admission_date: new Date().toISOString().split('T')[0],
      }]).select()

      if (error) {
        console.error('Student insert error:', error)
        throw error
      }
      console.log('Student inserted:', data)
    } catch (error) {
      console.error('Error in insertStudent:', error)
      throw error
    }
  }

  // Offline sync: insert pending students from localStorage
  async function syncPendingStudents() {
    if (!navigator.onLine) return

    const pending = JSON.parse(localStorage.getItem('pendingStudents') || '[]')
    if (pending.length === 0) return

    console.log(`Syncing ${pending.length} pending students...`)
    
    for (const student of pending) {
      try {
        await insertStudent(student)
      } catch (error) {
        console.error('Failed to sync student:', student, error)
      }
    }

    // Clear pending after syncing
    localStorage.removeItem('pendingStudents')
    console.log('Sync completed')
    await fetchStudents() // Refresh list
  }

  async function fetchStudents() {
    if (!school) return

    try {
      const { data } = await supabase
        .from('students')
        .select('*')
        .eq('school_id', school.id)
        .order('created_at', { ascending: false })

      setStudents(data || [])
    } catch (error) {
      console.error('Error fetching students:', error)
    }
  }

  async function fetchTeachers() {
    if (!school) return
    
    try {
      setTeacherLoading(true)
      setTeacherError(null)
      console.log('Fetching teachers for school_id:', school.id)

      // Fetch pending teachers
      const { data: pending, error: pendingError } = await supabase
        .from('teachers')
        .select('*')
        .eq('school_id', school.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })

      if (pendingError) {
        console.error('Error fetching pending teachers:', pendingError)
        setTeacherError('Failed to load pending teachers')
      } else {
        console.log('Pending teachers:', pending)
        setPendingTeachers(pending || [])
      }

      // Fetch approved teachers
      const { data: approved, error: approvedError } = await supabase
        .from('teachers')
        .select('*')
        .eq('school_id', school.id)
        .eq('status', 'approved')
        .order('created_at', { ascending: false })

      if (approvedError) {
        console.error('Error fetching approved teachers:', approvedError)
        setTeacherError('Failed to load approved teachers')
      } else {
        console.log('Approved teachers:', approved)
        setApprovedTeachers(approved || [])
      }
    } catch (error) {
      console.error('Error in fetchTeachers:', error)
      setTeacherError('Failed to load teachers')
    } finally {
      setTeacherLoading(false)
    }
  }

  function generateTeacherCode(fullName) {
    const letters = fullName.replace(/[^a-zA-Z]/g, '').substring(0, 4).toUpperCase()
    const numbers = Math.floor(100 + Math.random() * 900)
    return `${letters}${numbers}`
  }

  async function approveTeacher(teacher) {
    try {
      setTeacherLoading(true)
      console.log('Approving teacher:', teacher)

      // Generate teacher code
      const teacherCode = generateTeacherCode(teacher.full_name)
      console.log('Generated teacher code:', teacherCode)

      // 1. Update teacher status and code
      const { error: updateError } = await supabase
        .from('teachers')
        .update({
          status: 'approved',
          teacher_code: teacherCode,
        })
        .eq('id', teacher.id)

      if (updateError) {
        console.error('Error updating teacher:', updateError)
        setTeacherError('Failed to approve teacher')
        return
      }

      // 2. Assign teacher to class (if class_assigned matches a class)
      if (teacher.class_assigned) {
        const { error: classError } = await supabase
          .from('classes')
          .update({ teacher_id: teacher.id })
          .eq('class_name', teacher.class_assigned)
          .eq('school_id', school.id)

        if (classError) {
          console.error('Error assigning teacher to class:', classError)
        } else {
          console.log('Teacher assigned to class:', teacher.class_assigned)
        }
      }

      // Refresh lists
      await fetchTeachers()
    } catch (error) {
      console.error('Error approving teacher:', error)
        setTeacherError('Failed to approve teacher')
    } finally {
      setTeacherLoading(false)
    }
  }

  // Handle Excel file selection
  function handleFileChange(e) {
    const file = e.target.files[0]
    if (!file) return

    setExcelFile(file)
    setIsMappingMode(true)
    setExcelHeaders([])
    setColumnMapping({})
    setExcelPreview([])
    setExcelError(null)

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 })

        // First row is headers
        const headers = jsonData[0] || []
        setExcelHeaders(headers)

        // Preview first 5 data rows
        const previewRows = jsonData.slice(1, 6).map(row => {
          const obj = {}
          headers.forEach((header, index) => {
            obj[header] = row[index] || ''
          })
          return obj
        })
        setExcelPreview(previewRows)

        // Auto-map columns based on header names
        const mapping = {}
        headers.forEach(header => {
          const lower = header.toLowerCase()
          if (lower.includes('upi')) mapping.upi = header
          else if (lower.includes('assessment') || lower.includes('assess')) mapping.assessment_no = header
          else if (lower.includes('surname') || lower.includes('last')) mapping.surname = header
          else if (lower.includes('first')) mapping.first_name = header
          else if (lower.includes('middle')) mapping.middle_name = header
          else if (lower.includes('birth') && lower.includes('cert')) mapping.birth_cert_no = header
          else if (lower.includes('dob') || lower.includes('date') && lower.includes('birth')) mapping.dob = header
          else if (lower.includes('gender')) mapping.gender = header
           else if (lower.includes('nationality') || lower.includes('national')) mapping.nationality = header
           else if (lower.includes('sub') && lower.includes('county')) mapping.sub_county = header
           else if (lower.includes('county')) mapping.county = header
           else if (lower.includes('grade') || lower.includes('class')) mapping.grade_level = header
          else if (lower.includes('adm') || lower.includes('admission')) mapping.adm_no = header
          else if (lower.includes('parent') && lower.includes('name')) mapping.parent_name = header
          else if (lower.includes('parent') && lower.includes('id')) mapping.parent_id = header
          else if (lower.includes('parent') && lower.includes('phone')) mapping.parent_phone = header
          else if (lower.includes('special') && lower.includes('needs')) mapping.special_needs = header
        })
        setColumnMapping(mapping)
      } catch (error) {
        console.error('Error reading Excel file:', error)
        setExcelError('Failed to read Excel file')
      }
    }

    reader.readAsArrayBuffer(file)
  }

  // Process Excel data with current mapping
  function processExcelData() {
    if (!excelFile || Object.keys(columnMapping).length === 0) return

    const reader = new FileReader()
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 })

        const headers = jsonData[0] || []
        const studentsToImport = []

        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i]
          const student = {}

          Object.entries(columnMapping).forEach(([field, header]) => {
            const colIndex = headers.indexOf(header)
            student[field] = colIndex !== -1 ? row[colIndex] || '' : ''
          })

          // Set default for optional fields
          if (!student.assessment_no) student.assessment_no = null
          if (!student.middle_name) student.middle_name = null
          if (!student.special_needs) student.special_needs = null

          // Trim all string values
          Object.keys(student).forEach(key => {
            if (typeof student[key] === 'string') {
              student[key] = student[key].trim()
            }
          })

          studentsToImport.push(student)
        }

        // Validate and import
        await importStudentsFromExcel(studentsToImport)
        setShowExcelModal(false)
      } catch (error) {
        console.error('Error processing Excel:', error)
        setExcelError('Failed to process Excel file')
      }
    }

    reader.readAsArrayBuffer(excelFile)
  }

  // Validate and import array of students
  async function importStudentsFromExcel(studentsList) {
    setStudentLoading(true)
    setStudentError(null)
    setStudentSuccess(null)

    let successCount = 0
    let failCount = 0
    const errors = []

    for (const studentData of studentsList) {
      // Skip empty rows
      if (!studentData.upi || !studentData.surname || !studentData.first_name) {
        continue // Skip rows with missing required fields
      }

      try {
        // Validate duplicates
        const validationErrors = await validateStudent(studentData)
        if (validationErrors.length > 0) {
          errors.push(`${studentData.upi}: ${validationErrors.join(', ')}`)
          failCount++
          continue
        }

        // Insert student (online or offline)
        if (navigator.onLine) {
          await insertStudent(studentData)
        } else {
          // Save to localStorage for later sync
          const pending = JSON.parse(localStorage.getItem('pendingStudents') || '[]')
          pending.push(studentData)
          localStorage.setItem('pendingStudents', JSON.stringify(pending))
        }

        successCount++
      } catch (error) {
        console.error('Error importing student:', studentData, error)
        errors.push(`${studentData.upi}: ${error.message}`)
        failCount++
      }
    }

    setStudentLoading(false)
    
    if (successCount > 0) {
      setStudentSuccess(`Successfully imported ${successCount} student(s)${failCount > 0 ? ` (${failCount} failed)` : ''}`)
      await fetchStudents()
      await fetchStats()
    } else if (failCount > 0) {
      setStudentError(`Import failed: ${errors.join('; ')}`)
    }
  }

  // Manual student submission
  async function handleSubmit(e) {
    e.preventDefault()
    setStudentLoading(true)
    setStudentError(null)
    setStudentSuccess(null)

    try {
      // Validate required fields
      if (!formData.upi || !formData.surname || !formData.first_name || !formData.birth_cert_no || 
          !formData.dob || !formData.gender || !formData.nationality || !formData.county || 
          !formData.sub_county || !formData.grade_level || !formData.adm_no || 
          !formData.parent_name || !formData.parent_id || !formData.parent_phone) {
        throw new Error('Please fill all required fields')
      }

      // Check duplicates
      const validationErrors = await validateStudent(formData)
      if (validationErrors.length > 0) {
        throw new Error(validationErrors.join('\n'))
      }

      // Prepare student data (exclude assessment_no if empty)
      const studentData = { ...formData }
      if (!studentData.assessment_no) studentData.assessment_no = null
      if (!studentData.middle_name) studentData.middle_name = null
      if (!studentData.special_needs) studentData.special_needs = null

      // Insert (online or offline)
      if (navigator.onLine) {
        await insertStudent(studentData)
      } else {
        const pending = JSON.parse(localStorage.getItem('pendingStudents') || '[]')
        pending.push(studentData)
        localStorage.setItem('pendingStudents', JSON.stringify(pending))
        setStudentSuccess('Saved offline. Will sync when you reconnect.')
      }

      // Reset form
      setFormData({
        upi: '',
        assessment_no: '',
        surname: '',
        first_name: '',
        middle_name: '',
        birth_cert_no: '',
        dob: '',
        gender: '',
        nationality: '',
        county: '',
        sub_county: '',
        grade_level: '',
        adm_no: '',
        parent_name: '',
        parent_id: '',
        parent_phone: '',
        special_needs: '',
      })

      setShowStudentForm(false)
      setStudentSuccess(`Student ${formData.surname}, ${formData.first_name} added successfully!`)
      await fetchStudents()
      await fetchStats()
    } catch (error) {
      console.error('Error adding student:', error)
      setStudentError(error.message || 'Failed to add student')
    } finally {
      setStudentLoading(false)
    }
   }

   async function rejectTeacher(teacherId) {
    try {
      setTeacherLoading(true)
      console.log('Rejecting teacher id:', teacherId)

      const { error } = await supabase
        .from('teachers')
        .update({ status: 'rejected' })
        .eq('id', teacherId)

      if (error) {
        console.error('Error rejecting teacher:', error)
        setTeacherError('Failed to reject teacher')
        return
      }

      await fetchTeachers()
    } catch (error) {
      console.error('Error rejecting teacher:', error)
      setTeacherError('Failed to reject teacher')
    } finally {
      setTeacherLoading(false)
    }
  }

  // Open class configuration modal
  function openClassConfig() {
    if (!school) return
    
    // If we already have a selected curriculum, re-initialize; otherwise auto-detect from school level
    if (!selectedCurriculum) {
      const level = school.school_level?.toLowerCase() || ''
      if (level === 'primary') {
        setSelectedCurriculum('CBC') // Primary uses CBC Grade 1-6
      } else if (level === 'secondary') {
        setSelectedCurriculum('CBC') // Secondary uses CBC Grade 7-12
      } else if (level === 'both') {
        setSelectedCurriculum('CBC') // Both uses all CBC grades
      } else {
        setSelectedCurriculum('CBC')
      }
    }
    
    // Initialize config if empty
    if (classConfig.length === 0) {
      initializeClassConfig(selectedCurriculum || 'CBC')
    }
    
    setShowClassConfig(true)
  }

  // Fetch classes for current school
   async function fetchClasses() {
     if (!school) return

     try {
       console.log('Fetching classes for school:', school.id)
       const { data } = await supabase
         .from('classes')
         .select('id, class_name, grade_level, curriculum_type, teacher_id')
         .eq('school_id', school.id)
         .order('grade_level', { ascending: true })

       console.log('Fetched classes:', data)
       setClasses(data || [])
     } catch (error) {
       console.error('Error fetching classes:', error)
     }
   }





  // Assign teacher to class
  async function assignTeacher(classId, teacherId) {
    try {
      const { error } = await supabase
        .from('classes')
        .update({ teacher_id: teacherId || null })
        .eq('id', classId)

      if (error) {
        console.error('Error assigning teacher:', error)
      } else {
        await fetchClasses()
      }
    } catch (error) {
      console.error('Error assigning teacher:', error)
    }
  }

  // Fetch students for a specific class/grade
  async function fetchClassStudents(gradeLevel) {
    if (!school) return

    try {
      const { data } = await supabase
        .from('students')
        .select('*')
        .eq('school_id', school.id)
        .eq('grade_level', gradeLevel)
        .order('surname', { ascending: true })

      setClassStudents(data || [])
    } catch (error) {
      console.error('Error fetching class students:', error)
    }
  }

  // Initialize class config based on curriculum
  function initializeClassConfig(curriculum) {
    let baseClasses
    let defaultCurriculum = 'CBC'

    switch (curriculum) {
      case 'CBC':
        baseClasses = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12']
        break
      case '8-4-4':
        baseClasses = ['Standard 1', 'Standard 2', 'Standard 3', 'Standard 4', 'Standard 5', 'Standard 6', 'Standard 7', 'Standard 8', 'Form 1', 'Form 2', 'Form 3', 'Form 4']
        break
      case 'American':
        baseClasses = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12']
        break
      case 'British':
        baseClasses = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13']
        break
      case 'Custom':
        baseClasses = []
        break
      default:
        // Fallback to primary/secondary level
        if (school?.school_level === 'primary') {
          baseClasses = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6']
        } else if (school?.school_level === 'secondary') {
          baseClasses = ['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12']
        } else {
          baseClasses = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12']
        }
    }

    // Build class config
    const config = (baseClasses || []).map(name => ({
      name,
      streams: ['A'],
      newStream: ''
    }))

    setClassConfig(config)
    setSelectedCurriculum(curriculum || defaultCurriculum)
  }



   // Generate classes from configuration
    async function generateClassesFromConfig() {
      if (!school || classConfig.length === 0) return

      try {
        console.log('Generating classes with config:', classConfig, 'Curriculum:', selectedCurriculum)
        const classesToInsert = []

        for (const classItem of classConfig) {
          if (!classItem.name.trim()) continue

          let classNamesToInsert = []

          if (classItem.streams.length === 0) {
            classNamesToInsert.push(classItem.name.trim())
          } else {
            classItem.streams.forEach(stream => {
              classNamesToInsert.push(`${classItem.name.trim()} ${stream.trim()}`)
            })
          }

          const { data: existing } = await supabase
            .from('classes')
            .select('class_name')
            .eq('school_id', school.id)

          const existingNames = existing?.map(c => c.class_name) || []
          console.log('Existing classes for school:', existingNames)

          for (const className of classNamesToInsert) {
            if (!existingNames.includes(className)) {
              classesToInsert.push({
                school_id: school.id,
                class_name: className,
                grade_level: classItem.name.trim(),
                curriculum_type: selectedCurriculum,
              })
            } else {
              console.log(' Skipping existing class:', className)
            }
          }
        }

        console.log('Classes to insert:', classesToInsert)

        if (classesToInsert.length > 0) {
          const { error } = await supabase.from('classes').insert(classesToInsert)
          if (error) {
            console.error('Insert error:', error)
            throw error
          }
          console.log(`Generated ${classesToInsert.length} classes`)
        } else {
          console.log('No new classes to generate')
        }

        setShowClassConfig(false)
        setSelectedCurriculum('')
        setClassConfig([])
        await fetchClasses()
        await fetchStats()
      } catch (error) {
        console.error('Error generating classes:', error)
        alert('Failed to generate classes. Please try again.')
      }
    }

   async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  if (!user || !school) {
    return <div className="p-8 text-center">Loading...</div>
  }

