'use client';

import { useEffect, useState } from 'react';
import { getSite } from '@/lib/api';
import { JobSite } from '@/lib/types';
import { AppHeader } from './AppHeader';
import { SiteForm } from './SiteForm';

export function EditSiteLoader({ siteId }: { siteId: string }) {
  const [site, setSite] = useState<JobSite | null>(null);
  const [error, setError] = useState('');

  async function load() {
    setError('');
    try {
      setSite(await getSite(siteId));
    } catch (loadError) {
      setSite(null);
      setError(loadError instanceof Error ? loadError.message : 'This site could not be loaded.');
    }
  }

  useEffect(() => {
    void load();
    // siteId is the only input that should retrigger the load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId]);

  if (error) {
    return (
      <>
        <AppHeader title="Edit site" lede="The site could not be loaded for editing." />
        <div className="state" role="alert">
          <p>{error}</p>
          <button className="button" type="button" onClick={() => void load()}>
            Retry
          </button>
        </div>
      </>
    );
  }

  if (!site) {
    return (
      <div className="state" role="status">
        Loading site…
      </div>
    );
  }

  return (
    <>
      <AppHeader title={`Edit ${site.name}`} lede="Update the name, work type, or location." />
      <SiteForm site={site} />
    </>
  );
}
