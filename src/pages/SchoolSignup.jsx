import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import { GraduationCap, CheckCircle, XCircle } from 'lucide-react'

const inputCls = 'w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors'

function SchoolSignup() {
  const [formData, setFormData] = useState({
    schoolName: '',
    adminName: '',
    email: '',
    password: '',
    schoolLevel: 'primary',
    schoolLocation: '',
    contactPhone: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  function set(field) {
    return (e) => setFormData(prev => ({ ...prev, [field]: e.target.value }))
  }

  async function handleSignup(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    // 1. Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: formData.email,
      password: formData.password,
    })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    // 2. Insert into school_admins as pending
    const { error: dbError } = await supabase.from('school_admins').insert([{
      user_id: authData.user.id,
      school_name: formData.schoolName,
      school_level: formData.schoolLevel,
      school_location: formData.schoolLocation,
      contact_email: formData.email,
      contact_phone: formData.contactPhone,
      status: 'pending',
    }])

    if (dbError) {
      setError(dbError.message)
    } else {
      setSuccess(true)
    }
    setLoading(false)
  }

  // ── Success screen ──────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm p-10 w-full max-w-md text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Registration Submitted!</h2>
          <p className="text-gray-500 text-sm leading-relaxed mb-2">
            Your school registration has been submitted for approval.
          </p>
          <p className="text-indigo-600 text-sm font-medium mb-6">{formData.schoolName}</p>
          <p className="text-gray-400 text-xs mb-6">
            You will be notified once the Super Admin approves your school.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Go to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="w-full max-w-md mx-auto">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-600 rounded-xl mb-4">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Register Your School</h1>
          <p className="text-gray-500 text-sm mt-1">Join Eduscent — pending super admin approval</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-5 flex items-start gap-2">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                School Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.schoolName}
                onChange={set('schoolName')}
                className={inputCls}
                placeholder="e.g. Greenfield Primary School"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Your Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.adminName}
                onChange={set('adminName')}
                className={inputCls}
                placeholder="e.g. John Kamau"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">School Level</label>
              <select
                value={formData.schoolLevel}
                onChange={set('schoolLevel')}
                className={inputCls}
              >
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="both">Both Primary &amp; Secondary</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                School Location <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.schoolLocation}
                onChange={set('schoolLocation')}
                className={inputCls}
                placeholder="City, County"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
              <input
                type="tel"
                value={formData.contactPhone}
                onChange={set('contactPhone')}
                className={inputCls}
                placeholder="+254 7XX XXX XXX"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={set('email')}
                className={inputCls}
                placeholder="admin@yourschool.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={set('password')}
                className={inputCls}
                placeholder="Min 6 characters"
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 mt-2"
            >
              {loading ? 'Submitting...' : 'Register School'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Already registered?{' '}
            <Link to="/login" className="text-indigo-600 hover:text-indigo-800 font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default SchoolSignup
