import { supabase } from '../../lib/supabase'

// ── Event logger ──────────────────────────────────────────────────────────────
// Call this after every major action throughout the app.
export async function logEvent(userId, role, eventType, metadata = {}) {
  try {
    await supabase.from('events').insert([{
      user_id: userId,
      role,
      event_type: eventType,
      metadata,
      created_at: new Date().toISOString(),
    }])
  } catch (e) {
    // Non-blocking — never let logging break the UI
    console.warn('Eduman logEvent failed:', e.message)
  }
}

// ── Rule engine ───────────────────────────────────────────────────────────────
// Returns up to 3 prioritised suggestions for the given school admin.
// All queries are lightweight counts — designed to run in <200ms.
export async function getSuggestions(schoolId) {
  if (!schoolId) return []

  try {
    // Fetch all counts in parallel
    const [
      { count: studentCount },
      { count: teacherCount },
      { count: classCount },
      { count: subjectCount },
      { data: unassignedTeachers },
      { data: unassignedClasses },
      { count: recentMessages },
    ] = await Promise.all([
      supabase.from('students').select('*', { count: 'exact', head: true }).eq('school_id', schoolId),
      supabase.from('teachers').select('*', { count: 'exact', head: true }).eq('school_id', schoolId).eq('status', 'approved'),
      supabase.from('classes').select('*', { count: 'exact', head: true }).eq('school_id', schoolId),
      supabase.from('subjects').select('*', { count: 'exact', head: true }).eq('school_id', schoolId),
      supabase.from('teachers').select('id, subject_assigned').eq('school_id', schoolId).eq('status', 'approved').is('subject_assigned', null),
      supabase.from('classes').select('id').eq('school_id', schoolId).is('teacher_id', null),
      supabase.from('events')
        .select('*', { count: 'exact', head: true })
        .eq('metadata->>school_id', String(schoolId))
        .eq('event_type', 'message_sent')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
    ])

    const suggestions = []

    // RULE 1 — Critical: no students
    if ((studentCount || 0) < 10) {
      suggestions.push({
        id: 'no_students',
        priority: 1,
        level: 'critical',
        message: (studentCount || 0) === 0
          ? 'No students have been added yet. Upload your student list to get started.'
          : `Only ${studentCount} student${studentCount === 1 ? '' : 's'} enrolled. Upload more to reach full capacity.`,
        action_label: 'Add Students',
        action_tab: 'students',
      })
    }

    // RULE 2 — Critical: no classes
    if ((classCount || 0) === 0) {
      suggestions.push({
        id: 'no_classes',
        priority: 1,
        level: 'critical',
        message: 'No classes have been created. Set up your class structure to organise students.',
        action_label: 'Create Classes',
        action_tab: 'classes',
      })
    }

    // RULE 3 — Important: no approved teachers
    if ((teacherCount || 0) === 0) {
      suggestions.push({
        id: 'no_teachers',
        priority: 2,
        level: 'important',
        message: 'No teachers have been approved yet. Review pending teacher applications.',
        action_label: 'Review Teachers',
        action_tab: 'teachers',
      })
    }

    // RULE 4 — Important: no subjects
    if ((subjectCount || 0) === 0) {
      suggestions.push({
        id: 'no_subjects',
        priority: 2,
        level: 'important',
        message: 'No subjects added. Generate subjects from your curriculum to assign to teachers.',
        action_label: 'Add Subjects',
        action_tab: 'subjects',
      })
    }

    // RULE 5 — Optional: teachers without subjects
    if (unassignedTeachers?.length > 0) {
      suggestions.push({
        id: 'unassigned_subjects',
        priority: 3,
        level: 'optional',
        message: `${unassignedTeachers.length} teacher${unassignedTeachers.length === 1 ? ' has' : 's have'} no subject assigned.`,
        action_label: 'Assign Subjects',
        action_tab: 'teachers',
      })
    }

    // RULE 6 — Optional: classes without teachers
    if (unassignedClasses?.length > 0) {
      suggestions.push({
        id: 'unassigned_classes',
        priority: 3,
        level: 'optional',
        message: `${unassignedClasses.length} class${unassignedClasses.length === 1 ? ' has' : 'es have'} no teacher assigned.`,
        action_label: 'Assign Teachers',
        action_tab: 'classes',
      })
    }

    // RULE 7 — Optional: no messages in 7 days
    if ((recentMessages || 0) === 0 && (teacherCount || 0) > 0) {
      suggestions.push({
        id: 'no_messages',
        priority: 3,
        level: 'optional',
        message: 'No messages sent in the last 7 days. Keep your staff and parents informed.',
        action_label: 'Send a Message',
        action_tab: 'messages',
      })
    }

    // Sort by priority, return top 3
    return suggestions
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 3)

  } catch (e) {
    console.warn('Eduman getSuggestions failed:', e.message)
    return []
  }
}
