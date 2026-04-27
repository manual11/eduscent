import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import SchoolSignup from './pages/SchoolSignup'
import SchoolDashboard from './pages/SchoolDashboard'
import TeacherSignup from './pages/TeacherSignup'
import TeacherDashboard from './pages/TeacherDashboard'
import StudentLogin from './pages/StudentLogin'
import StudentDashboard from './pages/StudentDashboard'
import { isStudentLoggedIn } from './lib/studentAuth'

function App() {
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function checkUser() {
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        // 1. Check user_roles table first (superadmin / school_admin)
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle()

        if (roleData?.role === 'superadmin') {
          setRole('superadmin')
        } else if (roleData?.role === 'school_admin') {
          setRole('school_admin')
        } else {
          // 2. Check school_admins table
          const { data: adminData } = await supabase
            .from('school_admins')
            .select('id, status')
            .eq('user_id', user.id)
            .maybeSingle()

          if (adminData) {
            setRole('school_admin')
          } else {
            // 3. Check teachers table (approved only)
            const { data: teacherData } = await supabase
              .from('teachers')
              .select('id, status')
              .eq('user_id', user.id)
              .eq('status', 'approved')
              .maybeSingle()

            if (teacherData) {
              setRole('teacher')
            }
          }
        }
      }

      setLoading(false)
    }
    checkUser()
  }, [])

  if (loading) {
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
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SchoolSignup />} />
      <Route path="/teacher-signup" element={<TeacherSignup />} />
      <Route path="/student-login" element={<StudentLogin />} />

      {/* Protected: /student-dashboard — sessionStorage based */}
      <Route
        path="/student-dashboard"
        element={isStudentLoggedIn() ? <StudentDashboard /> : <Navigate to="/student-login" replace />}
      />

      {/* Protected: /dashboard — role-based */}
      <Route
        path="/dashboard"
        element={
          role === 'superadmin'
            ? <Dashboard />
            : role === 'school_admin'
            ? <SchoolDashboard />
            : <Navigate to="/login" replace />
        }
      />

      {/* Protected: /teacher-dashboard */}
      <Route
        path="/teacher-dashboard"
        element={
          role === 'teacher'
            ? <TeacherDashboard />
            : <Navigate to="/login" replace />
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App
