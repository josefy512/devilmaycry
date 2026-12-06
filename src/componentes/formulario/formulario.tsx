import { supabase } from '../supabaseClient.js';
import { useState, useEffect, type FormEvent } from 'react';
import {
  GraduationCap,
  Eye,
  EyeOff,
  IdCard,
  Lock,
  Loader2,
  Wifi,
  WifiOff,
  User,
  ShieldCheck,
  CloudOff,
  Cloud,
  LogIn,
} from 'lucide-react';

// Añadimos 'director' a los roles disponibles
type Role = 'alumno' | 'docente' | 'personal';

const roles: { id: Role; label: string; icon: React.ReactNode }[] = [
  { id: 'alumno', label: 'Alumno', icon: <User className="h-4 w-4" /> },
  {
    id: 'docente',
    label: 'Docente',
    icon: <GraduationCap className="h-4 w-4" />,
  },
  {
    id: 'personal',
    label: 'Personal',
    icon: <ShieldCheck className="h-4 w-4" />,
  },
];

export default function LoginForm() {
  const [role, setRole] = useState<Role>('alumno');
  const [codigo, setCodigo] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!codigo.trim()) {
      setError('Ingresa tu DNI.');
      return;
    }
    if (!password) {
      setError('Ingresa tu contraseña.');
      return;
    }

    setSubmitting(true);

    try {
      if (role === 'alumno') {
        // 1. Buscar alumno por DNI
        const { data: alumno, error: dbError } = await supabase
          .from('alumnos')
          .select('*')
          .eq('dni', codigo.trim())
          .eq('password', password.trim())
          .maybeSingle();

        if (dbError) throw dbError;

        if (!alumno) {
          setError('Credenciales incorrectas o alumno no encontrado.');
          setSubmitting(false);
          return;
        }

        // 2. Buscar la institución del alumno
        const { data: inst } = await supabase
          .from('instituciones')
          .select('*')
          .eq('id', alumno.institucion_id)
          .maybeSingle();

        const nombreInst =
          inst?.nombre || inst?.name || 'Institución Educativa';

        // 3. Guardar sesión de alumno
        localStorage.setItem(
          'usuarioLogueado',
          JSON.stringify({
            nombres: alumno.nombres,
            apellidos: alumno.apellidos,
            codigo: alumno.dni,
            carrera: alumno.carrera,
            institucionNombre: nombreInst,
            rol: 'alumno',
          })
        );

        localStorage.setItem('progresa_student_section', 'panel');
        window.location.reload();
      } else if (role === 'docente') {
        // 1. Buscar al docente en la tabla 'docentes' por DNI
        const { data: docente, error: docenteError } = await supabase
          .from('docentes')
          .select('*')
          .eq('dni', codigo.trim())
          .eq('password', password.trim())
          .maybeSingle();

        if (docenteError) throw docenteError;

        if (!docente) {
          setError('Credenciales de docente incorrectas.');
          setSubmitting(false);
          return;
        }

        // 2. Buscar el nombre de su institución
        let nombreInst = 'Institución Educativa';
        if (docente.institucion_id) {
          const { data: inst } = await supabase
            .from('instituciones')
            .select('*')
            .eq('id', docente.institucion_id)
            .maybeSingle();

          if (inst?.nombre || inst?.name) {
            nombreInst = inst.nombre || inst.name;
          }
        }

        // 3. Guardar sesión de docente
        localStorage.setItem(
          'usuarioLogueado',
          JSON.stringify({
            nombres: docente.nombres,
            apellidos: docente.apellidos,
            codigo: docente.dni,
            email: docente.email,
            especialidad: docente.especialidad,
            institucionNombre: nombreInst,
            rol: 'docente',
          })
        );

        localStorage.setItem('progresa_student_section', 'docentes');
        window.location.reload();
      } else if (role === 'personal') {
        // 1. Buscar al director en la tabla 'directores' por DNI
        const { data: director, error: dirError } = await supabase
          .from('directores')
          .select('*')
          .eq('dni', codigo.trim())
          .eq('password', password.trim())
          .maybeSingle();

        if (dirError) throw dirError;

        if (!director) {
          setError('Credenciales de director incorrectas.');
          setSubmitting(false);
          return;
        }

        // 2. Buscar el nombre de su institución de forma segura
        let nombreInst = 'Institución Educativa';
        if (director.institucion_id) {
          const { data: inst } = await supabase
            .from('instituciones')
            .select('*')
            .eq('id', director.institucion_id)
            .maybeSingle();

          if (inst?.nombre || inst?.name) {
            nombreInst = inst.nombre || inst.name;
          }
        }

        // 3. Guardar sesión de director
        localStorage.setItem(
          'usuarioLogueado',
          JSON.stringify({
            nombres: director.nombres,
            apellidos: director.apellidos,
            dni: director.dni,
            email: director.email,
            cargo: director.cargo,
            institucion_id: director.institucion_id,
            institucionNombre: nombreInst,
            rol: 'director',
          })
        );

        window.location.reload();
      }
    } catch (err) {
      console.error('Error al conectar:', err);
      setError('Error de conexión');
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#0b1218] text-slate-200">
      {/* Barra superior */}
      <header className="w-full border-b border-slate-800 bg-[#0f1923] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#0084c2]/45 bg-[#002b45] text-[#a8d5ee]">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-base font-bold leading-tight text-white">
                Progresa
              </span>
              <span className="block truncate text-xs text-slate-400">
                Portal Institucional de Gestión Académica y Administrativa
              </span>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
              isOnline
                ? 'border border-[#0084c2]/40 bg-[#002b45] text-[#a8d5ee]'
                : 'border border-amber-500/35 bg-amber-500/15 text-amber-200'
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="h-3.5 w-3.5" />
                En línea
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5" />
                Sin conexión
              </>
            )}
          </span>
        </div>
      </header>

      {/* Contenedor central */}
      <main className="flex flex-1 items-center justify-center px-4 py-6">
        <div className="flex w-full max-w-[27.5rem] flex-col gap-5 rounded-lg border border-slate-800 bg-[#111c26] p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h1 className="text-xl font-bold leading-snug text-white sm:text-2xl">
                Iniciar sesión
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-[13px]">
                Selecciona tu rol e ingresa tu DNI y contraseña.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-800 bg-[#0f1923] px-2 py-1 text-[11px] font-semibold text-[#a8d5ee]">
              {isOnline ? (
                <>
                  <Cloud className="h-3.5 w-3.5" />
                  PWA Lista
                </>
              ) : (
                <>
                  <CloudOff className="h-3.5 w-3.5" />
                  Offline
                </>
              )}
            </span>
          </div>

          {/* Selector de rol */}
          <div className="flex flex-col">
            <span className="mb-2 block text-xs font-semibold text-slate-300">
              Tipo de usuario
            </span>
            <div className="grid grid-cols-3 gap-2">
              {roles.map((r) => {
                const active = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setRole(r.id);
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-md border px-2 py-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#0084c2] bg-[#002b45] text-white'
                        : 'border-slate-800 bg-[#0b1218] text-slate-400 hover:border-slate-700 hover:text-slate-100'
                    }`}
                  >
                    {r.icon}
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Formulario */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col">
              <label
                htmlFor="dni-login"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                DNI
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 flex items-center text-[#a8d5ee]">
                  <IdCard className="h-4 w-4" />
                </span>
                <input
                  id="dni-login"
                  type="text"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  placeholder="Ingresa tu DNI"
                  autoComplete="username"
                  disabled={submitting}
                  className="w-full rounded-md border border-[#263344] bg-[#0b1218] py-2.5 pl-9 pr-3 text-sm text-slate-50 placeholder:text-slate-500 transition-colors focus:border-[#0084c2] focus:bg-[#0f1923] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col">
              <label
                htmlFor="password-login"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Contraseña
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 flex items-center text-[#a8d5ee]">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  id="password-login"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  disabled={submitting}
                  className="w-full rounded-md border border-[#263344] bg-[#0b1218] py-2.5 pl-9 pr-10 text-sm text-slate-50 placeholder:text-slate-500 transition-colors focus:border-[#0084c2] focus:bg-[#0f1923] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  disabled={submitting}
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  className="absolute right-2 flex items-center rounded p-1 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p className="rounded-md border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-md border border-[#0084c2] bg-[#0084c2] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#0073a8] hover:bg-[#0073a8] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Ingresando...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Ingresar</span>
                </>
              )}
            </button>
          </form>

          <p className="border-t border-slate-800 pt-3.5 text-center text-xs leading-relaxed text-slate-400">
            Sistema <span className="font-semibold text-[#a8d5ee]">Progresa</span> ·{' '}
            <span>¿Olvidaste tu contraseña? Recupérala en administración</span>
          </p>
        </div>
      </main>
    </div>
  );
}