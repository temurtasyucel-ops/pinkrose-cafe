import type { ReactNode } from 'react';
import { catalog } from '@/db/store';
import { seed } from '@/lib/seed';
import { BrandPageChrome } from '@/components/catalog-storefront';

export default async function BrandPageShell({ children }: { children: ReactNode }) {
  const current = await catalog().catch(() => null);
  return <BrandPageChrome catalog={current || seed}>{children}</BrandPageChrome>;
}
