import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
  GraduationCap, Users, School, LayoutDashboard,
  LogOut, Bell, CheckCircle, XCircle, Clock,
  ChevronRight, MoreVertical, Search
} from 'lucide-react'

// ── Reusable primitives ──────────────────────────────────────────────────────

function Badge({ variant = 'default', children }) {
  const styles = {
    pending:  'bg-amber-50 text-amber-700 border border-amber-200',
    approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    active:   'bg-emerald-50 text-emerald-700 border border-emerald-200',
    rejected: 'bg-red-50 text-red-700 border border-red-200',
    suspended:'bg-red-50 text-red-700 border border-red-200',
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
    rose:    { bg: 'bg-rose-100',    text: 'text-rose-600'   },
  }
  const c = colors[color] || colors.indigo
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4 transition-all duration-200 hover:shadow-md">
      <div className={`p-3 rounded-xl ${c.bg}`}>
        <Icon className={`w-6 h-6 ${c.text}`} />
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className={`text-2xl font-bold ${c.text}`}>{value}</p>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

function Dashboard() {
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('pending')
  const [pendingAdmins, setPendingAdmins] = useState([])
  const [schools, setSchools] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedSchool, setSelectedSchool] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    async function getUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        window.location.href = '/login'
      } else {
        setUser(user)
        fetchData()
      }
    }
    getUser()
  }, [])

  async function fetchData() {
    const { data: pending } = await supabase
      .from('school_admins')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    setPendingAdmins(pending || [])

    const { data: approved } = await supabase
      .from('schools')
      .select('*, school_admins(*)')
      .order('created_at', { ascending: false })
    setSchools(approved || [])
  }

  function generateSchoolCode(schoolName) {
    const letters = schoolName.replace(/[^a-zA-Z]/g, '').substring(0, 3).toUpperCase()
    const numbers = Math.floor(1000 + Math.random() * 9000)
    return `${letters}${numbers}`
  }

  async function approveSchool(admin) {
    setLoading(true)
    const schoolCode = generateSchoolCode(admin.school_name)
    await supabase.from('school_admins').update({ status: 'approved' }).eq('id', admin.id)
    await supabase.from('schools').insert([{
      school_admin_id: admin.id,
      school_name: admin.school_name,
      school_code: schoolCode,
      school_level: admin.school_level,
      school_location: admin.school_location,
    }])
    fetchData()
    setLoading(false)
  }

  async function rejectSchool(adminId) {
    await supabase.from('school_admins').update({ status: 'rejected' }).eq('id', adminId)
    fetchData()
  }

  async function removeSchool(schoolId) {
    if (!window.confirm('Are you sure you want to suspend this school?')) return
    await supabase.from('schools').update({ status: 'suspended' }).eq('id', schoolId)
    fetchData()
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  const filteredSchools = schools.filter(s =>
    s.school_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.school_code?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* ── Sidebar ── */}
      <aside className="w-64 bg-indigo-950 flex flex-col shrink-0 hidden md:flex">
        {/* Logo */}
        <div className="px-6 py-5 border-b border-indigo-900">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-white font-bold text-sm">Eduscent</p>
              <p className="text-indigo-400 text-xs">Super Admin</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {[
            { id: 'pending', label: 'Pending Approvals', icon: Clock, badge: pendingAdmins.length },
            { id: 'schools', label: 'All Schools', icon: School, badge: schools.length },
          ].map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === item.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-indigo-300 hover:bg-indigo-900 hover:text-white'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                  activeTab === item.id ? 'bg-indigo-500 text-white' : 'bg-indigo-800 text-indigo-200'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* User */}
        <div className="px-4 py-4 border-t border-indigo-900">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {user.email?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-medium truncate">{user.email}</p>
              <p className="text-indigo-400 text-xs">Super Admin</p>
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

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              {activeTab === 'pending' ? 'Pending Approvals' : 'All Schools'}
            </h1>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <span>Dashboard</span>
              <ChevronRight className="w-3 h-3" />
              <span className="text-indigo-600">{activeTab === 'pending' ? 'Pending' : 'Schools'}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">
              <Bell className="w-5 h-5" />
              {pendingAdmins.length > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </button>
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
              {user.email?.[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-6 overflow-auto">
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <StatCard icon={Clock}  label="Pending Approvals" value={pendingAdmins.length} color="amber"  />
            <StatCard icon={School} label="Total Schools"     value={schools.length}       color="emerald" />
          </div>

          {/* Tab switcher (mobile) */}
          <div className="flex gap-2 mb-6 md:hidden">
            {[
              { id: 'pending', label: `Pending (${pendingAdmins.length})` },
              { id: 'schools', label: `Schools (${schools.length})` },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === t.id ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* ── Pending Tab ── */}
          {activeTab === 'pending' && (
            <div className="space-y-4">
              {pendingAdmins.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                  <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">All caught up!</p>
                  <p className="text-gray-400 text-sm mt-1">No pending approval requests</p>
                </div>
              ) : (
                pendingAdmins.map(admin => (
                  <div key={admin.id} className="bg-white rounded-xl shadow-sm p-6 transition-all duration-200 hover:shadow-md">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                          <School className="w-5 h-5 text-amber-600" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-gray-900">{admin.school_name}</h3>
                            <Badge variant="pending">Pending</Badge>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            {admin.school_level} · {admin.school_location}
                          </p>
                          <p className="text-sm text-gray-500">
                            {admin.contact_email}
                            {admin.contact_phone && ` · ${admin.contact_phone}`}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            Requested {new Date(admin.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => approveSchool(admin)}
                          disabled={loading}
                          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Approve
                        </button>
                        <button
                          onClick={() => rejectSchool(admin.id)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
                        >
                          <XCircle className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ── Schools Tab ── */}
          {activeTab === 'schools' && (
            <div>
              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search schools by name or code..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                />
              </div>

              {filteredSchools.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                  <School className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">No schools found</p>
                  <p className="text-gray-400 text-sm mt-1">Approve pending requests to onboard schools</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">School</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Level</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Location</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="text-right py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredSchools.map(school => (
                          <>
                            <tr
                              key={school.id}
                              className="hover:bg-gray-50 transition-colors cursor-pointer"
                              onClick={() => setSelectedSchool(selectedSchool?.id === school.id ? null : school)}
                            >
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
                                    <School className="w-4 h-4 text-indigo-600" />
                                  </div>
                                  <span className="font-medium text-gray-900 text-sm">{school.school_name}</span>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <span className="font-mono text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded">
                                  {school.school_code}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-sm text-gray-600 hidden sm:table-cell capitalize">{school.school_level}</td>
                              <td className="py-3 px-4 text-sm text-gray-600 hidden md:table-cell">{school.school_location}</td>
                              <td className="py-3 px-4">
                                <Badge variant={school.status === 'active' ? 'active' : 'suspended'}>
                                  {school.status}
                                </Badge>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  onClick={e => { e.stopPropagation(); setSelectedSchool(selectedSchool?.id === school.id ? null : school) }}
                                  className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                            {selectedSchool?.id === school.id && (
                              <tr key={`${school.id}-detail`} className="bg-indigo-50">
                                <td colSpan={6} className="px-6 py-4">
                                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                                      {[
                                        { label: 'Students', value: '--' },
                                        { label: 'Teachers', value: '--' },
                                        { label: 'Parents',  value: '--' },
                                        { label: 'Curriculum', value: '--' },
                                      ].map(item => (
                                        <div key={item.label}>
                                          <p className="text-xs text-gray-500">{item.label}</p>
                                          <p className="font-semibold text-gray-800">{item.value}</p>
                                        </div>
                                      ))}
                                    </div>
                                    {school.status !== 'suspended' && (
                                      <button
                                        onClick={() => removeSchool(school.id)}
                                        className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors shrink-0"
                                      >
                                        <XCircle className="w-4 h-4" />
                                        Suspend School
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default Dashboard
