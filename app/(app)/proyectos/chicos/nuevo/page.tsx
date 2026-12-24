'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Home, ImagePlus, School, ShieldCheck, X } from 'lucide-react';
import { TarjetaProyectoChico } from '@/components/chicos/TarjetaProyectoChico';
import { Pip } from '@/components/pip/Pip';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Pill } from '@/components/ui/pill';
import { Skeleton } from '@/components/ui/skeleton';
import { darPermiso, mandarProyecto, misProyectos } from '@/lib/api/chicos';
import {
  faltaPara,
  limpio,
  motivoTexto,
  QUE_MAX,
  QUE_MIN,
  TITULO_MAX,
  type Lugar,
  type MotivoTexto,
} from '@/lib/chicos/reglas';
import { DOMAINS_CON_ACCIONES } from '@/lib/domains';
import { reencodeImage } from '@/lib/utils/image-compress';
import { cn } from '@/lib/utils/cn';
import { useSession } from '@/stores/session';
import { toast } from '@/stores/toast';

/**
 * `/proyectos/chicos/nuevo` — dos partes en el mismo teléfono: la chica o el
 * chico cuenta el proyecto, y la persona adulta lo mira y lo aprueba con su
 * clave. Hasta ese momento nada salió del teléfono.
 */

/** Por cuenta: en un teléfono compartido nadie ve el borrador de otro. */
const claveBorrador = (id: string) => `brote-chicos-borrador:${id}`;

const AVISO_TEXTO: Record<MotivoTexto, string> = {
  contacto: 'Sacá los teléfonos, correos, enlaces y nombres de redes.',
  nombre: 'No hace falta tu nombre ni el de nadie. Contalo sin nombres.',
  lugar: 'No digas dónde queda ni cómo se llama la escuela. Con «mi escuela» o «mi casa» alcanza.',
  palabra: 'Hay una palabra que no podemos publicar. Probá con otra.',
};

const ERRORES: Record<string, string> = {
  clave: 'Esa no es la clave. Si te la olvidaste, retirá el permiso desde Proyectos y dalo de nuevo.',
  demasiadas: 'Demasiados intentos seguidos. Probá en una hora.',
  tope: 'Ya mandaron 3 proyectos hoy. Mañana pueden mandar otro.',
  foto: 'No pudimos subir la foto. Probá de nuevo o mandalo sin foto.',
  nombre: 'Escribí el nombre de la persona adulta.',
  vinculo: 'Elegí qué sos de la chica o el chico.',
};

const REVISAR = [
  'No se ve la cara ni el cuerpo de nadie, tampoco de fondo.',
  'No hay nombres, uniformes, escudos ni cuadernos con datos.',
  'No se puede saber dónde queda la casa o la escuela.',
];

const TILDE = 'mt-1 h-4 w-4 shrink-0 accent-[rgb(var(--primary))]';

export default function NuevoProyectoChicoPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const profile = useSession((s) => s.profile);
  const tipo = profile?.accountType;
  const uid = profile?.id;
  const mios = useQuery({ queryKey: ['chicos', 'mios', uid], queryFn: misProyectos, enabled: tipo === 'kid' });
  const fileRef = useRef<HTMLInputElement>(null);

  const [paso, setPaso] = useState<'contar' | 'adulto'>('contar');
  const [lugar, setLugar] = useState<Lugar | null>(null);
  const [tema, setTema] = useState<string | null>(null);
  const [titulo, setTitulo] = useState('');
  const [que, setQue] = useState('');
  const [foto, setFoto] = useState<Blob | null>(null);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);

  const [nombre, setNombre] = useState('');
  const [vinculo, setVinculo] = useState('');
  const [clave, setClave] = useState('');
  const [revise, setRevise] = useState([false, false, false]);
  const [acepta, setAcepta] = useState(false);
  const [mandando, setMandando] = useState(false);

  useEffect(() => {
    if (tipo && tipo !== 'kid') router.replace('/acciones?tab=proyectos');
  }, [tipo, router]);

  // El texto queda en este teléfono: si no hay una persona adulta cerca (en la
  // escuela, por ejemplo), se termina después. La foto no se guarda.
  useEffect(() => {
    if (!uid) return;
    try {
      const b = JSON.parse(localStorage.getItem(claveBorrador(uid)) ?? 'null');
      if (!b) return;
      if (b.lugar === 'casa' || b.lugar === 'escuela') setLugar(b.lugar);
      if (DOMAINS_CON_ACCIONES.some((d) => d.slug === b.tema)) setTema(b.tema);
      setTitulo(String(b.titulo ?? '').slice(0, TITULO_MAX));
      setQue(String(b.que ?? '').slice(0, QUE_MAX));
    } catch {
      /* un borrador roto no frena nada */
    }
  }, [uid]);
  useEffect(() => {
    if (!uid || (!titulo && !que && !lugar && !tema)) return;
    try {
      localStorage.setItem(claveBorrador(uid), JSON.stringify({ lugar, tema, titulo, que }));
    } catch {
      /* sin espacio: sigue igual */
    }
  }, [uid, lugar, tema, titulo, que]);
  useEffect(
    () => () => {
      if (fotoUrl) URL.revokeObjectURL(fotoUrl);
    },
    [fotoUrl],
  );

  async function elegirFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const b = await reencodeImage(f, 1280, 0.8);
      setFoto(b);
      setFotoUrl(URL.createObjectURL(b));
    } catch {
      toast.error('No pudimos abrir esa foto', 'Probá con otra.');
    }
  }

  if (tipo !== 'kid' || mios.isLoading) return <Skeleton className="h-64 w-full" />;
  if (mios.isError)
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <Pip size={80} mood="neutral" />
        <p className="text-small text-muted-foreground">No pudimos abrir esto ahora.</p>
        <Button variant="secondary" onClick={() => void mios.refetch()}>
          Probar de nuevo
        </Button>
      </div>
    );

  const tienePermiso = !!mios.data?.permiso;
  const falta = faltaPara({ titulo, que, tema, lugar });
  const avisoTitulo = motivoTexto(titulo);
  const avisoQue = motivoTexto(que);
  const listoAdulto =
    revise.every(Boolean) && /^\d{4}$/.test(clave) && (tienePermiso || (acepta && nombre.trim().length >= 2 && !!vinculo));

  function irAlPaso(p: 'contar' | 'adulto') {
    // Lo que tildó la persona adulta vale para lo que estaba mirando, no para lo que se cambie después.
    setRevise([false, false, false]);
    setPaso(p);
    window.scrollTo(0, 0);
  }

  async function mandar() {
    if (!lugar || !tema || !uid) return;
    setMandando(true);
    const fallo = (error?: string, motivo?: string) => {
      setMandando(false);
      if (error === 'texto') {
        irAlPaso('contar');
        toast.error('Hay que cambiar algo del texto', AVISO_TEXTO[(motivo as MotivoTexto) ?? 'palabra']);
        return;
      }
      toast.error('No se mandó', ERRORES[error ?? ''] ?? 'Probá de nuevo en un rato.');
    };
    try {
      if (!tienePermiso) {
        const p = await darPermiso(nombre, vinculo, clave);
        if (!p.ok && p.error !== 'ya_hay') return fallo(p.error);
      }
      const r = await mandarProyecto({ titulo: limpio(titulo), que: limpio(que), tema, lugar, foto, clave });
      if (!r.ok) {
        // Si el permiso se dio recién, la próxima vez ya no hay que pedirlo.
        void qc.invalidateQueries({ queryKey: ['chicos', 'mios'] });
        return fallo(r.error, r.motivo);
      }
    } catch {
      return fallo();
    }
    try {
      localStorage.removeItem(claveBorrador(uid));
    } catch {
      /* nada */
    }
    await qc.invalidateQueries({ queryKey: ['chicos'] });
    toast.success('¡Listo!', 'Una persona de Brote lo mira y después se publica.');
    router.replace('/proyectos/chicos');
  }

  const volver = (
    <button
      type="button"
      onClick={() => (paso === 'adulto' ? irAlPaso('contar') : router.push('/proyectos/chicos'))}
      className="press inline-flex items-center gap-1.5 text-small font-medium text-muted-foreground"
    >
      <ArrowLeft className="h-4 w-4" /> Volver
    </button>
  );

  if (paso === 'adulto' && lugar && tema) {
    return (
      <div className="space-y-5 pb-6">
        {volver}
        <header>
          <h1 className="font-display text-h1 font-bold leading-tight">Ahora, la persona adulta</h1>
          <p className="mt-1 text-small leading-relaxed text-muted-foreground">
            {tienePermiso
              ? 'Mirá cómo va a quedar y aprobalo con tu clave.'
              : 'Esto lo lee y lo completa mamá, papá o quien te cuida.'}
          </p>
        </header>

        <TarjetaProyectoChico p={{ titulo: limpio(titulo), que: limpio(que), tema, lugar, fotoUrl }} />

        <fieldset className="space-y-2">
          <legend className="mb-2 text-small font-semibold">Revisá que</legend>
          {REVISAR.map((texto, i) => (
            <label key={texto} className="flex items-start gap-2.5 rounded-button border border-border bg-surface p-3 text-small leading-relaxed">
              <input
                type="checkbox"
                checked={revise[i]}
                onChange={(e) => setRevise((v) => v.map((x, j) => (j === i ? e.target.checked : x)))}
                className={TILDE}
              />
              <span>{texto}</span>
            </label>
          ))}
        </fieldset>

        {!tienePermiso && (
          <>
            <div className="rounded-card border border-border bg-surface p-4 shadow-soft">
              <p className="flex items-center gap-2 text-small font-semibold">
                <ShieldCheck className="h-4 w-4 text-primary" /> Qué estás permitiendo
              </p>
              <ul className="mt-2.5 space-y-1.5 text-caption leading-relaxed text-muted-foreground">
                <li>· Que esta cuenta muestre proyectos ambientales. Cada uno lo aprobás vos, con tu clave.</li>
                <li>· Una persona de Brote lo mira antes de que se publique.</li>
                <li>· Lo ven sólo otras cuentas de chicos, sin nombre. Nadie puede comentar ni escribirle.</li>
                <li>
                  · La foto pierde la ubicación antes de salir de este teléfono. No la usamos para publicidad ni con
                  inteligencia artificial.
                </li>
                <li>· Guardamos tu nombre, tu vínculo y la fecha, sólo como constancia.</li>
                <li>· Podés borrar un proyecto o retirar este permiso cuando quieras.</li>
              </ul>
            </div>
            <Field label="Tu nombre (de la persona adulta)" htmlFor="adulto-nombre">
              <Input id="adulto-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="off" maxLength={80} />
            </Field>
            <Field label="¿Qué sos de esta chica o este chico?" htmlFor="adulto-vinculo">
              <Select id="adulto-vinculo" value={vinculo} onChange={(e) => setVinculo(e.target.value)}>
                <option value="" disabled>
                  Elegí
                </option>
                <option value="madre_padre">Madre o padre</option>
                <option value="tutor">Tutor o tutora</option>
                <option value="otro_familiar">Otro familiar a cargo</option>
              </Select>
            </Field>
          </>
        )}

        <Field
          label={tienePermiso ? 'Tu clave de 4 números' : 'Elegí una clave de 4 números'}
          help={tienePermiso ? undefined : 'Sólo para vos: la vas a usar para aprobar cada proyecto.'}
          htmlFor="adulto-clave"
        >
          <Input
            id="adulto-clave"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={clave}
            onChange={(e) => setClave(e.target.value.replace(/\D/g, ''))}
            className="max-w-[10rem] tracking-[0.5em]"
          />
        </Field>

        {!tienePermiso && (
          <label className="flex items-start gap-2.5 rounded-button border border-border p-3 text-small leading-relaxed">
            <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className={TILDE} />
            <span>
              Soy la persona adulta responsable, leí esto y la{' '}
              <Link href="/legal/privacidad#s4" target="_blank" className="font-semibold text-primary underline underline-offset-2">
                política de privacidad
              </Link>
              , y doy el permiso.
            </span>
          </label>
        )}

        <Button block size="lg" variant="primary" loading={mandando} disabled={!listoAdulto} onClick={() => void mandar()}>
          <Check className="h-5 w-5" /> Aprobar y mandar
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      {volver}
      <h1 className="font-display text-h1 font-bold leading-tight">Contá tu proyecto</h1>

      <Field label="¿Dónde lo hiciste?">
        <div className="grid grid-cols-2 gap-2.5">
          {(
            [
              ['casa', 'En casa', Home],
              ['escuela', 'En la escuela', School],
            ] as const
          ).map(([v, l, Icono]) => (
            <button
              key={v}
              type="button"
              aria-pressed={lugar === v}
              onClick={() => setLugar(v)}
              className={cn(
                'press flex flex-col items-center gap-2 rounded-card border-2 p-4 text-small font-semibold',
                lugar === v ? 'border-primary bg-primary/10' : 'border-border bg-surface',
              )}
            >
              <Icono className="h-7 w-7" aria-hidden /> {l}
            </button>
          ))}
        </div>
      </Field>

      <Field label="¿Qué cuida?">
        <div className="flex flex-wrap gap-1.5">
          {DOMAINS_CON_ACCIONES.map((d) => (
            <button key={d.slug} type="button" aria-pressed={tema === d.slug} onClick={() => setTema(d.slug)}>
              <Pill color={d.color} active={tema === d.slug} size="sm">
                {d.name_es}
              </Pill>
            </button>
          ))}
        </div>
      </Field>

      <Field label="¿Cómo se llama el proyecto?" htmlFor="chico-titulo">
        <Input
          id="chico-titulo"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={TITULO_MAX}
          placeholder="Ej: La compostera del balde"
        />
        {avisoTitulo && (
          <p role="alert" className="mt-1.5 text-caption font-medium text-brote-coral">
            {AVISO_TEXTO[avisoTitulo]}
          </p>
        )}
      </Field>

      <Field
        label="¿Qué hicieron?"
        htmlFor="chico-que"
        help={limpio(que).length < QUE_MIN ? 'Con una o dos frases alcanza.' : `${que.length} de ${QUE_MAX} letras`}
      >
        <Textarea
          id="chico-que"
          value={que}
          onChange={(e) => setQue(e.target.value)}
          maxLength={QUE_MAX}
          rows={4}
          placeholder="Ej: Hicimos agujeros en un balde y pusimos cáscaras y hojas secas. En tres meses tuvimos tierra para las plantas."
        />
        {avisoQue && (
          <p role="alert" className="mt-1.5 text-caption font-medium text-brote-coral">
            {AVISO_TEXTO[avisoQue]}
          </p>
        )}
      </Field>

      <Field
        label="Una foto (si querés)"
        help="Sólo del proyecto: la planta, el balde, el cartel. Sin personas, sin nombres y sin el frente de tu casa o tu escuela."
      >
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void elegirFoto(e)} aria-label="Elegir una foto" />
        {fotoUrl ? (
          <div className="relative overflow-hidden rounded-card border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fotoUrl} alt="La foto que elegiste" className="max-h-80 w-full bg-surface-2 object-contain" />
            <button
              type="button"
              aria-label="Sacar la foto"
              onClick={() => {
                setFoto(null);
                setFotoUrl(null);
              }}
              className="press absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <Button variant="secondary" block onClick={() => fileRef.current?.click()}>
            <ImagePlus className="h-4 w-4" /> Elegir una foto
          </Button>
        )}
      </Field>

      <Button block size="lg" variant="primary" disabled={!!falta} onClick={() => irAlPaso('adulto')}>
        Seguir con una persona adulta
      </Button>
      <p className="text-center text-caption text-muted-foreground">
        ¿No hay nadie ahora? Lo que escribiste queda en este teléfono.
      </p>
    </div>
  );
}
