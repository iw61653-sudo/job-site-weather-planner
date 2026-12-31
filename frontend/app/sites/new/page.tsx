import { AppHeader } from '@/components/AppHeader';
import { SiteForm } from '@/components/SiteForm';

export default function NewSitePage() {
  return (
    <>
      <AppHeader
        title="Add a job site"
        lede="Search for a place, then save the site. The browser never calls the weather service directly."
      />
      <SiteForm />
    </>
  );
}
