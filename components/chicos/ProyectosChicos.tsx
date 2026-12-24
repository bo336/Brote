'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Flag, Plus, ShieldCheck, Sprout, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { TarjetaProyectoChico } from '@/components/chicos/TarjetaProyectoChico';
import {
  borrarProyecto,
  denunciarProyecto,
  galeriaChicos,
  misProyectos,
  retirarPermiso,
  type MiProyecto,
  type ProyectoGaleria,
} from '@/lib/api/chicos';
import type { MotivoDenuncia, MotivoRechazo } from '@/lib/chicos/reglas';
import { useSession } from '@/stores/session';
import { toast } from '@/stores/toast';

const POR_QUE: Record<MotivoRechazo, string> = {
  se_ve_gente: 'En la foto se ve a una persona. Probá con una foto sólo del proyecto.',
  datos_personales: 'Había un nombre o un dato personal.',
  se_ve_el_lugar: 'Se podía saber dónde queda tu casa o tu escuela.',
  no_es_ambiental: 'No vimos cómo ayuda al ambiente. Contanos más.',
  no_se_entiende: 'No se entendía bien qué hicieron. Contalo de nuevo.',
  otro: 'Esta vez no lo pudimos publicar.',
};

const DENUNCIAS: { v: MotivoDenuncia; t: string }[] = [
  { v: 'se_ve_gente', t: 'Se ve a una persona' },
  { v: 'datos_personales', t: 'Dice un nombre, un teléfono o un lugar' },
  { v: 'feo', t: 'Es feo o me hizo sentir mal' },
  { v: 'otro', t: 'Otra cosa' },
];

function Estado({ p }: { p: MiProyecto }) {
  if (p.estado === 'publicado')
    return (
      <p className="inline-flex items-center gap-1.5 text-caption font-semibold text-hecho">
        <Sprout className="h-4 w-4" aria-hidden /> Ya se ve en Brote
      </p>
    );
  if (p.estado === 'en_revision')
    return (
      <p className="inline-flex items-center gap-1.5 text-caption font-semibold text-muted-foreground">
        <Clock className="h-4 w-4" aria-hidden /> Lo está mirando el equipo de Brote
      </p>
    );
  return (
    <p className="rounded-button bg-surface-2 p-2.5 text-caption leading-relaxed">
      <strong>No se publicó.</strong> {POR_QUE[p.motivo ?? 'otro']}
    </p>
  );
}

/**
 * «Proyectos» para una cuenta de chico: los suyos y los de otros chicos. No se
 * le muestran los encuentros en persona, que son con gente que no conoce.
 */
export function ProyectosChicos() {
  const userId = useSession((s) => s.profile?.id);
  const qc = useQueryClient();
  const mios = useQuery({ queryKey: ['chicos', 'mios', userId], queryFn: misProyectos, enabled: !!userId });
  const galeria = useQuery({ queryKey: ['chicos', 'galeria', userId], queryFn: galeriaChicos, enabled: !!userId });
  const [denunciar, setDenunciar] = useState<ProyectoGaleria | null>(null);
  const [borrar, setBorrar] = useState<MiProyecto | null>(null);
  const [retirar, setRetirar] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  async function hacer(accion: () => Promise<{ ok: boolean }>, listo: string, cuerpo?: string) {
    setOcupado(true);
    const r = await accion().catch(() => ({ ok: false }));
    setOcupado(false);
    if (!r.ok) return toast.error('No se pudo', 'Probá de nuevo en un rato.');
    setDenunciar(null);
    setBorrar(null);
    setRetirar(false);
    toast.success(listo, cuerpo);
    void qc.invalidateQueries({ queryKey: ['chicos'] });
  }

  const otros = (galeria.data ?? []).filter((p) => !p.mio);
  const propios = mios.data?.proyectos ?? [];

  return (
    <div className="space-y-8">
      <section className="rounded-card border border-lugar-proyectos/30 bg-lugar-proyectos/[0.08] p-5">
        <h2 className="font-display text-h2 font-bold leading-tight">Mostrá lo que hiciste</h2>
        <p className="mt-1.5 text-small leading-relaxed text-muted-foreground">
          Una huerta, una compostera, un tacho para el papel… en tu casa o en tu escuela. Una persona adulta lo aprueba con
          vos.
        </p>
        <Button variant="primary" asChild className="mt-4">
          <Link href="/proyectos/chicos/nuevo">
            <Plus className="h-4 w-4" /> Mostrar mi proyecto
          </Link>
        </Button>
      </section>

      {propios.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-h3 font-bold">Los tuyos</h2>
          {propios.map((p) => (
            <TarjetaProyectoChico
              key={p.id}
              p={p}
              estado={<Estado p={p} />}
              pie={
                <Button size="sm" variant="ghost" onClick={() => setBorrar(p)} className="-ml-2">
                  <Trash2 className="h-4 w-4" /> Borrar
                </Button>
              }
            />
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-h3 font-bold">Lo que hicieron otros chicos y chicas</h2>
        {galeria.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : galeria.isError ? (
          <EmptyState
            message="No pudimos traer los proyectos."
            action={
              <Button variant="secondary" onClick={() => void galeria.refetch()}>
                Probar de nuevo
              </Button>
            }
          />
        ) : otros.length === 0 ? (
          <EmptyState message="Todavía no hay ninguno. ¡El tuyo puede ser el primero!" />
        ) : (
          otros.map((p) => (
            <TarjetaProyectoChico
              key={p.id}
              p={p}
              pie={
                <Button size="sm" variant="ghost" onClick={() => setDenunciar(p)} className="-ml-2 text-muted-foreground">
                  <Flag className="h-4 w-4" /> Avisar que algo está mal
                </Button>
              }
            />
          ))
        )}
      </section>

      {mios.data?.permiso && (
        <section className="rounded-card border border-border p-4">
          <h2 className="flex items-center gap-2 text-small font-semibold">
            <ShieldCheck className="h-4 w-4" aria-hidden /> Para la persona adulta
          </h2>
          <p className="mt-1 text-caption leading-relaxed text-muted-foreground">
            Diste permiso para mostrar proyectos en esta cuenta. Lo podés retirar cuando quieras: se borran todos los
            proyectos y sus fotos. Si te olvidaste la clave, retiralo y dalo de nuevo.
          </p>
          <Button size="sm" variant="secondary" className="mt-3" onClick={() => setRetirar(true)}>
            Retirar el permiso
          </Button>
        </section>
      )}

      <Sheet
        open={!!denunciar}
        onOpenChange={(o) => !o && setDenunciar(null)}
        title="¿Qué está mal?"
        description="Lo escondemos enseguida y lo mira una persona de Brote. Nadie sabe que avisaste."
      >
        <div className="grid gap-2 pb-2">
          {DENUNCIAS.map((d) => (
            <Button
              key={d.v}
              block
              variant="secondary"
              disabled={ocupado}
              onClick={() =>
                denunciar && void hacer(() => denunciarProyecto(denunciar.id, d.v), '¡Gracias por avisar!', 'Ya lo escondimos.')
              }
            >
              {d.t}
            </Button>
          ))}
        </div>
      </Sheet>

      <Sheet
        open={!!borrar}
        onOpenChange={(o) => !o && setBorrar(null)}
        title="¿Borrar este proyecto?"
        description="Se va para siempre, con su foto."
      >
        <div className="grid gap-2 pb-2">
          <Button
            block
            variant="danger"
            loading={ocupado}
            onClick={() => borrar && void hacer(() => borrarProyecto(borrar.id), 'Borrado')}
          >
            Sí, borrarlo
          </Button>
          <Button block variant="secondary" onClick={() => setBorrar(null)}>
            No, dejarlo
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={retirar}
        onOpenChange={setRetirar}
        title="¿Retirar el permiso?"
        description="Se borran ahora todos los proyectos de esta cuenta y sus fotos."
      >
        <div className="grid gap-2 pb-2">
          <Button
            block
            variant="danger"
            loading={ocupado}
            onClick={() => void hacer(retirarPermiso, 'Permiso retirado', 'Borramos los proyectos y las fotos.')}
          >
            Retirar y borrar todo
          </Button>
          <Button block variant="secondary" onClick={() => setRetirar(false)}>
            Volver
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
