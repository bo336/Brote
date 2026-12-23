import type { ReactNode } from 'react';
import { Home, School } from 'lucide-react';
import { DomainIcon } from '@/components/icons/DomainIcon';
import { getDomainColor, getDomainName, type DomainSlug } from '@/lib/domains';
import type { Lugar } from '@/lib/chicos/reglas';

/**
 * Un proyecto de chicos. No dice de quién es: no hay nombre, ni perfil, ni
 * comentarios. Lo usan la galería, «los tuyos», la vista de la persona adulta y
 * el panel, así todos miran exactamente lo mismo.
 */
export function TarjetaProyectoChico({
  p,
  estado,
  pie,
}: {
  p: { titulo: string; que: string; tema: string; lugar: Lugar; fotoUrl: string | null };
  estado?: ReactNode;
  pie?: ReactNode;
}) {
  const Donde = p.lugar === 'casa' ? Home : School;
  return (
    <article className="overflow-hidden rounded-card border border-border bg-surface shadow-soft">
      {p.fotoUrl ? (
        // Entera, sin recortar: quien la aprueba tiene que ver también los bordes.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.fotoUrl} alt="" className="max-h-[70vh] w-full bg-surface-2 object-contain" />
      ) : (
        <div
          className="flex h-24 w-full items-center justify-center"
          style={{ backgroundColor: `${getDomainColor(p.tema)}22`, color: getDomainColor(p.tema) }}
          aria-hidden
        >
          <DomainIcon domain={p.tema as DomainSlug} className="h-10 w-10" />
        </div>
      )}
      <div className="space-y-2 p-4">
        {estado}
        <h3 className="break-words font-display text-h3 font-bold leading-tight">{p.titulo}</h3>
        <p className="break-words text-small leading-relaxed text-muted-foreground">{p.que}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Donde className="h-3.5 w-3.5" aria-hidden /> {p.lugar === 'casa' ? 'En casa' : 'En la escuela'}
          </span>
          <span>{getDomainName(p.tema)}</span>
        </p>
        {pie}
      </div>
    </article>
  );
}
