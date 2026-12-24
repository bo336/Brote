'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { TarjetaProyectoChico } from '@/components/chicos/TarjetaProyectoChico';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { Actualizar, Cargando, ErrorCarga, Etiqueta, PageHeader, Pestanas, Vacio, hace, num } from '@/components/panel/ui';
import { CUENTA } from '@/lib/api/admin';
import { adminChicos, adminChicosResolver, type ProyectoRevision } from '@/lib/api/chicos';
import type { MotivoRechazo } from '@/lib/chicos/reglas';
import { toast } from '@/stores/toast';

/**
 * `/panel/chicos` — los proyectos de los chicos, antes de que se vean. No
 * muestra quién lo mandó: para decidir alcanza con el texto y la foto.
 */

type Filtro = 'en_revision' | 'publicado' | 'rechazado';

const MOTIVOS: { v: MotivoRechazo; t: string }[] = [
  { v: 'se_ve_gente', t: 'Se ve a una persona' },
  { v: 'datos_personales', t: 'Tiene un nombre o un dato personal' },
  { v: 'se_ve_el_lugar', t: 'Se puede saber dónde es' },
  { v: 'no_es_ambiental', t: 'No es un proyecto ambiental' },
  { v: 'no_se_entiende', t: 'No se entiende' },
  { v: 'otro', t: 'Otro motivo' },
];
const REVISAR = [
  'No se ve a ninguna persona, ni de fondo',
  'No hay nombres, escudos, uniformes ni patentes',
  'No se puede saber dónde queda',
];
const DENUNCIA: Record<string, string> = {
  se_ve_gente: 'se ve a alguien',
  datos_personales: 'datos personales',
  feo: 'es feo',
  otro: 'otra cosa',
};

function Fila({ p, onListo }: { p: ProyectoRevision; onListo: () => void }) {
  const [ok, setOk] = useState([false, false, false]);
  const [motivo, setMotivo] = useState<MotivoRechazo | ''>('');
  const [ocupado, setOcupado] = useState(false);
  // Una foto que no cargó no se puede aprobar sin verla.
  const fotoSinVer = !!p.foto && !p.fotoUrl;

  async function resolver(publicar: boolean) {
    setOcupado(true);
    const r = await adminChicosResolver(CUENTA, p, publicar, motivo || undefined);
    setOcupado(false);
    if (!r.ok) return toast.error('No se pudo', r.error);
    toast.success(publicar ? 'Publicado' : 'No se publica');
    onListo();
  }

  return (
    <TarjetaProyectoChico
      p={p}
      estado={
        <div className="flex flex-wrap items-center gap-2">
          {p.estado === 'en_revision' && <Etiqueta tono="atencion">Por revisar</Etiqueta>}
          {p.estado === 'publicado' && <Etiqueta tono="ok">Publicado</Etiqueta>}
          {p.estado === 'rechazado' && <Etiqueta>No publicado</Etiqueta>}
          {p.denunciado && <Etiqueta tono="mal">Denunciado: {p.denuncias.map((d) => DENUNCIA[d]).join(', ')}</Etiqueta>}
          <span className="text-caption text-muted-foreground">{hace(p.created_at)}</span>
        </div>
      }
      pie={
        p.estado === 'rechazado' ? (
          <p className="text-caption text-muted-foreground">
            Motivo: {MOTIVOS.find((m) => m.v === p.motivo)?.t}. Se borra a los 30 días.
          </p>
        ) : (
          <div className="space-y-3 border-t border-border pt-3">
            {p.estado === 'en_revision' && (
              <>
                {fotoSinVer && (
                  <p className="text-caption font-medium text-brote-coral">La foto no cargó. Actualizá antes de decidir.</p>
                )}
                {REVISAR.map((t, i) => (
                  <label key={t} className="flex items-start gap-2 text-small">
                    <input
                      type="checkbox"
                      checked={ok[i]}
                      onChange={(e) => setOk((v) => v.map((x, j) => (j === i ? e.target.checked : x)))}
                      className="mt-1 h-4 w-4 shrink-0"
                    />
                    {t}
                  </label>
                ))}
                <Button
                  block
                  size="sm"
                  variant="primary"
                  loading={ocupado}
                  disabled={!ok.every(Boolean) || fotoSinVer}
                  onClick={() => void resolver(true)}
                >
                  Publicar
                </Button>
              </>
            )}
            <div className="space-y-2">
              <Select aria-label="Motivo para no publicar" value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoRechazo)}>
                <option value="" disabled>
                  Motivo para no publicar
                </option>
                {MOTIVOS.map((m) => (
                  <option key={m.v} value={m.v}>
                    {m.t}
                  </option>
                ))}
              </Select>
              <Button block size="sm" variant="secondary" disabled={!motivo || ocupado} onClick={() => void resolver(false)}>
                {p.estado === 'publicado' ? 'Sacar' : 'No publicar'}
              </Button>
            </div>
          </div>
        )
      }
    />
  );
}

export default function ChicosPanelPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['panel', 'chicos'], queryFn: () => adminChicos(CUENTA) });
  const [filtro, setFiltro] = useState<Filtro>('en_revision');
  const filas = (q.data?.proyectos ?? []).filter((p) => p.estado === filtro);

  function listo() {
    void q.refetch();
    void qc.invalidateQueries({ queryKey: ['panel', 'pendientes'] });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Comunidad"
        title="Proyectos de chicos"
        description={`Nada se ve hasta que lo aprobás acá. Una persona adulta ya lo aprobó con su clave; vos sos la segunda mirada. Ante la duda, no lo publiques.${q.data ? ` Cuentas con permiso: ${num(q.data.permisos)}.` : ''}`}
        actions={<Actualizar onClick={() => void q.refetch()} cargando={q.isFetching} />}
      />
      <Pestanas
        valor={filtro}
        onCambiar={setFiltro}
        opciones={[
          { value: 'en_revision', label: 'Por revisar' },
          { value: 'publicado', label: 'Publicados' },
          { value: 'rechazado', label: 'No publicados' },
        ]}
      />
      {q.isLoading ? (
        <Cargando />
      ) : q.isError ? (
        <ErrorCarga onReintentar={() => void q.refetch()} />
      ) : filas.length === 0 ? (
        <Vacio>{filtro === 'en_revision' ? 'No hay nada para revisar.' : 'Nada por acá.'}</Vacio>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filas.map((p) => (
            <Fila key={`${p.id}-${p.estado}`} p={p} onListo={listo} />
          ))}
        </div>
      )}
    </div>
  );
}
