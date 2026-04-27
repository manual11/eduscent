const SESSION_KEY = 'eduscent_student'

export function setStudentSession(student) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(student))
}

export function getStudentSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearStudentSession() {
  sessionStorage.removeItem(SESSION_KEY)
}

export function isStudentLoggedIn() {
  return !!getStudentSession()
}
