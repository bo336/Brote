import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils/cn';

/**
 * El aviso corto de que Brote es la plataforma y no quien publica ni quien
 * vende. Va donde pasa cada cosa: al entrar, en la Plaza y en el Mercado. Es un
 * resumen: lo que vale está en la cláusula 7 de los Términos, a la que enlaza.
 */
export function AvisoPlataforma({
  donde,
  className,
}: {
  donde: 'acceso' | 'plaza' | 'mercado';
  className?: string;
}) {
  const t = useTranslations('aviso');
  return (
    <p className={cn('text-caption leading-relaxed text-muted-foreground', className)}>
      {t(donde)}{' '}
      <Link
        href="/legal/terminos#s7"
        prefetch={false}
        className="font-medium underline decoration-border underline-offset-2 hover:text-foreground"
      >
        {t('enlace')}
      </Link>
    </p>
  );
}
