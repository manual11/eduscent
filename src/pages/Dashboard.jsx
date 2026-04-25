import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

function Dashboard() {
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('pending')
  const [pendingAdmins, setPendingAdmins] = useState([])
  const [schools, setSchools] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedSchool, setSelectedSchool] = useState(null)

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
    // Fetch pending school admins
    const { data: pending } = await supabase
      .from('school_admins')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    setPendingAdmins(pending || [])

    // Fetch approved schools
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

    // 1. Update school_admin status
    await supabase
      .from('school_admins')
      .update({ status: 'approved' })
      .eq('id', admin.id)

    // 2. Create the school record
    await supabase
      .from('schools')
      .insert([{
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
    await supabase
      .from('school_admins')
      .update({ status: 'rejected' })
      .eq('id', adminId)
    fetchData()
  }

  async function removeSchool(schoolId) {
    if (!window.confirm('Are you sure you want to remove this school?')) return

    await supabase
      .from('schools')
      .update({ status: 'suspended' })
      .eq('id', schoolId)
    fetchData()
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  if (!user) {
    return <div className="p-8 text-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Top Bar */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-blue-600">Eduscent Super Admin</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{user.email}</span>
            <button onClick={handleLogout} className="text-sm text-red-600 hover:text-red-800">
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-sm text-gray-500">Pending Approvals</p>
            <p className="text-2xl font-bold text-yellow-600">{pendingAdmins.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <p className="text-sm text-gray-500">Total Schools</p>
            <p className="text-2xl font-bold text-green-600">{schools.length}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-2 rounded ${activeTab === 'pending' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600'}`}
          >
            Pending Approvals ({pendingAdmins.length})
          </button>
          <button
            onClick={() => setActiveTab('schools')}
            className={`px-4 py-2 rounded ${activeTab === 'schools' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600'}`}
          >
            All Schools ({schools.length})
          </button>
        </div>

        {/* Pending Approvals Tab */}
        {activeTab === 'pending' && (
          <div className="space-y-4">
            {pendingAdmins.length === 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6 text-center text-gray-500">
                No pending approval requests
              </div>
            )}
            {pendingAdmins.map((admin) => (
              <div key={admin.id} className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold">{admin.school_name}</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      Level: {admin.school_level} | Location: {admin.school_location}
                    </p>
                    <p className="text-sm text-gray-500">
                      Email: {admin.contact_email} | Phone: {admin.contact_phone || 'N/A'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Requested: {new Date(admin.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => approveSchool(admin)}
                      disabled={loading}
                      className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 text-sm"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => rejectSchool(admin.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Schools Tab */}
        {activeTab === 'schools' && (
          <div className="space-y-4">
            {schools.length === 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6 text-center text-gray-500">
                No schools onboarded yet
              </div>
            )}
            {schools.map((school) => (
              <div key={school.id} className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold">
                      {school.school_name}
                      <span className={`ml-2 text-xs px-2 py-1 rounded ${
                        school.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {school.status}
                      </span>
                    </h3>
                    <p className="text-sm text-blue-600 font-mono mt-1">
                      Code: {school.school_code}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Level: {school.school_level} | Location: {school.school_location}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedSchool(selectedSchool?.id === school.id ? null : school)}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    {selectedSchool?.id === school.id ? 'Hide Details' : 'View Details'}
                  </button>
                </div>

                {/* Expanded Details */}
                {selectedSchool?.id === school.id && (
                  <div className="mt-4 pt-4 border-t">
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-xs text-gray-500">Total Students</p>
                        <p className="font-semibold">--</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Total Teachers</p>
                        <p className="font-semibold">--</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Total Parents</p>
                        <p className="font-semibold">--</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Curriculum</p>
                        <p className="font-semibold">--</p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeSchool(school.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                    >
                      Remove School
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard