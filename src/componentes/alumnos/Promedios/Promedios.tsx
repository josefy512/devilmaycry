import React, { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient.js';
import {
  TrendingUp,
  Minus,
  TrendingDown,
  Loader2,
  Award,
} from 'lucide-react';

interface FilaPromedio {
  id: string;
  curso: string;
  act1: number | null;
  act2: number | null;
  promedio: number | null;
  comentario: string;
}

const DATOS_EJEMPLO_PROMEDIOS: FilaPromedio[] = [
  {
    id: '1',
    curso: 'Desarrollo Web PWA',
    act1: 17,
    act2: 18,
    promedio: 17.5,
    comentario: 'Buen dominio práctico en componentes y entregas puntuales.',
  },
  {
    id: '2',
    curso: 'Bases de Datos',
    act1: 13,
    act2: 12,
    promedio: 12.5,
    comentario: 'Reforzar consultas SQL y normalización para mejorar el promedio.',
  },
  {
    id: '3',
    curso: 'Proyecto de Investigación e Innovación Tecnológica',
    act1: 9,
    act2: 10,
    promedio: 9.5,
    comentario: 'Pendiente subsanar observaciones de la matriz metodológica.',
  },
];

function calcularPromedio(act1: number | null, act2: number | null, promGuardado?: number | null): number | null {
  if (typeof promGuardado === 'number' && !Number.isNaN(promGuardado)) {
    return Number(promGuardado.toFixed(1));
  }
  if (act1 !== null && act2 !== null) {
    return Number(((act1 + act2) / 2).toFixed(1));
  }
  if (act1 !== null) return Number(act1.toFixed(1));
  if (act2 !== null) return Number(act2.toFixed(1));
  return null;
}

function renderIndicadorPromedio(promedio: number | null) {
  if (promedio === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
        <Minus className="h-3.5 w-3.5" />
        <span>--</span>
      </span>
    );
  }

  // Regla del esquema:
  // > 15: flecha hacia arriba
  // 11 a 14: flecha al medio
  // 0 a 10: flecha hacia abajo
  if (promedio > 15) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
        <span>{promedio.toFixed(1)}</span>
        <TrendingUp className="h-4 w-4 text-emerald-400" />
      </span>
    );
  }

  if (promedio >= 11 && promedio <= 14.9) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-200">
        <span>{promedio.toFixed(1)}</span>
        <Minus className="h-4 w-4 text-amber-300" />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/35 bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-300">
      <span>{promedio.toFixed(1)}</span>
      <TrendingDown className="h-4 w-4 text-rose-400" />
    </span>
  );
}

export default function Promedios() {
  const [filas, setFilas] = useState<FilaPromedio[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);

  useEffect(() => {
    async function cargarPromedios() {
      try {
        setCargando(true);

        const [{ data: cursosData }, { data: califData }] = await Promise.all([
          supabase.from('cursos').select('*'),
          supabase.from('calificaciones').select('*'),
        ]);

        if (cursosData && cursosData.length > 0) {
          const construidas: FilaPromedio[] = cursosData.map(
            (c: Record<string, unknown>, index: number) => {
              const cursoId = c.id;
              const nombreCurso =
                (c.nombre_curso as string) ||
                (c.nombre as string) ||
                `Curso ${index + 1}`;

              const notasCurso = Array.isArray(califData)
                ? califData.filter(
                    (n: Record<string, unknown>) =>
                      n.curso_id === cursoId || n.curso === nombreCurso
                  )
                : [];

              const n1 =
                notasCurso[0]?.nota !== undefined
                  ? Number(notasCurso[0].nota)
                  : notasCurso[0]?.act1 !== undefined
                  ? Number(notasCurso[0].act1)
                  : null;

              const n2 =
                notasCurso[1]?.nota !== undefined
                  ? Number(notasCurso[1].nota)
                  : notasCurso[0]?.act2 !== undefined
                  ? Number(notasCurso[0].act2)
                  : null;

              const promGuardado =
                notasCurso[0]?.promedio !== undefined
                  ? Number(notasCurso[0].promedio)
                  : null;

              const promedioCalculado = calcularPromedio(n1, n2, promGuardado);

              const comentarioTexto =
                (notasCurso[0]?.comentario as string) ||
                (notasCurso[0]?.observacion as string) ||
                (promedioCalculado === null
                  ? 'Sin calificación registrada aún.'
                  : promedioCalculado > 15
                  ? 'Desempeño destacado en las actividades.'
                  : promedioCalculado >= 11
                  ? 'Aprobado en rango regular.'
                  : 'Requiere refuerzo y recuperación.');

              return {
                id: String(cursoId ?? index),
                curso: nombreCurso,
                act1: n1 !== null && !Number.isNaN(n1) ? n1 : null,
                act2: n2 !== null && !Number.isNaN(n2) ? n2 : null,
                promedio: promedioCalculado,
                comentario: comentarioTexto,
              };
            }
          );

          setFilas(construidas);
        } else {
          setFilas(DATOS_EJEMPLO_PROMEDIOS);
        }
      } catch {
        setFilas(DATOS_EJEMPLO_PROMEDIOS);
      } finally {
        setCargando(false);
      }
    }

    cargarPromedios();
  }, []);

  return (
    <div className="space-y-4">
      {/* Cabecera PROMEDIOS */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-slate-800 bg-[#111C26] p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#0084C2]/40 bg-[#002B45] text-[#A8D5EE]">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold uppercase tracking-wide text-white sm:text-lg">
              PROMEDIOS
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Consolidado de actividades, promedio por curso y comentarios del docente.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-emerald-300">
            <TrendingUp className="h-3.5 w-3.5" /> &gt; 15
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-amber-200">
            <Minus className="h-3.5 w-3.5" /> 11 – 14
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-rose-300">
            <TrendingDown className="h-3.5 w-3.5" /> 0 – 10
          </span>
        </div>
      </div>

      {/* Tabla siguiendo el esquema */}
      <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#111C26]">
        {cargando ? (
          <div className="flex flex-col items-center justify-center gap-2 py-14 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-[#0084C2]" />
            <span className="text-xs font-medium">Cargando promedios...</span>
          </div>
        ) : (
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              {/* Fila superior de agrupaciones: ACTIVIDADES y COMENTARIOS */}
              <tr className="border-b border-slate-800 bg-[#0B1218] text-[11px] font-bold uppercase tracking-wider text-[#A8D5EE]">
                <th className="border-r border-slate-800 px-4 py-2"></th>
                <th
                  colSpan={2}
                  className="border-r border-slate-800 px-4 py-2 text-center"
                >
                  ACTIVIDADES
                </th>
                <th className="border-r border-slate-800 px-4 py-2 text-center"></th>
                <th className="px-4 py-2 text-center">COMENTARIOS</th>
              </tr>

              {/* Subcabecera de columnas */}
              <tr className="border-b border-slate-800 bg-[#0F1923] text-[11px] font-bold uppercase tracking-wider text-slate-300">
                <th className="border-r border-slate-800 px-4 py-3">CURSO</th>
                <th className="w-24 border-r border-slate-800 px-3 py-3 text-center">
                  ACT1
                </th>
                <th className="w-24 border-r border-slate-800 px-3 py-3 text-center">
                  ACT2
                </th>
                <th className="w-36 border-r border-slate-800 px-3 py-3 text-center">
                  PROMEDIO
                </th>
                <th className="px-4 py-3">COMENTARIOS</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800">
              {filas.map((fila) => (
                <tr
                  key={fila.id}
                  className="transition-colors hover:bg-[#0F1923]/80"
                >
                  <td className="border-r border-slate-800 px-4 py-3.5 font-semibold text-white">
                    {fila.curso}
                  </td>

                  <td className="border-r border-slate-800 px-3 py-3.5 text-center font-mono text-sm text-slate-200">
                    {fila.act1 !== null ? fila.act1 : '—'}
                  </td>

                  <td className="border-r border-slate-800 px-3 py-3.5 text-center font-mono text-sm text-slate-200">
                    {fila.act2 !== null ? fila.act2 : '—'}
                  </td>

                  <td className="border-r border-slate-800 px-3 py-3.5 text-center">
                    {renderIndicadorPromedio(fila.promedio)}
                  </td>

                  <td className="px-4 py-3.5 text-slate-300">
                    {fila.comentario}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}