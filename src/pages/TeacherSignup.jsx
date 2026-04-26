import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { GraduationCap, CheckCircle, XCircle, Loader, School } from 'lucide-react'

const inputCls = 'w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors'

function TeacherSignup() {
  const [formData, setFormData] = useState({
    fullName: '',
    schoolCode: '',
    email: '',
    password: '',
    subjectAssigned: '',
    classAssigned: '',
  })

  // School code live-check state
  const [codeStatus, setCodeStatus] = useState('idle') // 'idle' | 'checking' | 'found' | 'not_found'
  const [foundSchool, setFoundSchool] = useState(null)  // { id, school_name, school_level, school_location }
  const [lookupError, setLookupError] = useState(null)  // null | 'rls' | 'network'
  const debounceRef = useRef(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  function set(field) {
    return (e) => setFormData(prev => ({ ...prev, [field]: e.target.value }))
  }

  // ── Live school code detection ──────────────────────────────────────────────
  function handleCodeChange(e) {
    const raw = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
    setFormData(prev => ({ ...prev, schoolCode: raw }))
    setFoundSchool(null)
    setLookupError(null)

    // Clear previous debounce
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (raw.length < 4) {
      setCodeStatus('idle')
      return
    }

    setCodeStatus('checking')

    debounceRef.current = setTimeout(async () => {
      try {
        const { data, error } = await supabase
          .from('schools')
          .select('id, school_name, school_level, school_location')
          .eq('school_code', raw)
          .maybeSingle()

        if (error) {
          // RLS or network error — surface it so it's diagnosable
          console.error('School code lookup error:', error)
          setCodeStatus('not_found')
          setFoundSchool(null)
          // Store the actual error for display
          setLookupError(error.code === 'PGRST301' || error.message?.includes('permission')
            ? 'rls'
            : 'network')
          return
        }

        if (!data) {
          setCodeStatus('not_found')
          setFoundSchool(null)
          setLookupError(null)
        } else {
          setCodeStatus('found')
          setFoundSchool(data)
          setLookupError(null)
        }
      } catch {
        setCodeStatus('not_found')
        setFoundSchool(null)
        setLookupError('network')
      }
    }, 500) // 500ms debounce
  }

  // Cleanup debounce on unmount
  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current) }, [])

  // ── Submit ──────────────────────────────────────────────────────────────────
  async function handleSignup(e) {
    e.preventDefault()
    setError('')

    if (codeStatus !== 'found' || !foundSchool) {
      setError('Please enter a valid school code before submitting.')
      return
    }

    setLoading(true)
    try {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      })

      if (authError) {
        setError(authError.message)
        setLoading(false)
        return
      }

      // Insert into teachers as pending
      // Note: 'email' column must exist in the teachers table.
      // Run supabase_add_teacher_email.sql if you get a schema cache error.
      const { error: dbError } = await supabase.from('teachers').insert([{
        user_id: authData.user.id,
        school_id: foundSchool.id,
        full_name: formData.fullName,
        email: formData.email,
        subject_assigned: formData.subjectAssigned || null,
        class_assigned: formData.classAssigned || null,
        status: 'pending',
      }])

      // If email column doesn't exist yet, retry without it
      if (dbError?.message?.includes("'email'")) {
        const { error: retryError } = await supabase.from('teachers').insert([{
          user_id: authData.user.id,
          school_id: foundSchool.id,
          full_name: formData.fullName,
          subject_assigned: formData.subjectAssigned || null,
          class_assigned: formData.classAssigned || null,
          status: 'pending',
        }])
        if (retryError) {
          setError(retryError.message)
          setLoading(false)
          return
        }
        setSuccess(true)
        return
      }

      if (dbError) {
        setError(dbError.message)
        setLoading(false)
        return
      }

      setSuccess(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // ── Success screen ──────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm p-10 w-full max-w-md text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Application Submitted!</h2>
          <p className="text-gray-500 text-sm leading-relaxed mb-2">
            Your application has been submitted to the school admin for approval.
          </p>
          {foundSchool && (
            <p className="text-indigo-600 text-sm font-medium mb-6">{foundSchool.school_name}</p>
          )}
          <p className="text-gray-400 text-xs mb-6">
            You will be able to log in once your account is approved.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Back to Login
          </Link>
        </div>
      </div>
    )
  }

  // ── Code field border/ring color ────────────────────────────────────────────
  const codeBorderCls = {
    idle:      'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500',
    checking:  'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500',
    found:     'border-emerald-400 ring-2 ring-emerald-200 focus:ring-emerald-400 focus:border-emerald-400',
    not_found: 'border-red-400 ring-2 ring-red-100 focus:ring-red-400 focus:border-red-400',
  }[codeStatus]

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-600 rounded-xl mb-4">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Teacher Registration</h1>
          <p className="text-gray-500 text-sm mt-1">Apply to join your school on Eduscent</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-5 flex items-start gap-2">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          <form onSubmit={handleSignup} className="space-y-4">

            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={set('fullName')}
                className={`${inputCls} border-gray-300`}
                placeholder="e.g. Jane Wanjiku"
                required
              />
            </div>

            {/* School Code — live detection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                School Code <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.schoolCode}
                  onChange={handleCodeChange}
                  className={`${inputCls} font-mono uppercase pr-10 ${codeBorderCls}`}
                  placeholder="e.g. ABC1234"
                  maxLength={10}
                  required
                />
                {/* Status icon inside input */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {codeStatus === 'checking' && (
                    <Loader className="w-4 h-4 text-gray-400 animate-spin" />
                  )}
                  {codeStatus === 'found' && (
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                  )}
                  {codeStatus === 'not_found' && (
                    <XCircle className="w-4 h-4 text-red-500" />
                  )}
                </div>
              </div>

              {/* Feedback below the input */}
              {codeStatus === 'found' && foundSchool && (
                <div className="mt-2 flex items-center gap-2.5 px-3 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <div className="p-1.5 bg-emerald-100 rounded-lg shrink-0">
                    <School className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-emerald-800 truncate">{foundSchool.school_name}</p>
                    <p className="text-xs text-emerald-600 capitalize">
                      {foundSchool.school_level}{foundSchool.school_location ? ` · ${foundSchool.school_location}` : ''}
                    </p>
                  </div>
                  <span className="ml-auto shrink-0 text-xs font-medium text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">
                    Verified ✓
                  </span>
                </div>
              )}

              {codeStatus === 'not_found' && formData.schoolCode.length >= 4 && (
                <div className="mt-2 flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg">
                  <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    {lookupError === 'rls' ? (
                      <>
                        <p className="text-sm font-medium text-red-700">Permission error</p>
                        <p className="text-xs text-red-500 mt-0.5">
                          The database is blocking public lookups. Ask your admin to run the RLS fix in Supabase.
                        </p>
                      </>
                    ) : lookupError === 'network' ? (
                      <>
                        <p className="text-sm font-medium text-red-700">Connection error</p>
                        <p className="text-xs text-red-500 mt-0.5">Could not reach the server. Check your connection and try again.</p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-red-700">School not found</p>
                        <p className="text-xs text-red-500">
                          No school with code <span className="font-mono font-bold">{formData.schoolCode}</span> exists. Check with your admin.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              {codeStatus === 'idle' && (
                <p className="text-xs text-gray-400 mt-1">Get this code from your school admin</p>
              )}
            </div>

            {/* Subject */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject (optional)</label>
              <input
                type="text"
                value={formData.subjectAssigned}
                onChange={set('subjectAssigned')}
                className={`${inputCls} border-gray-300`}
                placeholder="e.g. Mathematics"
              />
            </div>

            {/* Class */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Class Assigned (optional)</label>
              <input
                type="text"
                value={formData.classAssigned}
                onChange={set('classAssigned')}
                className={`${inputCls} border-gray-300`}
                placeholder="e.g. Grade 5 A"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={set('email')}
                className={`${inputCls} border-gray-300`}
                placeholder="you@example.com"
                required
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={set('password')}
                className={`${inputCls} border-gray-300`}
                placeholder="Min 6 characters"
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading || codeStatus !== 'found'}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? 'Submitting...' : 'Submit for Approval'}
            </button>

            {codeStatus !== 'found' && formData.schoolCode.length > 0 && (
              <p className="text-center text-xs text-gray-400">
                Verify your school code to enable submission
              </p>
            )}
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Already approved?{' '}
            <Link to="/login" className="text-indigo-600 hover:text-indigo-800 font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default TeacherSignup
