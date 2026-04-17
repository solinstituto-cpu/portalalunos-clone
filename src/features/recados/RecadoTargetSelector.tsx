// =============================================
// COMPONENTE: Seleção de Destinatários para Recados
// =============================================

import { useState, useEffect, useRef } from 'react';
import { 
  UserGroupIcon, 
  AcademicCapIcon, 
  BookOpenIcon, 
  UsersIcon,
  UserIcon,
  ChevronDownIcon,
  XMarkIcon 
} from '@heroicons/react/24/outline';
import { 
  getCourses, 
  getTurmas, 
  getDisciplinas, 
  getUsers,
  getTeachers,
  type CourseItem, 
  type TurmaItem, 
  type DisciplinaItem,
  type TeacherItem
} from '../../lib/supabaseService';

interface UserItem {
  id: string;
  name: string;
  email?: string;
  role: string;
}
import type { RecadoTargetType } from './recadosService';

interface Props {
  value: {
    targetType: RecadoTargetType;
    targetIds: string[];
  };
  onChange: (value: { targetType: RecadoTargetType; targetIds: string[] }) => void;
}

interface SelectedItem {
  id: string;
  name: string;
  type: 'course' | 'turma' | 'disciplina' | 'user';
}

const TARGET_TYPE_OPTIONS: { value: RecadoTargetType; label: string; icon: typeof UserGroupIcon; description: string }[] = [
  { value: 'all_students', label: 'Todos os alunos', icon: UsersIcon, description: 'Envia para todos os alunos cadastrados' },
  { value: 'all_teachers', label: 'Todos os professores', icon: AcademicCapIcon, description: 'Envia para todos os professores' },
  { value: 'turma', label: 'Turmas específicas', icon: UserGroupIcon, description: 'Escolha uma ou mais turmas' },
  { value: 'curso', label: 'Cursos específicos', icon: BookOpenIcon, description: 'Alunos de cursos selecionados' },
  { value: 'disciplina', label: 'Disciplinas específicas', icon: BookOpenIcon, description: 'Alunos de disciplinas selecionadas' },
  { value: 'user', label: 'Usuários específicos', icon: UserIcon, description: 'Selecione alunos ou professores' },
  { value: 'teacher_disciplina', label: 'Professores de disciplinas', icon: AcademicCapIcon, description: 'Professores que lecionam disciplinas' },
  { value: 'teacher_curso', label: 'Professores de cursos', icon: AcademicCapIcon, description: 'Professores de cursos específicos' },
];

export default function RecadoTargetSelector({ value, onChange }: Props) {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [showItemSelector, setShowItemSelector] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  
  // Filtros cascata
  const [filterCourseId, setFilterCourseId] = useState<string>('');
  const selectorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (selectorRef.current && !selectorRef.current.contains(event.target as Node)) {
        setShowTypeDropdown(false);
        setShowItemSelector(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sincronizar selectedItems quando targetIds mudar externamente
  useEffect(() => {
    if (value.targetIds.length > 0 && selectedItems.length === 0) {
      // Reconstruir selectedItems a partir dos IDs
      const items: SelectedItem[] = [];
      for (const id of value.targetIds) {
        if (value.targetType === 'turma') {
          const t = turmas.find(t => t.id === id);
          if (t) items.push({ id, name: t.name, type: 'turma' });
        } else if (value.targetType === 'curso' || value.targetType === 'teacher_curso') {
          const c = courses.find(c => c.id === id);
          if (c) items.push({ id, name: c.name, type: 'course' });
        } else if (value.targetType === 'disciplina' || value.targetType === 'teacher_disciplina') {
          const d = disciplinas.find(d => d.id === id);
          if (d) items.push({ id, name: d.name, type: 'disciplina' });
        } else if (value.targetType === 'user') {
          const u = users.find(u => u.id === id);
          if (u) items.push({ id, name: u.name, type: 'user' });
        }
      }
      setSelectedItems(items);
    }
  }, [value.targetIds, turmas, courses, disciplinas, users]);

  async function loadData() {
    setLoading(true);
    try {
      const [c, t, d, u, p] = await Promise.all([
        getCourses(),
        getTurmas(),
        getDisciplinas(),
        getUsers(),
        getTeachers()
      ]);
      setCourses(c);
      setTurmas(t);
      setDisciplinas(d);
      setUsers((u as unknown as UserItem[]).filter(user => user.role === 'student' || user.role === 'teacher'));
      setTeachers(p);
    } finally {
      setLoading(false);
    }
  }

  function handleTargetTypeChange(newType: RecadoTargetType) {
    onChange({ targetType: newType, targetIds: [] });
    setSelectedItems([]);
    setShowTypeDropdown(false);
    setFilterCourseId('');
  }

  function handleAddItem(item: SelectedItem) {
    if (selectedItems.some(s => s.id === item.id)) return;
    const newItems = [...selectedItems, item];
    setSelectedItems(newItems);
    onChange({ ...value, targetIds: newItems.map(i => i.id) });
    setSearchTerm('');
    setShowItemSelector(false);
  }

  function handleRemoveItem(id: string) {
    const newItems = selectedItems.filter(s => s.id !== id);
    setSelectedItems(newItems);
    onChange({ ...value, targetIds: newItems.map(i => i.id) });
  }

  // Itens filtrados para seleção
  function getFilteredItems(): { id: string; name: string; subtitle?: string }[] {
    const search = searchTerm.toLowerCase();
    const alreadySelected = new Set(selectedItems.map(s => s.id));
    
    if (value.targetType === 'turma') {
      return turmas
        .filter(t => {
          if (alreadySelected.has(t.id)) return false;
          if (filterCourseId && t.course_id !== filterCourseId) return false;
          if (search && !t.name.toLowerCase().includes(search)) return false;
          return true;
        })
        .map(t => ({ 
          id: t.id, 
          name: t.name, 
          subtitle: courses.find(c => c.id === t.course_id)?.name 
        }));
    }
    
    if (value.targetType === 'curso' || value.targetType === 'teacher_curso') {
      return courses
        .filter(c => {
          if (alreadySelected.has(c.id)) return false;
          if (search && !c.name.toLowerCase().includes(search)) return false;
          return true;
        })
        .map(c => ({ id: c.id, name: c.name }));
    }
    
    if (value.targetType === 'disciplina' || value.targetType === 'teacher_disciplina') {
      return disciplinas
        .filter(d => {
          if (alreadySelected.has(d.id)) return false;
          if (filterCourseId && d.course_id !== filterCourseId) return false;
          if (search && !d.name.toLowerCase().includes(search)) return false;
          return true;
        })
        .map(d => ({ 
          id: d.id, 
          name: d.name, 
          subtitle: courses.find(c => c.id === d.course_id)?.name 
        }));
    }
    
    if (value.targetType === 'user') {
      return users
        .filter(u => {
          if (alreadySelected.has(u.id)) return false;
          if (search && !u.name.toLowerCase().includes(search) && !u.email?.toLowerCase().includes(search)) return false;
          return true;
        })
        .map(u => ({ 
          id: u.id, 
          name: u.name, 
          subtitle: u.role === 'teacher' ? 'Professor' : 'Aluno' 
        }));
    }
    
    return [];
  }

  const needsItemSelection = ['turma', 'curso', 'disciplina', 'user', 'teacher_disciplina', 'teacher_curso'].includes(value.targetType);
  const currentTypeOption = TARGET_TYPE_OPTIONS.find(o => o.value === value.targetType);
  const filteredItems = getFilteredItems();

  return (
    <div className="space-y-3" ref={selectorRef}>
      {/* Seletor de tipo de destinatário */}
      <div className="relative">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Destinatários
        </label>
        <button
          type="button"
          onClick={() => setShowTypeDropdown(!showTypeDropdown)}
          className="w-full flex items-center justify-between px-3 py-2 border border-gray-300 rounded-lg bg-white text-left hover:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
        >
          <div className="flex items-center gap-2">
            {currentTypeOption && <currentTypeOption.icon className="w-5 h-5 text-gray-500" />}
            <span className="text-gray-900">{currentTypeOption?.label || 'Selecione...'}</span>
          </div>
          <ChevronDownIcon className="w-5 h-5 text-gray-400" />
        </button>
        
        {showTypeDropdown && (
          <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-80 overflow-y-auto">
            {TARGET_TYPE_OPTIONS.map(option => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleTargetTypeChange(option.value)}
                className={`w-full flex items-start gap-3 px-3 py-2 text-left hover:bg-orange-50 ${
                  value.targetType === option.value ? 'bg-orange-50' : ''
                }`}
              >
                <option.icon className="w-5 h-5 text-gray-500 mt-0.5" />
                <div>
                  <div className="font-medium text-gray-900">{option.label}</div>
                  <div className="text-xs text-gray-500">{option.description}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Seleção de itens específicos */}
      {needsItemSelection && (
        <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
          {/* Filtros */}
          {(value.targetType === 'turma' || value.targetType === 'disciplina' || value.targetType === 'teacher_disciplina') && (
            <div className="mb-3">
              <label className="block text-xs text-gray-600 mb-1">Filtrar por curso:</label>
              <select
                value={filterCourseId}
                onChange={(e) => setFilterCourseId(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md bg-white"
              >
                <option value="">Todos os cursos</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Itens selecionados */}
          {selectedItems.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {selectedItems.map(item => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-orange-100 text-orange-800 rounded-full text-sm"
                >
                  {item.name}
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    className="hover:text-orange-900"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Campo de busca */}
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setShowItemSelector(true)}
              placeholder={`Buscar ${
                value.targetType === 'turma' ? 'turmas' :
                value.targetType === 'curso' || value.targetType === 'teacher_curso' ? 'cursos' :
                value.targetType === 'disciplina' || value.targetType === 'teacher_disciplina' ? 'disciplinas' :
                'usuários'
              }...`}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
            
            {showItemSelector && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                {loading ? (
                  <div className="p-3 text-center text-gray-500 text-sm">Carregando...</div>
                ) : filteredItems.length === 0 ? (
                  <div className="p-3 text-center text-gray-500 text-sm">Nenhum item encontrado</div>
                ) : (
                  filteredItems.slice(0, 20).map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        handleAddItem({ 
                          id: item.id, 
                          name: item.name, 
                          type: value.targetType === 'turma' ? 'turma' :
                                value.targetType === 'curso' || value.targetType === 'teacher_curso' ? 'course' :
                                value.targetType === 'disciplina' || value.targetType === 'teacher_disciplina' ? 'disciplina' :
                                'user'
                        });
                      }}
                      className="w-full flex flex-col px-3 py-2 text-left hover:bg-orange-50 border-b border-gray-100 last:border-b-0"
                    >
                      <span className="text-sm font-medium text-gray-900">{item.name}</span>
                      {item.subtitle && (
                        <span className="text-xs text-gray-500">{item.subtitle}</span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Resumo */}
          {selectedItems.length > 0 && (
            <div className="mt-2 text-xs text-gray-500">
              {selectedItems.length} {selectedItems.length === 1 ? 'item selecionado' : 'itens selecionados'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
