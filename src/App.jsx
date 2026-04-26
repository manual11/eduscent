import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import SchoolSignup from './pages/SchoolSignup'
import SchoolDashboard from './pages/SchoolDashboard'

function App() {
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function checkUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        // Check if superadmin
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
          // Check if they have a school_admin record
          const { data: adminData } = await supabase
            .from('school_admins')
            .select('id, status')
            .eq('user_id', user.id)
            .maybeSingle()
          
          if (adminData) {
            setRole('school_admin')
          }
        }
      }
      setLoading(false)
    }
    checkUser()
  }, [])

  if (loading) {
    return <div className="p-8 text-center">Loading...</div>
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SchoolSignup />} />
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
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App