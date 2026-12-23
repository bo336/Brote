'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProyectosChicos } from '@/components/chicos/ProyectosChicos';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from '@/stores/session';

/** `/proyectos/chicos` — sólo para cuentas de chicos; el resto va a los proyectos con gente. */
export default function ProyectosChicosPage() {
  const router = useRouter();
  const tipo = useSession((s) => s.profile?.accountType);
  useEffect(() => {
    if (tipo && tipo !== 'kid') router.replace('/acciones?tab=proyectos');
  }, [tipo, router]);
  if (tipo !== 'kid') return <Skeleton className="h-64 w-full" />;
  return <ProyectosChicos />;
}
