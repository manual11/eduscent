import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { GraduationCap } from 'lucide-react'

const inputCls = 'w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })

    if (signInError) {
      setError(signInError.message)
      setLoading(false)
      return
    }

    const user = data.user

    // Determine where to redirect based on role
    // 1. Check user_roles
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()

    if (roleData?.role === 'superadmin' || roleData?.role === 'school_admin') {
      window.location.href = '/dashboard'
      return
    }

    // 2. Check school_admins
    const { data: adminData } = await supabase
      .from('school_admins')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle()

    if (adminData) {
      window.location.href = '/dashboard'
      return
    }

    // 3. Check teachers (approved)
    const { data: teacherData } = await supabase
      .from('teachers')
      .select('id, status')
      .eq('user_id', user.id)
      .maybeSingle()

    if (teacherData?.status === 'approved') {
      window.location.href = '/teacher-dashboard'
      return
    }

    if (teacherData?.status === 'pending') {
      setError('Your teacher account is pending approval by your school admin.')
      await supabase.auth.signOut()
      setLoading(false)
      return
    }

    if (teacherData?.status === 'rejected') {
      setError('Your teacher application was not approved. Please contact your school admin.')
      await supabase.auth.signOut()
      setLoading(false)
      return
    }

    // No role found
    setError('No account found. Please register first.')
    await supabase.auth.signOut()
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-600 rounded-xl mb-4">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome to Eduscent</h1>
          <p className="text-gray-500 text-sm mt-1">Sign in to your account</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className={inputCls}
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className={inputCls}
                placeholder="••••••••"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 mt-1"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-gray-100 space-y-2 text-center text-sm text-gray-500">
            <p>
              Are you a school?{' '}
              <Link to="/signup" className="text-indigo-600 hover:text-indigo-800 font-medium">
                Register your school
              </Link>
            </p>
            <p>
              Are you a teacher?{' '}
              <Link to="/teacher-signup" className="text-indigo-600 hover:text-indigo-800 font-medium">
                Apply to join your school
              </Link>
            </p>
            <div className="pt-3">
              <Link
                to="/student-login"
                className="inline-flex items-center justify-center w-full py-2.5 border border-indigo-200 text-indigo-600 hover:bg-indigo-50 rounded-lg text-sm font-medium transition-colors"
              >
                🎒 Student Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
