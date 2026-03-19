import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { 
  getTeachers, upsertTeacher, getDisciplinas, getCourses,
  type TeacherItem, type DisciplinaItem, type CourseItem 
} from '../lib/supabaseService';

/** Mapa user_id ou email -> last_login (ISO string ou '') para exibir último acesso do professor */
function useLastLoginMap(teachers: TeacherItem[]) {
  const [lastLoginMap, setLastLoginMap] = useState<Record<string, string>>({});
  useEffect(() => {
    if (teachers.length === 0) return;
    const load = async () => {
      const { data } = await supabase.from('users').select('id, email, last_login');
      const map: Record<string, string> = {};
      for (const u of data || []) {
        const id = (u as { id: string }).id;
        const email = ((u as { email?: string }).email || '').toLowerCase().trim();
        const last = (u as { last_login?: string }).last_login;
        if (id) map[id] = last ? new Date(last).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', hour12: false }) : '';
        if (email) map[email] = last ? new Date(last).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', hour12: false }) : '';
      }
      setLastLoginMap(map);
    };
    load();
  }, [teachers.length]);
  return lastLoginMap;
}

export default function TeacherDisciplinePage() {
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherItem | null>(null);
  const [selectedDisciplinas, setSelectedDisciplinas] = useState<string[]>([]);
  const [filterCourseId, setFilterCourseId] = useState<string>('');
  const [filterTeacherCourse, setFilterTeacherCourse] = useState<string>('');
  const [filterTeacherDisciplina, setFilterTeacherDisciplina] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');
  const lastLoginMap = useLastLoginMap(teachers);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [teachersData, disciplinasData, coursesData] = await Promise.all([
      getTeachers(),
      getDisciplinas(),
      getCourses()
    ]);
    setTeachers(teachersData);
    setDisciplinas(disciplinasData);
    setCourses(coursesData || []);
    setLoading(false);
  };

  /** Um clique seleciona; outro clique no mesmo card desmarca. */
  const handleSelectTeacher = (teacher: TeacherItem) => {
    if (selectedTeacher?.id === teacher.id) {
      setSelectedTeacher(null);
      setSelectedDisciplinas([]);
      return;
    }
    setSelectedTeacher(teacher);
    setSelectedDisciplinas(teacher.specialties || []);
    setIsEditing(false);
  };

  const handleSaveDisciplinas = async () => {
    if (!selectedTeacher) return;

    try {
      const updatedTeacher: Partial<TeacherItem> = {
        ...selectedTeacher,
        specialties: selectedDisciplinas,
        meet_link: selectedTeacher.meet_link ?? undefined,
        valor_aula_presencial: selectedTeacher.valor_aula_presencial ?? undefined,
        valor_aula_online: selectedTeacher.valor_aula_online ?? undefined,
        valor_aula_hibrido: selectedTeacher.valor_aula_hibrido ?? undefined,
      };

      const res = await upsertTeacher(updatedTeacher);
      if (res.error) {
        alert('Erro ao atualizar disciplinas: ' + res.error.message);
        return;
      }
      setIsEditing(false);
      await loadData();
      
      // Atualizar o professor selecionado
      const updated = { ...selectedTeacher, specialties: selectedDisciplinas, valor_aula_presencial: selectedTeacher.valor_aula_presencial, valor_aula_online: selectedTeacher.valor_aula_online, valor_aula_hibrido: selectedTeacher.valor_aula_hibrido };
      setSelectedTeacher(updated as TeacherItem);
      
      alert('Disciplinas atualizadas com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar disciplinas do professor:', error);
      alert('Erro ao atualizar disciplinas do professor');
    }
  };

  const handleDisciplinaToggle = (disciplinaId: string) => {
    setSelectedDisciplinas(prev => {
      if (prev.includes(disciplinaId)) {
        return prev.filter(id => id !== disciplinaId);
      } else {
        return [...prev, disciplinaId];
      }
    });
  };

  const getDisciplinaName = (disciplinaId: string): string => {
    const disciplina = disciplinas.find(d => d.id === disciplinaId);
    return disciplina?.name || 'Disciplina não encontrada';
  };

  const getCourseName = (courseId: string): string => {
    return courses.find(c => c.id === courseId)?.name ?? '';
  };

  /** Disciplinas filtradas pelo curso selecionado (para vincular ao professor) */
  const disciplinasByCourse = useMemo(() => {
    if (!filterCourseId) return disciplinas;
    return disciplinas.filter(d => d.course_id === filterCourseId);
  }, [disciplinas, filterCourseId]);

  /** Último acesso do professor (busca por user_id ou email na tabela users). */
  const getTeacherLastLogin = (t: TeacherItem): string => {
    const byId = t.user_id && lastLoginMap[t.user_id];
    if (byId) return byId;
    const byEmail = (t.email || '').toLowerCase().trim() && lastLoginMap[(t.email || '').toLowerCase().trim()];
    return byEmail || 'Nunca';
  };

  /**
   * Exportar: se houver professor marcado (selecionado), exporta só ele; senão exporta todos os filtrados.
   * Uma disciplina por linha. Inclui coluna Último acesso.
   */
  const exportProfessoresDisciplinasCSV = () => {
    const listToExport = selectedTeacher ? [selectedTeacher] : filteredTeachers;

    const BOM = '\uFEFF';
    const headers = ['Nome', 'Email', 'Status', 'Link aula online', 'Último acesso', 'Curso', 'Disciplina'];
    const rows: string[][] = [];
    for (const t of listToExport) {
      const lastLogin = getTeacherLastLogin(t);
      const specialtyIds = t.specialties || [];
      if (specialtyIds.length === 0) {
        rows.push([t.name || '', t.email || '', t.status || '', t.meet_link || '', lastLogin, '', '(nenhuma disciplina vinculada)']);
        continue;
      }
      for (const id of specialtyIds) {
        const d = disciplinas.find((x) => x.id === id);
        const courseName = d?.course_id ? getCourseName(d.course_id) : '(Sem curso)';
        const discName = d?.name ?? id;
        rows.push([t.name || '', t.email || '', t.status || '', t.meet_link || '', lastLogin, courseName, discName]);
      }
    }
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `professores_disciplinas_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const teacherStatsByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of courses || []) {
      const count = teachers.filter((t) =>
        (t.specialties || []).some((discId) => disciplinas.find((d) => d.id === discId)?.course_id === c.id)
      ).length;
      if (count > 0) map.set(c.id, count);
    }
    return Array.from(map.entries()).map(([id, count]) => ({ courseId: id, courseName: getCourseName(id), count }));
  }, [teachers, disciplinas, courses]);

  const teacherStatsByDisciplina = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of disciplinas) {
      const count = teachers.filter((t) => (t.specialties || []).includes(d.id)).length;
      if (count > 0) map.set(d.id, count);
    }
    return Array.from(map.entries())
      .map(([id, count]) => ({ disciplinaId: id, disciplinaName: getDisciplinaName(id), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [teachers, disciplinas]);

  const filteredTeachers = useMemo(() => {
    let list = teachers;
    if (filterTeacherCourse) {
      list = list.filter((t) =>
        (t.specialties || []).some((discId) => disciplinas.find((d) => d.id === discId)?.course_id === filterTeacherCourse)
      );
    }
    if (filterTeacherDisciplina) {
      list = list.filter((t) => (t.specialties || []).includes(filterTeacherDisciplina));
    }
    if (filterText.trim()) {
      const q = filterText.toLowerCase();
      list = list.filter((t) => {
        const name = (t.name || '').toLowerCase();
        const email = (t.email || '').toLowerCase();
        const count = (t.specialties?.length ?? 0).toString();
        const discNames = (t.specialties || []).map(id => getDisciplinaName(id)).join(' ').toLowerCase();
        return name.includes(q) || email.includes(q) || count.includes(q) || discNames.includes(q);
      });
    }
    return list;
  }, [teachers, filterTeacherCourse, filterTeacherDisciplina, filterText, disciplinas]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">
          Gerenciar Disciplinas dos Professores
        </h1>
        {filteredTeachers.length > 0 && (
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={exportProfessoresDisciplinasCSV}
              className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
            >
              📥 Exportar professores x disciplinas (CSV)
            </button>
            <span className="text-xs text-gray-500">
              {selectedTeacher ? 'Exportando só o professor selecionado. Clique de novo no card para desmarcar.' : 'Exportando todos os professores listados. Selecione um card para exportar só esse professor.'}
            </span>
          </div>
        )}
      </div>

      {/* Cards interativos */}
      {teachers.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => { setFilterTeacherCourse(''); setFilterTeacherDisciplina(''); }}
              className={`rounded-xl border p-4 text-left transition-all hover:shadow-md min-w-[140px] ${!filterTeacherCourse && !filterTeacherDisciplina ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
            >
              <div className="text-2xl font-bold text-gray-900">{teachers.length}</div>
              <div className="text-xs text-gray-500">Total professores</div>
            </button>
            {teacherStatsByCourse.map(({ courseId, courseName, count }) => (
              <button
                key={courseId}
                type="button"
                onClick={() => { setFilterTeacherCourse(filterTeacherCourse === courseId ? '' : courseId); setFilterTeacherDisciplina(''); }}
                className={`rounded-xl border p-4 text-left transition-all hover:shadow-md min-w-[140px] ${filterTeacherCourse === courseId ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
              >
                <div className="text-2xl font-bold text-orange-600">{count}</div>
                <div className="text-xs text-gray-500 truncate max-w-[120px]" title={courseName}>{courseName}</div>
              </button>
            ))}
          </div>
          {teacherStatsByDisciplina.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <span className="text-xs text-gray-500 self-center mr-2">Por disciplina:</span>
              {teacherStatsByDisciplina.map(({ disciplinaId, disciplinaName, count }) => (
                <button
                  key={disciplinaId}
                  type="button"
                  onClick={() => { setFilterTeacherDisciplina(filterTeacherDisciplina === disciplinaId ? '' : disciplinaId); setFilterTeacherCourse(''); }}
                  className={`rounded-lg border px-3 py-2 text-left transition-all hover:shadow ${filterTeacherDisciplina === disciplinaId ? 'ring-2 ring-orange-500 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-100'}`}
                >
                  <span className="font-semibold text-orange-600">{count}</span>
                  <span className="text-xs text-gray-600 ml-1 truncate max-w-[100px]" title={disciplinaName}>{disciplinaName}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lista de Professores */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Professores ({filteredTeachers.length}{filterTeacherCourse || filterTeacherDisciplina ? ` de ${teachers.length}` : ''})
            </h2>
            {teachers.length > 0 && (
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Filtrar por qualquer coluna</label>
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Nome, e-mail ou disciplinas..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
                {(filterText.trim() || filterTeacherCourse || filterTeacherDisciplina) && (
                  <p className="text-xs text-gray-500 mt-1">{filteredTeachers.length} de {teachers.length} resultado(s)</p>
                )}
              </div>
            )}
          </div>
          
          <div className="p-6">
            <div className="space-y-3 max-h-[65vh] overflow-y-auto">
              {filteredTeachers.map((teacher) => (
                <div
                  key={teacher.id}
                  onClick={() => handleSelectTeacher(teacher)}
                  className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                    selectedTeacher?.id === teacher.id
                      ? 'bg-orange-50 border-orange-200'
                      : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {teacher.name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {teacher.email}
                      </p>
                      <div className="mt-2">
                        <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                          teacher.status === 'ativo' 
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {teacher.status}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500">
                      {teacher.specialties?.length || 0} disciplinas
                    </div>
                  </div>
                </div>
              ))}
              {teachers.length > 0 && filteredTeachers.length === 0 && (
                <p className="text-center text-gray-500 py-4">
                  {filterTeacherCourse ? `Nenhum professor no curso ${getCourseName(filterTeacherCourse)}` : filterTeacherDisciplina ? `Nenhum professor na disciplina ${getDisciplinaName(filterTeacherDisciplina)}` : filterText ? `Nenhum resultado para "${filterText}"` : 'Nenhum resultado'}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Detalhes do Professor e Disciplinas */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">
                {selectedTeacher ? `Disciplinas - ${selectedTeacher.name}` : 'Selecione um Professor'}
              </h2>
              {selectedTeacher && (
                <div className="flex gap-2">
                  {isEditing ? (
                    <>
                      <button
                        onClick={handleSaveDisciplinas}
                        className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors"
                      >
                        Salvar
                      </button>
                      <button
                        onClick={() => {
                          setIsEditing(false);
                          setSelectedDisciplinas(selectedTeacher.specialties || []);
                        }}
                        className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700 transition-colors"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="btn-primary-dynamic px-3 py-1 rounded text-sm transition-colors"
                    >
                      Editar
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          
          <div className="p-6">
            {selectedTeacher ? (
              <div className="space-y-4">
                {/* Informações do Professor */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-medium text-gray-900 mb-2">
                    Informações do Professor
                  </h3>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600">Email:</span>
                      <span className="ml-2 text-gray-900">{selectedTeacher.email}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Status:</span>
                      <span className={`ml-2 px-2 py-1 text-xs rounded-full ${
                        selectedTeacher.status === 'ativo' 
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {selectedTeacher.status}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600 block mb-1">Link para aula online (Meet, Zoom, etc.):</span>
                      {isEditing ? (
                        <input
                          type="url"
                          value={selectedTeacher.meet_link ?? ''}
                          onChange={(e) => setSelectedTeacher({ ...selectedTeacher, meet_link: e.target.value || undefined })}
                          placeholder="https://meet.google.com/..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                        />
                      ) : (
                        <span className="text-gray-900">{selectedTeacher.meet_link || 'Não informado'}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Valores por aula (Planejamento Financeiro) */}
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg">
                  <h3 className="font-medium text-gray-900 mb-2">
                    Valores por aula (R$) – Planejamento Financeiro
                  </h3>
                  <p className="text-xs text-gray-600 mb-3">
                    Valores usados no cálculo automático por modalidade (Presencial, Online, Híbrido). Para valor customizado use &quot;Valor diferenciado&quot; na tela Planejamento Financeiro.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Presencial (R$)</label>
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={selectedTeacher.valor_aula_presencial ?? ''}
                          onChange={(e) => {
                            const v = e.target.value === '' ? undefined : Number(e.target.value);
                            setSelectedTeacher({ ...selectedTeacher, valor_aula_presencial: v ?? null });
                          }}
                          placeholder="0,00"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                        />
                      ) : (
                        <span className="text-gray-900">
                          {selectedTeacher.valor_aula_presencial != null ? selectedTeacher.valor_aula_presencial.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '—'}
                        </span>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Online (R$)</label>
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={selectedTeacher.valor_aula_online ?? ''}
                          onChange={(e) => {
                            const v = e.target.value === '' ? undefined : Number(e.target.value);
                            setSelectedTeacher({ ...selectedTeacher, valor_aula_online: v ?? null });
                          }}
                          placeholder="0,00"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                        />
                      ) : (
                        <span className="text-gray-900">
                          {selectedTeacher.valor_aula_online != null ? selectedTeacher.valor_aula_online.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '—'}
                        </span>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Híbrido (R$)</label>
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={selectedTeacher.valor_aula_hibrido ?? ''}
                          onChange={(e) => {
                            const v = e.target.value === '' ? undefined : Number(e.target.value);
                            setSelectedTeacher({ ...selectedTeacher, valor_aula_hibrido: v ?? null });
                          }}
                          placeholder="0,00"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                        />
                      ) : (
                        <span className="text-gray-900">
                          {selectedTeacher.valor_aula_hibrido != null ? selectedTeacher.valor_aula_hibrido.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '—'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Lista de Disciplinas (filtrada por curso) */}
                <div>
                  <h3 className="font-medium text-gray-900 mb-3">
                    Disciplinas Disponíveis
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    Selecione um curso para ver apenas as disciplinas daquele curso (evita confusão quando há disciplinas com o mesmo nome em cursos diferentes).
                  </p>
                  <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Curso</label>
                    <select
                      value={filterCourseId}
                      onChange={(e) => setFilterCourseId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-orange-500 focus:border-orange-500 text-sm"
                    >
                      <option value="">Todos os cursos</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {disciplinasByCourse.length === 0 ? (
                      <p className="text-sm text-gray-500 py-2">
                        {filterCourseId ? 'Nenhuma disciplina neste curso.' : 'Nenhuma disciplina cadastrada.'}
                      </p>
                    ) : (
                      disciplinasByCourse.map((disciplina) => (
                        <label
                          key={disciplina.id}
                          className={`flex items-center p-3 rounded-lg border cursor-pointer transition-colors ${
                            isEditing ? 'hover:bg-gray-50' : 'cursor-default'
                          } ${
                            selectedDisciplinas.includes(disciplina.id)
                              ? 'bg-orange-50 border-orange-200'
                              : 'bg-gray-50 border-gray-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selectedDisciplinas.includes(disciplina.id)}
                            onChange={() => isEditing && handleDisciplinaToggle(disciplina.id)}
                            disabled={!isEditing}
                            className="mr-3 h-4 w-4 text-orange-600 rounded focus:ring-orange-500"
                          />
                          <div className="flex-1">
                            <div className="font-medium text-gray-900">
                              {disciplina.name}
                              {!filterCourseId && disciplina.course_id && (
                                <span className="ml-2 text-xs font-normal text-gray-500">
                                  ({getCourseName(disciplina.course_id)})
                                </span>
                              )}
                            </div>
                            {disciplina.description && (
                              <div className="text-sm text-gray-600">
                                {disciplina.description}
                              </div>
                            )}
                          </div>
                        </label>
                      ))
                    )}
                  </div>
                </div>

                {/* Disciplinas Selecionadas (agrupadas por curso) */}
                {selectedDisciplinas.length > 0 && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-3">
                      Disciplinas Vinculadas ({selectedDisciplinas.length})
                    </h3>
                    <div className="space-y-2">
                      {(() => {
                        const byCourse = new Map<string, { id: string; name: string }[]>();
                        for (const id of selectedDisciplinas) {
                          const d = disciplinas.find(x => x.id === id);
                          const courseName = d?.course_id ? getCourseName(d.course_id) || '(Outro)' : '(Sem curso)';
                          if (!byCourse.has(courseName)) byCourse.set(courseName, []);
                          byCourse.get(courseName)!.push({ id, name: getDisciplinaName(id) });
                        }
                        return Array.from(byCourse.entries()).map(([courseName, items]) => (
                          <div key={courseName}>
                            <span className="text-xs font-medium text-gray-500 uppercase">{courseName}</span>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {items.map(({ id: discId, name }) => (
                                <span
                                  key={discId}
                                  className="inline-block bg-orange-100 text-orange-800 px-2 py-1 rounded text-sm"
                                >
                                  {name}
                                </span>
                              ))}
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-12">
                <div className="text-lg mb-2">👨‍🏫</div>
                <div>Selecione um professor da lista para gerenciar suas disciplinas</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
