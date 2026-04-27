import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { setStudentSession } from '../lib/studentAuth'
import { GraduationCap, ChevronRight, Eye, EyeOff } from 'lucide-react'

const inputCls = 'w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors bg-white'

function StepIndicator({ current }) {
  const steps = ['School', 'UPI', 'PIN']
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {steps.map((label, i) => {
        const idx = i + 1
        const done = idx < current
        const active = idx === current
        return (
          <div key={label} className="flex items-center gap-2">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-all ${
              done   ? 'bg-emerald-500 text-white' :
              active ? 'bg-indigo-600 text-white ring-4 ring-indigo-100' :
                       'bg-gray-100 text-gray-400'
            }`}>
              {done ? '✓' : idx}
            </div>
            <span className={`text-xs font-medium hidden sm:block ${active ? 'text-indigo-600' : done ? 'text-emerald-600' : 'text-gray-400'}`}>
              {label}
            </span>
            {i < steps.length - 1 && (
              <ChevronRight className={`w-3.5 h-3.5 mx-1 ${done ? 'text-emerald-400' : 'text-gray-300'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function StudentLogin() {
  const [step, setStep]           = useState(1)
  const [schoolCode, setSchoolCode] = useState('')
  const [school, setSchool]       = useState(null)
  const [upi, setUpi]             = useState('')
  const [student, setStudent]     = useState(null)
  const [pin, setPin]             = useState('')
  const [showPin, setShowPin]     = useState(false)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')

  // ── Step 1: Validate school code ─────────────────────────────────────────
  async function handleSchoolCode(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    const { data, error: err } = await supabase
      .from('schools')
      .select('id, school_name, school_level, school_location')
      .eq('school_code', schoolCode.trim().toUpperCase())
      .maybeSingle()
    setLoading(false)
    if (err || !data) { setError('School not found. Check the code and try again.'); return }
    setSchool(data)
    setStep(2)
  }

  // ── Step 2: Validate UPI ─────────────────────────────────────────────────
  async function handleUpi(e) {
    e.preventDefault()
    setError(''); setLoading(true)

    // First pass: find student by UPI only (no school filter) to diagnose issues
    const { data: anyStudent, error: anyErr } = await supabase
      .from('students')
      .select('id, upi, school_id')
      .eq('upi', upi.trim())
      .maybeSingle()

    console.log('[StudentLogin] UPI scan (no school filter):', anyStudent, anyErr)
    console.log('[StudentLogin] school.id from step 1:', school.id, '| type:', typeof school.id)

    if (anyStudent) {
      console.log('[StudentLogin] student.school_id:', anyStudent.school_id, '| type:', typeof anyStudent.school_id)
    }

    // Second pass: with school filter
    const { data, error: err } = await supabase
      .from('students')
      .select('id, surname, first_name, middle_name, grade_level, adm_no')
      .eq('upi', upi.trim())
      .eq('school_id', school.id)
      .maybeSingle()

    console.log('[StudentLogin] UPI scan (with school filter):', data, err)
    setLoading(false)

    if (err) {
      if (err.code === 'PGRST301' || err.message?.toLowerCase().includes('permission')) {
        setError('Database permission error. Ask your school admin to run the student login RLS fix.')
      } else {
        setError(`Error: ${err.message}`)
      }
      return
    }

    if (!data) {
      if (anyErr) {
        setError('Could not reach the database. Check your connection.')
      } else if (!anyStudent) {
        setError('UPI not found. Please check the number and try again.')
      } else {
        // Student exists but school_id doesn't match — type mismatch likely
        setError(`School mismatch. Found student in school ID ${anyStudent.school_id}, but your school code resolved to ID ${school.id}. Contact your admin.`)
      }
      return
    }

    setStudent(data)
    setStep(3)
  }

  // ── Step 3: Validate PIN ─────────────────────────────────────────────────
  async function handlePin(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    const { data, error: err } = await supabase
      .from('student_access')
      .select('id, access_pin, pin_changed')
      .eq('student_id', student.id)
      .maybeSingle()
    setLoading(false)

    if (err || !data) { setError('No login access found. Contact your school admin.'); return }
    if (data.access_pin !== pin.trim()) { setError('Incorrect PIN. Please try again.'); return }

    // Store session and redirect
    setStudentSession({
      id: student.id,
      surname: student.surname,
      first_name: student.first_name,
      middle_name: student.middle_name,
      grade_level: student.grade_level,
      adm_no: student.adm_no,
      upi: upi.trim(),
      school_id: school.id,
      school_name: school.school_name,
      pin_changed: data.pin_changed,
      access_id: data.id,
    })
    window.location.href = '/student-dashboard'
  }

  const studentName = student ? `${student.first_name} ${student.surname}` : ''

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-violet-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-indigo-600 rounded-2xl mb-4 shadow-lg">
            <GraduationCap className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Student Login</h1>
          <p className="text-gray-500 text-sm mt-1">Sign in to your Eduscent account</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <StepIndicator current={step} />

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm mb-5">
              {error}
            </div>
          )}

          {/* ── Step 1 ── */}
          {step === 1 && (
            <form onSubmit={handleSchoolCode} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">School Code</label>
                <input
                  type="text"
                  value={schoolCode}
                  onChange={e => { setSchoolCode(e.target.value.toUpperCase()); setError('') }}
                  className={`${inputCls} font-mono tracking-widest text-center text-lg`}
                  placeholder="e.g. ABC1234"
                  maxLength={10}
                  autoFocus
                  required
                />
                <p className="text-xs text-gray-400 mt-2 text-center">Ask your teacher or school admin for this code</p>
              </div>
              <button
                type="submit"
                disabled={loading || !schoolCode.trim()}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {loading ? 'Checking...' : 'Next →'}
              </button>
            </form>
          )}

          {/* ── Step 2 ── */}
          {step === 2 && (
            <form onSubmit={handleUpi} className="space-y-4">
              <div className="flex items-center gap-2 p-3 bg-indigo-50 rounded-xl mb-2">
                <GraduationCap className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="text-sm font-medium text-indigo-700">{school?.school_name}</span>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Your UPI Number</label>
                <input
                  type="text"
                  value={upi}
                  onChange={e => { setUpi(e.target.value); setError('') }}
                  className={`${inputCls} font-mono tracking-wider text-center text-lg`}
                  placeholder="Enter your UPI"
                  autoFocus
                  required
                />
                <p className="text-xs text-gray-400 mt-2 text-center">Your UPI is on your student ID card</p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setStep(1); setError('') }}
                  className="px-4 py-3 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl text-sm font-medium transition-colors"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={loading || !upi.trim()}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  {loading ? 'Checking...' : 'Next →'}
                </button>
              </div>
            </form>
          )}

          {/* ── Step 3 ── */}
          {step === 3 && (
            <form onSubmit={handlePin} className="space-y-4">
              <div className="text-center py-2">
                <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center mx-auto mb-3 text-2xl font-bold text-indigo-600">
                  {student?.first_name?.[0]?.toUpperCase()}
                </div>
                <p className="text-base font-semibold text-gray-900">Welcome back, {studentName}! 👋</p>
                <p className="text-xs text-gray-500 mt-0.5">{school?.school_name} · {student?.grade_level}</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Enter your PIN</label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={pin}
                    onChange={e => { setPin(e.target.value); setError('') }}
                    className={`${inputCls} font-mono tracking-widest text-center text-2xl pr-12`}
                    placeholder="••••••"
                    maxLength={6}
                    autoFocus
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setStep(2); setPin(''); setError('') }}
                  className="px-4 py-3 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl text-sm font-medium transition-colors"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={loading || pin.length < 4}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </div>
            </form>
          )}

          <p className="text-center text-xs text-gray-400 mt-6">
            Are you a teacher or admin?{' '}
            <Link to="/login" className="text-indigo-600 hover:text-indigo-800 font-medium">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
