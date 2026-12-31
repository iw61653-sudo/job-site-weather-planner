import { EditSiteLoader } from '@/components/EditSiteLoader';

export default async function EditSitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditSiteLoader siteId={id} />;
}
