import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EnvelopeIcon, LockClosedIcon, EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { isSupabaseReady, supabase } from '../lib/supabase';
import { validateLogin, sanitizeUserForStorage, safeSetItem } from '../lib/storage';
import { fetchAuthToken, logAuthTokenStatus, roleNeedsApiToken } from '../lib/authApi';
import { getAuthToken } from '../lib/authToken';
import { logApiError, logApiWarn } from '../lib/apiDebug';
import { toCanonicalUserRole } from '../lib/roleNormalization';
import type { UserPermission } from '../lib/storage';

const STORAGE_PRIMARY = 'school_login_primary_color';
const STORAGE_BUTTON = 'school_login_button_color';
const HEX = /^#[0-9A-Fa-f]{6}$/i;

function getCachedBrandingColors(): { primary_color: string | null; button_color: string | null } {
  try {
    const p = localStorage.getItem(STORAGE_PRIMARY);
    const b = localStorage.getItem(STORAGE_BUTTON);
    return {
      primary_color: (p && HEX.test(p)) ? p : null,
      button_color: (b && HEX.test(b)) ? b : null,
    };
  } catch {
    return { primary_color: null, button_color: null };
  }
}

export default function Login({ onLogin, role }: { onLogin: (role: string) => void, role?: string | null }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginBanner, setLoginBanner] = useState<{ image_url: string | null; link: string | null }>({ image_url: null, link: null });
  const [loginBranding, setLoginBranding] = useState<{
    logo_url: string | null;
    school_name: string | null;
    subtitle: string | null;
    primary_color: string | null;
    button_color: string | null;
  }>(() => {
    const c = getCachedBrandingColors();
    return { logo_url: null, school_name: null, subtitle: null, primary_color: c.primary_color, button_color: c.button_color };
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (role) navigate('/dashboard', { replace: true });
  }, [role, navigate]);

  useEffect(() => {
    if (!isSupabaseReady()) return;
    supabase
      .from('school_settings')
      .select('login_banner_image_url, login_banner_link, logo_url, name, login_subtitle, login_primary_color, login_button_color')
      .maybeSingle()
      .then((res: {
        data: {
          login_banner_image_url?: string;
          login_banner_link?: string;
          logo_url?: string;
          name?: string;
          login_subtitle?: string;
          login_primary_color?: string;
          login_button_color?: string;
        } | null;
      }) => {
        const data = res.data;
        if (data) {
          setLoginBanner({
            image_url: data.login_banner_image_url || null,
            link: data.login_banner_link || null,
          });
          const primary = (data.login_primary_color && /^#[0-9A-Fa-f]{6}$/i.test(data.login_primary_color)) ? data.login_primary_color : null;
          const button = (data.login_button_color && /^#[0-9A-Fa-f]{6}$/i.test(data.login_button_color)) ? data.login_button_color : null;
          if (primary) localStorage.setItem(STORAGE_PRIMARY, primary);
          if (button) localStorage.setItem(STORAGE_BUTTON, button);
          setLoginBranding({
            logo_url: data.logo_url || null,
            school_name: data.name || null,
            subtitle: data.login_subtitle ?? null,
            primary_color: primary,
            button_color: button,
          });
        }
      })
      .catch(() => {});
  }, []);

  const DEMO_CREDENTIALS: { email: string; password: string; role: string }[] = [
    { email: 'ifrfroger@gmail.com', password: 'admin123', role: 'admin' },
    { email: 'aluno@demo.com', password: 'demo123', role: 'aluno' },
    { email: 'professor@demo.com', password: 'demo123', role: 'professor' },
    { email: 'secretaria@demo.com', password: 'demo123', role: 'secretaria' },
  ];

  const tryDemoLogin = () => {
    const match = DEMO_CREDENTIALS.find(
      (c) => c.email.toLowerCase() === email.toLowerCase() && c.password === password
    );
    if (match) {
      console.log('✅ Login em modo demonstração:', match.role);
      onLogin(match.role);
      navigate('/dashboard', { replace: true });
      return true;
    }
    return false;
  };

  const tryLocalStorageLogin = (): boolean => {
    const user = validateLogin(email.trim(), password);
    if (user) {
      console.log('✅ Login com usuário do sistema (local):', user.name);
      const sanitized = sanitizeUserForStorage(user as unknown as Record<string, unknown>);
      safeSetItem('currentUser', JSON.stringify(sanitized));
      safeSetItem('userId', user.id);
      safeSetItem('username', user.username);
      onLogin(user.role);
      navigate('/dashboard', { replace: true });
      return true;
    }
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Por favor, preencha todos os campos');
      return;
    }
    setLoading(true);
    setError('');

    try {
      if (!isSupabaseReady()) {
        if (tryLocalStorageLogin()) return;
        if (tryDemoLogin()) return;
        setError('Configuração do Supabase ausente. Use as credenciais de demonstração ou um usuário criado no painel.');
        return;
      }

      let user = null;
      const apiLogin = await fetchAuthToken(email, password);
      if (!apiLogin.ok) {
        logApiWarn('Login API (JWT) não concluído — tentando adapter/database', {
          error: apiLogin.error,
          url: apiLogin.url,
        });
      }
      if (apiLogin.ok && apiLogin.token && apiLogin.user) {
        const canonicalRole = toCanonicalUserRole(apiLogin.user.role);
        const rawP = (apiLogin.user as { permissions?: unknown }).permissions;
        let permList: UserPermission[] | undefined;
        if (Array.isArray(rawP) && rawP.length > 0) {
          permList = rawP.filter((x): x is UserPermission => typeof x === 'string') as UserPermission[];
        }
        const u: Record<string, unknown> = {
          id: apiLogin.user.id,
          name: apiLogin.user.name,
          email: apiLogin.user.email,
          role: canonicalRole,
        };
        if (permList && permList.length > 0) {
          u.permissions = permList;
        }
        const rawModules = (apiLogin.user as { modules_access?: unknown; modulesAccess?: unknown }).modules_access
          ?? (apiLogin.user as { modulesAccess?: unknown }).modulesAccess;
        if (rawModules != null) {
          u.modules_access = rawModules;
        }
        const sanitized = sanitizeUserForStorage(u);
        safeSetItem('currentUser', JSON.stringify(sanitized));
        safeSetItem('userId', apiLogin.user.id);
        safeSetItem('username', apiLogin.user.email || apiLogin.user.id);
        onLogin(canonicalRole);
        navigate('/dashboard', { replace: true });
        return;
      }
      try {
        const adapterModule: any = await import('../lib/adapter');
        const loginFn = adapterModule.loginUser || adapterModule.default?.loginUser;
        if (loginFn && typeof loginFn === 'function') {
          user = await loginFn(email, password);
          if (user) {
            const jwt = await fetchAuthToken(email, password);
            if (!jwt.ok) {
              logApiError('Login adapter OK, mas JWT da API não obtido', { error: jwt.error, url: jwt.url });
              const canonicalRole = toCanonicalUserRole(user.role);
              if (roleNeedsApiToken(canonicalRole)) {
                setError(
                  jwt.error ||
                    'Não foi possível iniciar sessão da API. E-mails e financeiro exigem login com senha válida na API.'
                );
                return;
              }
            }
            logAuthTokenStatus();
            console.log('✅ Login realizado via adapter:', user);
          }
        }
      } catch {
        // adapter não existe ou falhou; tentar database
      }
      if (!user) {
        const dbModule: any = await import('../lib/database');
        if (dbModule?.loginUser && typeof dbModule.loginUser === 'function') {
          user = await dbModule.loginUser(email, password);
          if (user) {
            const jwt = await fetchAuthToken(email, password);
            if (!jwt.ok) {
              logApiError('Login database OK, mas JWT da API não obtido', { error: jwt.error, url: jwt.url });
            }
            logAuthTokenStatus();
            console.log('✅ Login realizado via database:', user);
          }
        }
      }
      if (user) {
        const canonicalRole = toCanonicalUserRole(user.role);
        if (roleNeedsApiToken(canonicalRole) && !getAuthToken()) {
          const jwtRetry = await fetchAuthToken(email, password);
          if (!jwtRetry.ok) {
            setError(
              jwtRetry.error ||
                'Login no portal OK, mas não foi possível obter sessão da API (necessária para e-mails e financeiro). ' +
                  'Confira se a senha está correta ou contacte o suporte.'
            );
            return;
          }
        }
        onLogin(user.role);
        navigate('/dashboard', { replace: true });
        return;
      }

      setError('Email ou senha inválidos.');
    } catch (error: any) {
      console.error('❌ Erro no login (Supabase):', error);
      const msg = error?.message || String(error);
      const hint = msg.includes('fetch') || msg.includes('Failed to fetch')
        ? ' (verifique a URL do Supabase no .env e se o projeto está ativo)'
        : '';
      setError(`Erro: ${msg}${hint}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="public-page-scroll-safe w-full flex">
      {/* Painel esquerdo: marca e atmosfera */}
      <div
        className="hidden lg:flex lg:w-[50%] flex-col p-12 text-white relative overflow-hidden"
        style={loginBranding.primary_color
          ? { background: loginBranding.primary_color }
          : { background: 'linear-gradient(to bottom right, #d97706, #ea580c, #b45309)' }
        }
      >
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-32 right-16 w-96 h-96 rounded-full bg-amber-200 blur-3xl" />
        </div>
        <div className="relative flex flex-col items-center text-center shrink-0">
          {loginBranding.logo_url ? (
            <img
              src={loginBranding.logo_url}
              alt={loginBranding.school_name || 'Logo'}
              className="h-36 xl:h-44 w-auto object-contain"
            />
          ) : null}
          {loginBranding.school_name ? (
            <p className="mt-2 text-xl font-semibold text-white">
              {loginBranding.school_name}
            </p>
          ) : null}
          {loginBranding.subtitle ? (
            <p className="mt-4 text-white/90 text-lg max-w-sm">
              {loginBranding.subtitle}
            </p>
          ) : null}
        </div>
        {/* Banner ocupa o espaço central/abaixo (área destacada) */}
        <div className="relative flex-1 min-h-0 flex items-center justify-center mt-6">
          {loginBanner.image_url ? (
            <div className="w-full max-w-md aspect-[4/3] rounded-2xl overflow-hidden border-2 border-white/30 shadow-xl shadow-black/20 ring-2 ring-amber-900/20">
              {loginBanner.link ? (
                <a
                  href={loginBanner.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full h-full focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-transparent rounded-2xl"
                >
                  <img src={loginBanner.image_url} alt="Destaque" className="w-full h-full object-cover" />
                </a>
              ) : (
                <img src={loginBanner.image_url} alt="Destaque" className="w-full h-full object-cover" />
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Painel direito: formulário */}
      <div className="w-full lg:w-[50%] flex items-start lg:items-center justify-center p-6 sm:p-10 bg-stone-50/80 overflow-y-auto">
        <div className="w-full max-w-md my-2 lg:my-0">
          <div className="lg:hidden mb-6 text-center">
            {loginBranding.logo_url ? (
              <img
                src={loginBranding.logo_url}
                alt={loginBranding.school_name || 'Logo'}
                className="h-24 sm:h-28 mx-auto w-auto object-contain"
              />
            ) : null}
            {loginBranding.school_name ? (
              <p className="mt-1 text-lg font-semibold text-stone-800">
                {loginBranding.school_name}
              </p>
            ) : null}
          </div>
          {loginBanner.image_url && (
            <div className="lg:hidden mb-6 flex justify-center">
              <div className="w-40 h-28 rounded-xl overflow-hidden border border-stone-200 shadow-md">
                {loginBanner.link ? (
                  <a href={loginBanner.link} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                    <img src={loginBanner.image_url} alt="Destaque" className="w-full h-full object-cover" />
                  </a>
                ) : (
                  <img src={loginBanner.image_url} alt="Destaque" className="w-full h-full object-cover" />
                )}
              </div>
            </div>
          )}

          <div className="login-form-safe bg-white rounded-2xl shadow-xl shadow-stone-200/50 border border-stone-200/80 p-8 sm:p-10 [color-scheme:light]">
            <h2 className="text-xl font-semibold text-stone-800 mb-1">Entrar</h2>
            <p className="text-stone-500 text-sm mb-8">Digite seu email e senha para acessar.</p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
                    <EnvelopeIcon className="w-5 h-5" />
                  </span>
                  <input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-stone-200 rounded-xl bg-stone-50/50 text-stone-800 caret-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-stone-700 mb-1.5">
                  Senha
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
                    <LockClosedIcon className="w-5 h-5" />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 border border-stone-200 rounded-xl bg-stone-50/50 text-stone-800 caret-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none focus:ring-2 focus:ring-amber-500/30 rounded-md p-0.5"
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="w-5 h-5" />
                    ) : (
                      <EyeIcon className="w-5 h-5" />
                    )}
                  </button>
                </div>
                <p className="mt-2 text-xs text-stone-500 leading-relaxed">
                  <span className="font-medium text-stone-600">Alunos:</span> na primeira vez, a senha costuma ser o{' '}
                  <span className="font-medium text-stone-700">CPF só com números</span>, sem pontos nem traços.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl font-semibold text-white focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-lg hover:opacity-95"
                style={loginBranding.button_color
                  ? { backgroundColor: loginBranding.button_color }
                  : { background: 'linear-gradient(to right, #f59e0b, #ea580c)', boxShadow: '0 10px 15px -3px rgba(245, 158, 11, 0.25)' }
                }
              >
                {loading ? 'Entrando…' : 'Entrar'}
              </button>
            </form>

          </div>
        </div>
      </div>
    </div>
  );
}
