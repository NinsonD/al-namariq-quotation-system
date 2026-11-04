import { requirePageUser } from '@/lib/auth/security';
import SkylineCatalog from '@/components/skyline/SkylineCatalog';

export default async function SkylineCatalogPage() {
  await requirePageUser();
  return <SkylineCatalog />;
}
