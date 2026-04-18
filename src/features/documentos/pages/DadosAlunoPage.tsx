// =============================================
// PÁGINA: DADOS EXTRAS DO ALUNO (para documentos)
// =============================================

import { useState, useEffect } from 'react';
import {
  UserIcon,
  MagnifyingGlassIcon,
  CheckIcon,
  IdentificationIcon
} from '@heroicons/react/24/outline';
import { supabase } from '../../../lib/supabase';
import { logGestaoAuditoria } from '../../../lib/storage';
import type { StudentExtraData } from '../types';

interface Student {
  id: string;
  name: string;
  email: string;
  photo_url?: string;
}

export default function DadosAlunoPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [extraData, setExtraData] = useState<Partial<StudentExtraData>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadStudents();
  }, []);

  async function loadStudents() {
    setLoading(true);
    const { data } = await supabase
      .from('users')
      .select('id, name, email, photo_url')
      .eq('role', 'student')
      .eq('status', 'active')
      .order('name');
    
    setStudents(data || []);
    setLoading(false);
  }

  async function loadStudentData(studentId: string) {
    const { data } = await supabase
      .from('student_extra_data')
      .select('*')
      .eq('user_id', studentId)
      .single();
    
    setExtraData(data || { user_id: studentId });
  }

  async function handleSelectStudent(student: Student) {
    setSelectedStudent(student);
    await loadStudentData(student.id);
  }

  async function handleSave() {
    if (!selectedStudent) return;
    
    setSaving(true);
    
    const dataToSave = {
      ...extraData,
      user_id: selectedStudent.id,
      updated_at: new Date().toISOString()
    };
    
    const { error } = await supabase
      .from('student_extra_data')
      .upsert(dataToSave, { onConflict: 'user_id' });
    
    setSaving(false);
    
    if (!error) {
      logGestaoAuditoria(
        'Edição',
        'Documentos — dados complementares',
        `Salvou dados extras do aluno ${selectedStudent.name}`
      );
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  }

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <IdentificationIcon className="w-8 h-8 text-orange-500" />
            Dados Complementares do Aluno
          </h1>
          <p className="text-gray-600 mt-2">
            Informações adicionais para geração de documentos (CPF, RG, endereço, etc.)
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lista de Alunos */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <UserIcon className="w-5 h-5 text-orange-500" />
                Alunos
              </h2>

              <div className="relative mb-4">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar aluno..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                />
              </div>

              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto" />
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    Nenhum aluno encontrado
                  </div>
                ) : (
                  filteredStudents.map((student) => (
                    <button
                      key={student.id}
                      onClick={() => handleSelectStudent(student)}
                      className={`w-full p-3 rounded-lg border text-left transition-all ${
                        selectedStudent?.id === student.id
                          ? 'border-orange-500 bg-orange-50 shadow-md'
                          : 'border-gray-200 hover:border-orange-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                          {student.photo_url ? (
                            <img src={student.photo_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold">
                              {student.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-800 truncate">{student.name}</p>
                          <p className="text-xs text-gray-500 truncate">{student.email}</p>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Formulário de Dados */}
          <div className="lg:col-span-2">
            {selectedStudent ? (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-200">
                  <div className="w-16 h-16 rounded-full bg-gray-200 overflow-hidden">
                    {selectedStudent.photo_url ? (
                      <img src={selectedStudent.photo_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-2xl">
                        {selectedStudent.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-gray-800">{selectedStudent.name}</h3>
                    <p className="text-sm text-gray-500">{selectedStudent.email}</p>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Documentos */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Matrícula
                      </label>
                      <input
                        type="text"
                        value={extraData.matricula || ''}
                        onChange={(e) => setExtraData({ ...extraData, matricula: e.target.value })}
                        placeholder="2024ABC123"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        CPF
                      </label>
                      <input
                        type="text"
                        value={extraData.cpf || ''}
                        onChange={(e) => setExtraData({ ...extraData, cpf: e.target.value })}
                        placeholder="000.000.000-00"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        RG
                      </label>
                      <input
                        type="text"
                        value={extraData.rg || ''}
                        onChange={(e) => setExtraData({ ...extraData, rg: e.target.value })}
                        placeholder="00.000.000-0"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                      />
                    </div>
                  </div>

                  {/* Data de Nascimento */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Data de Nascimento
                    </label>
                    <input
                      type="date"
                      value={extraData.birth_date || ''}
                      onChange={(e) => setExtraData({ ...extraData, birth_date: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    />
                  </div>

                  {/* Endereço */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Endereço Completo
                    </label>
                    <input
                      type="text"
                      value={extraData.address || ''}
                      onChange={(e) => setExtraData({ ...extraData, address: e.target.value })}
                      placeholder="Rua, número, complemento"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Cidade
                      </label>
                      <input
                        type="text"
                        value={extraData.city || ''}
                        onChange={(e) => setExtraData({ ...extraData, city: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Estado
                      </label>
                      <input
                        type="text"
                        value={extraData.state || ''}
                        onChange={(e) => setExtraData({ ...extraData, state: e.target.value })}
                        placeholder="SP"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        CEP
                      </label>
                      <input
                        type="text"
                        value={extraData.zip_code || ''}
                        onChange={(e) => setExtraData({ ...extraData, zip_code: e.target.value })}
                        placeholder="00000-000"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                      />
                    </div>
                  </div>

                  {/* Responsável */}
                  <div className="pt-4 border-t border-gray-200">
                    <h4 className="text-md font-semibold text-gray-800 mb-4">Dados do Responsável</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Nome do Responsável
                        </label>
                        <input
                          type="text"
                          value={extraData.guardian_name || ''}
                          onChange={(e) => setExtraData({ ...extraData, guardian_name: e.target.value })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Telefone
                        </label>
                        <input
                          type="text"
                          value={extraData.guardian_phone || ''}
                          onChange={(e) => setExtraData({ ...extraData, guardian_phone: e.target.value })}
                          placeholder="(11) 99999-9999"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                        />
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        CPF do Responsável
                      </label>
                      <input
                        type="text"
                        value={extraData.guardian_cpf || ''}
                        onChange={(e) => setExtraData({ ...extraData, guardian_cpf: e.target.value })}
                        placeholder="000.000.000-00"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                      />
                    </div>
                  </div>

                  {/* Botão Salvar */}
                  <div className="pt-6">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="w-full py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {saving ? (
                        <>
                          <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                          Salvando...
                        </>
                      ) : saved ? (
                        <>
                          <CheckIcon className="w-5 h-5" />
                          Salvo!
                        </>
                      ) : (
                        'Salvar Dados'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                <UserIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-medium text-gray-600 mb-2">Selecione um Aluno</h3>
                <p className="text-gray-500">
                  Escolha um aluno na lista para editar seus dados complementares
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
