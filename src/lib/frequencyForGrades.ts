import { isLessonCancelled } from './lessonCancelled';
import { eventMatchesStudentEnrollments } from './supabaseService';
import type {
  AttendanceItem,
  DisciplinaItem,
  EventItem,
  StudentEnrollment,
  StudentItem,
} from './supabaseService';

export function attendanceBelongsToStudent(att: AttendanceItem, student: StudentItem): boolean {
  const ids = [student.id, student.user_id].filter(Boolean) as string[];
  return ids.some((id) => att.student_id === id || att.user_id === id);
}

function presentFromAttendanceStatus(status?: string | null): boolean | undefined {
  if (!status) return undefined;
  if (status === 'presente' || status === 'atrasado' || status === 'justificado') return true;
  if (status === 'ausente' || status === 'falta') return false;
  return undefined;
}

function studentAttendanceByEventId(
  student: StudentItem,
  attendanceAll: AttendanceItem[]
): Map<string, AttendanceItem> {
  const map = new Map<string, AttendanceItem>();
  for (const att of attendanceAll) {
    if (!att.event_id || !attendanceBelongsToStudent(att, student)) continue;
    map.set(att.event_id, att);
  }
  return map;
}

/** Percentual de frequência (presenças / presenças+faltas lançadas), alinhado ao portal do aluno. */
export function freqPctForDiscipline(
  student: StudentItem,
  disciplina: DisciplinaItem,
  events: EventItem[],
  attendanceAll: AttendanceItem[],
  enrollments: StudentEnrollment[],
  enrolledTurmaIds: Set<string>,
  enrolledCourseIds: string[]
): number {
  const eventInScope = (ev: EventItem) => {
    if (enrollments.length > 0) return eventMatchesStudentEnrollments(ev, enrollments);
    if (enrolledTurmaIds.size > 0) return enrolledTurmaIds.has(ev.turma_id || '');
    return enrolledCourseIds.includes(ev.course_id || '');
  };

  const list = events.filter(
    (e) =>
      e.disciplina_id === disciplina.id &&
      !isLessonCancelled(e) &&
      eventInScope(e)
  );

  const byEventId = studentAttendanceByEventId(student, attendanceAll);
  const sid = student.id;
  const uid = student.user_id;
  let present = 0;
  let absent = 0;

  for (const ev of list) {
    const attRecord = byEventId.get(ev.id);
    let presentVal: boolean | undefined;
    if (attRecord) {
      presentVal = presentFromAttendanceStatus(attRecord.status);
    } else {
      const legacy = (ev.attendance_list || []).find(
        (a: { studentId?: string }) => a.studentId === sid || (uid && a.studentId === uid)
      );
      if (legacy) presentVal = legacy.present;
    }
    if (presentVal === true) present++;
    else if (presentVal === false) absent++;
  }

  const t = present + absent;
  return t > 0 ? Math.round((present / t) * 100) : 100;
}
