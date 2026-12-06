import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient.js';
import {
  Megaphone,
  Calendar,
  UserCheck,
  Search,
  Pin,
  ChevronRight,
  ArrowLeft,
  Loader2,
  FileText,
  X,
} from 'lucide-react';

type CategoriaComunicado = 'Todos' | 'Dirección' | 'Académico' | 'Administrativo';
type PrioridadComunicado = 'Importante' | 'Normal';

interface ComunicadoItem {
  id: string;
  titulo: string;
  resumen: string;
  contenido: string;
  remitente: string;
  cargo: string;
  categoria: Exclude<CategoriaComunicado, 'Todos'>;
  prioridad: PrioridadComunicado;
  fecha: string;
  fijado?: boolean;
  adjuntoUrl?: string | null;
}

const COMUNICADOS_EJEMPLO: ComunicadoItem[] = [
  {
    id: 'com-1',
    titulo: 'Cronograma de cierre del periodo académico y entrega de actas',
    resumen:
      'Se comunica a los estudiantes los plazos oficiales para regularización de entregables y verificación de promedios.',
    contenido:
      'Estimados estudiantes, Dirección Académica informa que la recepción de actividades pendientes y subsanaciones se realizará conforme al cronograma institucional vigente. Les solicitamos revisar con anticipación sus promedios por curso y reportar cualquier observación a través de los canales oficiales antes del cierre de actas.',
    remitente: 'Dirección Académica',
    cargo: 'Comunicado Oficial',
    categoria: 'Dirección',
    prioridad: 'Importante',
    fecha: '05 Dic 2026',
    fijado: true,
    adjuntoUrl: null,
  },
  {
    id: 'com-2',
    titulo: 'Actualización de horarios y aulas para sesiones prácticas',
    resumen:
      'Verifique los ambientes asignados para talleres y laboratorios antes de asistir a su jornada programada.',
    contenido:
      'Con el fin de ordenar el flujo en pabellones y laboratorios, algunas sesiones prácticas han sido organizadas por grupos y turnos. Recuerde revisar su horario actualizado en la plataforma y presentarse con puntualidad.',
    remitente: 'Coordinación Académica',
    cargo: 'Gestión de Cursos',
    categoria: 'Académico',
    prioridad: 'Normal',
    fecha: '02 Dic 2026',
    fijado: false,
    adjuntoUrl: null,
  },
  {
    id: 'com-3',
    titulo: 'Orientación sobre emisión de constancias y trámites administrativos',
    resumen:
      'Indicaciones para solicitar certificados, constancias de estudios y verificar estados de trámite en el sistema.',
    contenido:
      'Los trámites documentarios se atienden siguiendo el orden de registro en el módulo correspondiente. Verifique que sus datos personales y de matrícula estén correctos para evitar demoras en la emisión.',
    remitente: 'Secretaría General',
    cargo: 'Trámites y Registros',
    categoria: 'Administrativo',
    prioridad: 'Normal',
    fecha: '28 Nov 2026',
    fijado: false,
    adjuntoUrl: null,
  },
];

function normalizarCategoria(valor: unknown): Exclude<CategoriaComunicado, 'Todos'> {
  const texto = String(valor || '').toLowerCase();
  if (texto.includes('direc')) return 'Dirección';
  if (texto.includes('acad') || texto.includes('docent') || texto.includes('curso')) {
    return 'Académico';
  }
  return 'Administrativo';
}

export default function ComunicadosView() {
  const [comunicados, setComunicados] = useState<ComunicadoItem[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [busqueda, setBusqueda] = useState<string>('');
  const [categoriaActiva, setCategoriaActiva] = useState<CategoriaComunicado>('Todos');
  const [seleccionado, setSeleccionado] = useState<ComunicadoItem | null>(null);
  const [comunicadoMovil, setComunicadoMovil] = useState<ComunicadoItem | null>(null);
  const [esMovil, setEsMovil] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  // Detecta si está en pantalla de celular (< 768px)
  useEffect(() => {
    const actualizarTamano = () => {
      const movil = window.innerWidth < 768;
      setEsMovil(movil);
      if (!movil) {
        setComunicadoMovil(null);
      }
    };

    window.addEventListener('resize', actualizarTamano);
    return () => window.removeEventListener('resize', actualizarTamano);
  }, []);

  useEffect(() => {
    async function cargarComunicados() {
      try {
        setCargando(true);

        const { data, error } = await supabase
          .from('comunicados')
          .select('*')
          .eq('activo', true)
          .order('fijado', { ascending: false })
          .order('created_at', { ascending: false });

        if (!error && Array.isArray(data) && data.length > 0) {
          const mapeados: ComunicadoItem[] = data.map(
            (item: Record<string, unknown>, idx: number) => {
              const cuerpo =
                (item.contenido as string) ||
                (item.mensaje as string) ||
                (item.descripcion as string) ||
                'Sin detalle adicional.';

              const resumenTexto =
                (item.resumen as string) ||
                (cuerpo.length > 135 ? `${cuerpo.slice(0, 135).trim()}...` : cuerpo);

              const fechaRaw = item.fecha || item.fecha_publicacion || item.created_at;
              let fechaFormateada = 'Reciente';
              if (fechaRaw) {
                const parsed = new Date(String(fechaRaw));
                fechaFormateada = Number.isNaN(parsed.getTime())
                  ? String(fechaRaw)
                  : parsed.toLocaleDateString('es-PE', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    });
              }

              const esImportante =
                Boolean(item.importante) ||
                String(item.prioridad || '').toLowerCase() === 'importante' ||
                String(item.prioridad || '').toLowerCase() === 'urgente';

              return {
                id: String(item.id ?? `com-${idx}`),
                titulo:
                  (item.titulo as string) ||
                  (item.asunto as string) ||
                  'Comunicado Institucional',
                resumen: resumenTexto,
                contenido: cuerpo,
                remitente:
                  (item.remitente as string) ||
                  (item.autor as string) ||
                  'Dirección General',
                cargo: (item.cargo as string) || 'Comunicado Oficial',
                categoria: normalizarCategoria(item.categoria || item.area || item.tipo),
                prioridad: esImportante ? 'Importante' : 'Normal',
                fecha: fechaFormateada,
                fijado: Boolean(item.fijado) || esImportante,
                adjuntoUrl: (item.adjunto_url as string) || (item.archivo_url as string) || null,
              };
            }
          );

          setComunicados(mapeados);
          setSeleccionado(mapeados[0]);
        } else {
          setComunicados(COMUNICADOS_EJEMPLO);
          setSeleccionado(COMUNICADOS_EJEMPLO[0]);
        }
      } catch {
        setComunicados(COMUNICADOS_EJEMPLO);
        setSeleccionado(COMUNICADOS_EJEMPLO[0]);
      } finally {
        setCargando(false);
      }
    }

    cargarComunicados();
  }, []);

  // Soporta la flecha atrás del celular/navegador cuando está viendo un comunicado en móvil
  useEffect(() => {
    const manejarPopState = () => {
      if (comunicadoMovil) {
        setComunicadoMovil(null);
      }
    };

    window.addEventListener('popstate', manejarPopState);
    return () => window.removeEventListener('popstate', manejarPopState);
  }, [comunicadoMovil]);

  const alSeleccionarComunicado = (item: ComunicadoItem) => {
    setSeleccionado(item);
    if (window.innerWidth < 768) {
      window.history.pushState({ comunicadoMovilId: item.id }, '');
      setComunicadoMovil(item);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const volverEnMovil = () => {
    if (window.history.state?.comunicadoMovilId) {
      window.history.back();
    } else {
      setComunicadoMovil(null);
    }
  };

  const filtrados = comunicados.filter((c) => {
    const coincideCategoria =
      categoriaActiva === 'Todos' || c.categoria === categoriaActiva;
    const q = busqueda.trim().toLowerCase();
    const coincideTexto =
      !q ||
      c.titulo.toLowerCase().includes(q) ||
      c.resumen.toLowerCase().includes(q) ||
      c.remitente.toLowerCase().includes(q);
    return coincideCategoria && coincideTexto;
  });

  const categorias: CategoriaComunicado[] = [
    'Todos',
    'Dirección',
    'Académico',
    'Administrativo',
  ];

  // VISTA EXCLUSIVA EN CELULAR: Solo el comunicado abierto + flecha para regresar
  if (esMovil && comunicadoMovil) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={volverEnMovil}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#111C26] hover:border-[#0084C2] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-[#A8D5EE]" />
          <span>Volver a comunicados</span>
        </button>

        <article className="rounded-lg border border-slate-800 bg-[#111C26] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#002B45] border border-[#0084C2]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#A8D5EE]">
                {comunicadoMovil.categoria}
              </span>
              {comunicadoMovil.prioridad === 'Importante' && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <Pin className="h-3 w-3" />
                  Importante
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1 text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              {comunicadoMovil.fecha}
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-white leading-snug">
              {comunicadoMovil.titulo}
            </h2>
            <p className="text-xs text-slate-400">
              Emitido por:{' '}
              <span className="font-semibold text-slate-200">
                {comunicadoMovil.remitente}
              </span>{' '}
              ({comunicadoMovil.cargo})
            </p>
          </div>

          <div className="rounded-md border border-slate-800 bg-[#0B1218] p-4 text-xs leading-relaxed text-slate-300 whitespace-pre-line">
            {comunicadoMovil.contenido}
          </div>

          {comunicadoMovil.adjuntoUrl && (
            <div className="pt-1">
              <a
                href={comunicadoMovil.adjuntoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-[#0084C2] hover:bg-[#0073A8] px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                <FileText className="h-4 w-4" />
                <span>Ver documento adjunto</span>
              </a>
            </div>
          )}
        </article>
      </div>
    );
  }

  // VISTA NORMAL (PC / LAPTOP DIVIDIDA + LISTADO EN MÓVIL)
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-slate-800 bg-[#111C26] p-4 sm:p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#0084C2]/40 bg-[#002B45] text-[#A8D5EE]">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Comunicados Oficiales
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Avisos emitidos por Dirección y áreas administrativas para el seguimiento estudiantil.
            </p>
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar comunicado o remitente..."
            className="w-full rounded-md border border-slate-700/80 bg-[#0B1218] py-1.5 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-[#0084C2] focus:outline-none transition-colors"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111C26] p-1">
          {categorias.map((cat) => {
            const activa = categoriaActiva === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaActiva(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activa
                    ? 'bg-[#002B45] text-white border border-[#0084C2]/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-medium text-slate-400">
          {filtrados.length} aviso(s)
        </span>
      </div>

      {cargando ? (
        <div className="rounded-lg border border-slate-800 bg-[#111C26] flex flex-col items-center justify-center gap-2 py-16 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-[#0084C2]" />
          <span className="text-xs font-medium">Cargando comunicados...</span>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-[#111C26] p-8 text-center text-xs text-slate-400">
          No hay comunicados que coincidan con el filtro seleccionado.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12 items-start">
          {/* Columna izquierda: Listado */}
          <div className="md:col-span-6 space-y-3">
            {filtrados.map((item) => {
              const estaActivo = !esMovil && seleccionado?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => alSeleccionarComunicado(item)}
                  className={`w-full text-left rounded-lg border p-4 sm:p-5 transition-all cursor-pointer ${
                    estaActivo
                      ? 'border-[#0084C2] bg-[#111C26] border-l-4 border-l-[#0084C2]'
                      : 'border-slate-800 bg-[#111C26] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded bg-[#002B45] border border-[#0084C2]/30 px-2 py-0.5 font-semibold text-[#A8D5EE]">
                        {item.categoria}
                      </span>

                      {item.prioridad === 'Importante' && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 font-semibold text-amber-300">
                          <Pin className="h-3 w-3" />
                          Importante
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 text-slate-400 shrink-0">
                      <Calendar className="h-3 w-3 text-slate-500" />
                      {item.fecha}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-sm sm:text-base font-bold text-white leading-snug">
                    {item.titulo}
                  </h3>

                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {item.resumen}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5 truncate font-medium text-slate-300">
                      <UserCheck className="h-3.5 w-3.5 text-[#A8D5EE] shrink-0" />
                      <span className="truncate">{item.remitente}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A8D5EE] shrink-0">
                      <span>Leer</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Columna derecha (PC / Tablet): Lector lateral */}
          {seleccionado && (
            <div className="hidden md:block md:col-span-6 rounded-lg border border-slate-800 bg-[#111C26] p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap text-[11px]">
                    <span className="rounded bg-[#002B45] border border-[#0084C2]/30 px-2.5 py-0.5 font-semibold text-[#A8D5EE]">
                      {seleccionado.categoria}
                    </span>
                    {seleccionado.prioridad === 'Importante' && (
                      <span className="rounded bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 font-semibold text-amber-300">
                        Aviso Destacado
                      </span>
                    )}
                    <span className="text-slate-400">· {seleccionado.fecha}</span>
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-white leading-snug pt-1">
                    {seleccionado.titulo}
                  </h3>

                  <p className="text-xs text-slate-400">
                    Emitido por:{' '}
                    <span className="font-semibold text-slate-200">
                      {seleccionado.remitente}
                    </span>{' '}
                    ({seleccionado.cargo})
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSeleccionado(null)}
                  title="Cerrar detalle"
                  className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-md border border-slate-800 bg-[#0B1218] p-4 text-xs sm:text-sm leading-relaxed text-slate-300 whitespace-pre-line">
                {seleccionado.contenido}
              </div>

              {seleccionado.adjuntoUrl && (
                <div className="pt-1">
                  <a
                    href={seleccionado.adjuntoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-md bg-[#0084C2] hover:bg-[#0073A8] px-4 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Ver documento adjunto</span>
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}