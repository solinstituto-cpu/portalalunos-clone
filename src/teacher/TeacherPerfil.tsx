import { useEffect, useState, useRef } from 'react';
import { getCurrentUser, setCurrentUser } from '../lib/storage';
import { uploadProfilePhoto, updateUserProfilePhoto, MAX_PHOTO_SIZE_MB } from '../lib/supabaseService';
import { useOutletContext } from 'react-router-dom';

// Verifica se é role de professor (aceita variações)
function isTeacherRole(role: string): boolean {
  return ['professor', 'teacher', 'Teacher'].includes(role);
}

export default function TeacherPerfil() {
  const { isDark } = useOutletContext<{ isDark: boolean }>();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const currentUser = getCurrentUser();
    if (!currentUser || !isTeacherRole(currentUser.role)) {
      setLoading(false);
      return;
    }

    setUser(currentUser);
    setPhotoUrl(currentUser.photoUrl || null);
    setLoading(false);
  };

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione uma imagem válida.');
      return;
    }

    // Validar tamanho (máximo 2MB)
    if (file.size > MAX_PHOTO_SIZE_MB * 1024 * 1024) {
      alert(`A imagem deve ter no máximo ${MAX_PHOTO_SIZE_MB}MB. Tamanho atual: ${(file.size / 1024 / 1024).toFixed(1)}MB.`);
      return;
    }

    setUploading(true);

    try {
      // Upload para Supabase Storage
      const url = await uploadProfilePhoto(file, user.id);
      setPhotoUrl(url);
      
      // Atualizar no banco de dados
      await updateUserProfilePhoto(user.id, url);
      
      // Atualizar no localStorage
      const updatedUser = { ...user, photoUrl: url };
      setCurrentUser(updatedUser);
      setUser(updatedUser);
      
      window.dispatchEvent(new Event('currentUserUpdated'));
      setUploading(false);
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error);
      alert(error.message || 'Erro ao fazer upload da foto.');
      setUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!user) return;
    
    setPhotoUrl(null);
    const updatedUser = { ...user, photoUrl: null };
    setCurrentUser(updatedUser);
    setUser(updatedUser);
    
    await updateUserProfilePhoto(user.id, null).catch(console.error);
    window.dispatchEvent(new Event('currentUserUpdated'));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className={`animate-spin rounded-full h-16 w-16 border-b-2 ${isDark ? 'border-orange-400' : 'border-orange-500'}`}></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`rounded-2xl p-8 text-center ${isDark ? 'bg-white/10 backdrop-blur-xl border border-white/20' : 'bg-white border border-orange-200 shadow-md'}`}>
        <p className={isDark ? 'text-orange-300' : 'text-gray-600'}>Usuário não encontrado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`rounded-2xl p-6 ${isDark ? 'bg-white/10 backdrop-blur-xl border border-white/20' : 'bg-white border border-orange-200 shadow-md'}`}>
        <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Meu Perfil</h1>
        <p className={`mt-2 ${isDark ? 'text-orange-300' : 'text-orange-600'}`}>
          Visualize e edite suas informações pessoais.
        </p>
      </div>

      {/* Foto e informações principais */}
      <div className={`rounded-2xl p-8 ${isDark ? 'bg-white/10 backdrop-blur-xl border border-white/20' : 'bg-white border border-orange-200 shadow-md'}`}>
        <div className="flex flex-col md:flex-row items-center gap-8">
          {/* Foto */}
          <div className="relative">
            <div 
              onClick={handlePhotoClick}
              className="w-32 h-32 rounded-full overflow-hidden bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center cursor-pointer hover:opacity-90 transition-all group"
            >
              {uploading ? (
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
              ) : photoUrl ? (
                <img 
                  src={photoUrl} 
                  alt="Foto do perfil" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-5xl text-white">
                  {user.name?.charAt(0).toUpperCase() || '?'}
                </span>
              )}
              
              {/* Overlay de edição */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                <span className="text-white text-sm">📷 Alterar foto</span>
              </div>
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
            
            {photoUrl && (
              <button
                onClick={handleRemovePhoto}
                className="absolute -bottom-2 -right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition-all"
                title="Remover foto"
              >
                ✕
              </button>
            )}
          </div>

          {/* Informações */}
          <div className="flex-1 text-center md:text-left">
            <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.name}</h2>
            <p className={`mt-1 ${isDark ? 'text-orange-300' : 'text-orange-600'}`}>{user.email}</p>
            
            <div className="mt-4 flex flex-wrap gap-2 justify-center md:justify-start">
              <span className={`px-3 py-1 rounded-full text-sm ${isDark ? 'bg-orange-500/30 text-orange-200' : 'bg-orange-100 text-orange-700'}`}>
                👨‍🏫 Professor
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Detalhes do perfil */}
      <div className={`rounded-2xl p-6 ${isDark ? 'bg-white/10 backdrop-blur-xl border border-white/20' : 'bg-white border border-orange-200 shadow-md'}`}>
        <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Informações Pessoais</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
            <label className={`text-sm ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Nome completo</label>
            <p className={`font-medium mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.name}</p>
          </div>
          
          <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
            <label className={`text-sm ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>E-mail</label>
            <p className={`font-medium mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.email}</p>
          </div>
          
          {user.phone && (
            <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
              <label className={`text-sm ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Telefone</label>
              <p className={`font-medium mt-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>{user.phone}</p>
            </div>
          )}
          
          <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-orange-50'}`}>
            <label className={`text-sm ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>Status</label>
            <p className="font-medium mt-1 text-green-500">✓ Ativo</p>
          </div>
        </div>
      </div>

      {/* Dicas */}
      <div className={`rounded-2xl p-6 ${isDark ? 'bg-white/5 backdrop-blur-xl border border-white/10' : 'bg-orange-50 border border-orange-200'}`}>
        <h3 className={`text-lg font-semibold mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>💡 Dicas</h3>
        <ul className={`space-y-2 text-sm ${isDark ? 'text-orange-300' : 'text-orange-700'}`}>
          <li>• Clique na sua foto para alterá-la</li>
          <li>• A foto deve ter no máximo 10MB</li>
          <li>• Para alterar outras informações, entre em contato com a administração</li>
        </ul>
      </div>
    </div>
  );
}
