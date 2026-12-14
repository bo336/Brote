'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';

import { Actualizar, Cargando, ErrorCarga, Etiqueta, PageHeader, Pestanas, Section, Stat, StatGrid, Tabla, Td, Th, Vacio, fecha, num, type Tono } from '@/components/panel/ui';
import { usePanelPass } from '@/components/panel/PanelPass';
import { adminEmpresaSinCobro, adminEmpresasTodas, type EmpresaFila } from '@/lib/api/admin';
import { useToastStore } from '@/stores/toast';

/**
 * `/panel/empresas` — todas las empresas y tiendas registradas, las que venden
 * en el Mercado y las que mejoran su impacto, con lo que le falta a cada una y el
 * acceso libre (0152): dejar que una abra y publique sin Mercado Pago, para
 * pruebas o para ofrecerle publicar gratis a negocios conocidos al empezar.
 *
 * Esto lo ve y lo decide sólo la dueña de Brote: el panel es sólo de su cuenta y
 * la base no deja leer la marca a nadie más. La empresa no se entera.
 */

type Filtro = 'todas' | 'venden' | 'mejoran' | 'libres';

const OBJETIVO: Record<string, string> = {
  vender: 'Vende en el Mercado',
  mejorar: 'Mejora su impacto',
  ambos: 'Las dos cosas',
};

const ESTADO: Record<string, { texto: string; tono: Tono }> = {
  draft: { texto: 'Borrador', tono: 'neutro' },
  submitted: { texto: 'Pidió entrar', tono: 'atencion' },
  in_review: { texto: 'En revisión', tono: 'atencion' },
  approved: { texto: 'Aprobada', tono: 'ok' },
  suspended: { texto: 'Suspendida', tono: 'mal' },
  rejected: { texto: 'Rechazada', tono: 'mal' },
  closed: { texto: 'Cerrada', tono: 'neutro' },
};

const FALTA: Record<string, string> = {
  revision: 'Que el equipo la apruebe',
  tienda: 'Datos de la tienda',
  compromiso: 'Compromisos con foto',
  prueba: 'Prueba verde',
  mercado_pago: 'Vincular Mercado Pago',
  terminos: 'Aceptar los términos',
  suscripcion: 'Suscripción',
};

const SUSCRIPCION: Record<string, string> = {
  pendiente: 'Pendiente',
  activa: 'Activa',
  en_gracia: 'En gracia',
  pausada: 'Pausada',
  cancelada: 'Cancelada',
  vencida: 'Vencida',
};

const vende = (e: EmpresaFila) => e.objetivo === 'vender' || e.objetivo === 'ambos';
const mejora = (e: EmpresaFila) => e.objetivo === 'mejorar' || e.objetivo === 'ambos';

export default function EmpresasPage() {
  const { pass } = usePanelPass();
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<Filtro>('todas');

  const q = useQuery({ queryKey: ['panel', 'empresas'], queryFn: () => adminEmpresasTodas(pass) });

  const cambiar = useMutation({
    mutationFn: ({ id, activar, nota }: { id: string; activar: boolean; nota?: string }) => adminEmpresaSinCobro(pass, id, activar, nota),
    onSuccess: (ok, v) => {
      useToastStore.getState().push(
        ok
          ? { variant: 'success', title: v.activar ? 'Acceso libre dado' : 'Acceso libre quitado' }
          : { variant: 'error', title: 'No se pudo cambiar' },
      );
      void qc.invalidateQueries({ queryKey: ['panel', 'empresas'] });
    },
  });

  const filas = useMemo(() => q.data ?? [], [q.data]);
  const visibles = useMemo(
    () =>
      filas.filter((e) =>
        filtro === 'venden' ? vende(e) : filtro === 'mejoran' ? mejora(e) : filtro === 'libres' ? e.sin_cobro : true,
      ),
    [filas, filtro],
  );

  const cabecera = (
    <PageHeader
      eyebrow="Empresas y Mercado"
      title="Todas las empresas"
      description="Las que venden en el Mercado y las que mejoran su impacto, con lo que le falta a cada una."
      actions={<Actualizar onClick={() => void q.refetch()} cargando={q.isFetching} />}
    />
  );
  if (q.isError || (q.isFetched && !q.data)) return <div>{cabecera}<ErrorCarga onReintentar={() => void q.refetch()} /></div>;
  if (!q.data) return <div>{cabecera}<Cargando /></div>;

  const conteo = {
    todas: filas.length,
    venden: filas.filter(vende).length,
    mejoran: filas.filter(mejora).length,
    libres: filas.filter((e) => e.sin_cobro).length,
  };

  function alternar(e: EmpresaFila) {
    if (e.sin_cobro) {
      cambiar.mutate({ id: e.id, activar: false });
      return;
    }
    // Una nota opcional, para acordarse después por qué se la dejó libre.
    const nota = window.prompt(`Acceso libre para "${e.nombre}". Una nota para vos (opcional, por ejemplo "prueba interna" o "negocio amigo"):`, '');
    if (nota === null) return;
    cambiar.mutate({ id: e.id, activar: true, nota });
  }

  return (
    <div>
      {cabecera}
      <div className="space-y-6">
        <StatGrid>
          <Stat label="Registradas" value={num(conteo.todas)} />
          <Stat label="Venden en el Mercado" value={num(conteo.venden)} />
          <Stat label="Mejoran su impacto" value={num(conteo.mejoran)} />
          <Stat label="Con acceso libre" value={num(conteo.libres)} hint="Sin pasar por Mercado Pago" />
        </StatGrid>

        <Section
          title="Empresas"
          description="Acceso libre: la empresa abre su tienda y publica sin vincular Mercado Pago ni suscribirse. Todo lo demás se le sigue pidiendo. Ella no ve que existe."
          sinPadding
        >
          <div className="px-5 pt-3">
            <Pestanas
              valor={filtro}
              onCambiar={setFiltro}
              opciones={[
                { value: 'todas', label: `Todas · ${conteo.todas}` },
                { value: 'venden', label: `Venden · ${conteo.venden}` },
                { value: 'mejoran', label: `Mejoran · ${conteo.mejoran}` },
                { value: 'libres', label: `Acceso libre · ${conteo.libres}` },
              ]}
            />
          </div>
          {visibles.length === 0 ? (
            <Vacio>No hay empresas en esta lista.</Vacio>
          ) : (
            <Tabla minimo={980}>
              <thead>
                <tr>
                  <Th>Empresa</Th>
                  <Th>Qué hace</Th>
                  <Th>Estado</Th>
                  <Th>Mercado Pago</Th>
                  <Th>Suscripción</Th>
                  <Th derecha>Publicados</Th>
                  <Th>Le falta</Th>
                  <Th>Acceso libre</Th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((e) => {
                  const estado = ESTADO[e.status] ?? { texto: e.status, tono: 'neutro' as Tono };
                  return (
                    <tr key={e.id} className="hover:bg-surface-2/50">
                      <Td>
                        <Link href={`/panel/negocios/${e.id}`} className="font-semibold hover:underline">
                          {e.nombre}
                        </Link>
                        <p className="text-caption text-muted-foreground">
                          {e.duenio ?? 'Sin dueño'} · desde {fecha(e.created_at)}
                          {e.demo ? ' · de demostración' : ''}
                        </p>
                      </Td>
                      <Td>{OBJETIVO[e.objetivo] ?? e.objetivo}</Td>
                      <Td>
                        <Etiqueta tono={estado.tono}>{estado.texto}</Etiqueta>
                        {e.activa_at && <p className="mt-1 text-caption text-muted-foreground">Tienda abierta</p>}
                      </Td>
                      <Td>{vende(e) ? e.mp ? <Etiqueta tono="ok">Vinculada</Etiqueta> : <span className="text-muted-foreground">No</span> : '—'}</Td>
                      <Td>
                        {e.suscripcion ? (
                          <Etiqueta tono={e.suscripcion === 'activa' ? 'ok' : e.suscripcion === 'en_gracia' || e.suscripcion === 'pendiente' ? 'atencion' : 'neutro'}>
                            {SUSCRIPCION[e.suscripcion] ?? e.suscripcion}
                          </Etiqueta>
                        ) : (
                          <span className="text-muted-foreground">Ninguna</span>
                        )}
                      </Td>
                      <Td derecha>{num(e.publicados)}</Td>
                      <Td>
                        {e.falta.length === 0 ? (
                          <span className="text-muted-foreground">{vende(e) && !e.activa_at ? 'Nada: puede abrir' : '—'}</span>
                        ) : (
                          <span className="text-small">{e.falta.map((f) => FALTA[f] ?? f).join(' · ')}</span>
                        )}
                      </Td>
                      <Td>
                        <button
                          type="button"
                          onClick={() => alternar(e)}
                          disabled={cambiar.isPending}
                          aria-pressed={e.sin_cobro}
                          className={
                            e.sin_cobro
                              ? 'inline-flex items-center gap-1.5 rounded-pill bg-brote-green/15 px-3 py-1 text-caption font-semibold text-brote-green hover:bg-brote-green/25'
                              : 'inline-flex items-center gap-1.5 rounded-pill border border-border px-3 py-1 text-caption font-semibold text-muted-foreground hover:bg-surface-2 hover:text-foreground'
                          }
                        >
                          <KeyRound className="h-3.5 w-3.5" aria-hidden />
                          {e.sin_cobro ? 'Quitar' : 'Dar'}
                        </button>
                        {e.sin_cobro && e.sin_cobro_nota && <p className="mt-1 text-caption text-muted-foreground">{e.sin_cobro_nota}</p>}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Tabla>
          )}
        </Section>
      </div>
    </div>
  );
}
