// =============================================================================
// EXERCÍCIOS - Exports
// =============================================================================

// Exercise Service
export {
  // Types
  type ExerciseQuestion,
  type ExerciseSet,
  type Exercise,
  type ExerciseWithAttempts,
  type ExerciseSubmission,
  type ExerciseBonus,
  type ExerciseStats,
  type StudentExerciseStats,
  // Exercise Questions (Banco de Questões)
  getExerciseQuestions,
  getExerciseQuestionsForDisciplinaPool,
  getExerciseQuestionBank,
  getExerciseQuestionsForAttempt,
  getExerciseAllowedStudentIds,
  replaceExerciseAllowedStudents,
  getExerciseAllowedStudentsForExercises,
  getExerciseSetAllowedStudentIds,
  replaceExerciseSetAllowedStudents,
  getExerciseSetAllowedStudentsForSets,
  normalizeExerciseSetTurmaPayload,
  type ExerciseAllowedStudentRow,
  type ExerciseSetAllowedStudentRow,
  type ReplaceExerciseAllowedStudentsResult,
  type ReplaceExerciseSetAllowedStudentsResult,
  getExerciseQuestionById,
  createExerciseQuestion,
  updateExerciseQuestion,
  deleteExerciseQuestion,
  // Exercise Sets (Conjuntos)
  resolveExerciseSetTurmaIds,
  exerciseSetMatchesStudentTurmas,
  getExerciseSets,
  getExerciseSetById,
  createExerciseSet,
  updateExerciseSet,
  deleteExerciseSet,
  // Exercises
  getExercises,
  getExerciseById,
  getExerciseWithQuestions,
  createExercise,
  updateExercise,
  deleteExercise,
  addQuestionToExercise,
  removeQuestionFromExercise,
  updateExerciseQuestions,
  // Submissions
  getExerciseSubmissions,
  getStudentExerciseAttempts,
  getCompletedAttempts,
  getInProgressAttempt,
  getAllInProgressAttempts,
  calculateTimeRemaining,
  startExerciseAttempt,
  submitExerciseAttempt,
  // Bonuses
  getStudentBonuses,
  grantBonus,
  checkAndGrantBonus,
  // Student View
  getAvailableExercisesForStudent,
  // Statistics
  getExerciseStatistics,
  getStudentExerciseStatistics
} from './services/exerciseService';

// Practical Grade Service
export {
  // Types
  type PracticalGrade,
  type StudentGradeSummary,
  // CRUD
  getPracticalGrades,
  getPracticalGrade,
  upsertPracticalGrade,
  deletePracticalGrade,
  batchUpsertPracticalGrades,
  // Cálculo de Média
  calculateStudentGrade,
  filterManualProvaGradesForDisciplina,
  pickManualProvaScoreFromLoadedGrades,
  mergeStudentGradeSummaryWithManualProva,
  // Relatórios
  getClassGrades,
  getStudentAllGrades
} from './services/practicalGradeService';
