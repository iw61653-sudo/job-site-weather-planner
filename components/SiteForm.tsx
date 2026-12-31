'use client';

import { FormEvent, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiError, createSite, updateSite } from '@/lib/api';
import { FieldErrors, JobSite, PlaceSuggestion, WorkType } from '@/lib/types';
import { LocationSearch } from './LocationSearch';

function placeFromSite(site?: JobSite): PlaceSuggestion | null {
  if (!site) {
    return null;
  }
  return {
    id: site.id,
    name: site.location.label,
    label: site.location.label,
    latitude: site.location.latitude,
    longitude: site.location.longitude,
    timezone: site.location.timezone,
    country: site.location.country,
    admin1: site.location.admin1,
  };
}

export function SiteForm({ site }: { site?: JobSite }) {
  const router = useRouter();
  const submitting = useRef(false);
  const [name, setName] = useState(site?.name ?? '');
  const [workType, setWorkType] = useState<WorkType>(site?.workType ?? 'roofing');
  const [place, setPlace] = useState<PlaceSuggestion | null>(placeFromSite(site));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) {
      return;
    }

    const nextErrors: FieldErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Enter a site name.';
    }
    if (!place) {
      nextErrors.location = 'Choose a location from the suggestions.';
    }
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0 || !place) {
      return;
    }

    submitting.current = true;
    setBusy(true);
    const payload = {
      name: name.trim(),
      workType,
      location: {
        label: place.label,
        latitude: place.latitude,
        longitude: place.longitude,
        timezone: place.timezone,
        country: place.country ?? undefined,
        admin1: place.admin1 ?? undefined,
      },
    };

    try {
      const saved = site ? await updateSite(site.id, payload) : await createSite(payload);
      router.push(`/sites/${saved.id}`);
      router.refresh();
    } catch (error) {
      submitting.current = false;
      setBusy(false);
      if (error instanceof ApiError) {
        setErrors(error.fieldErrors);
        setFormError(Object.keys(error.fieldErrors).length > 0 ? '' : error.message);
      } else {
        setFormError('The site could not be saved.');
      }
    }
  }

  return (
    <form className="panel form-grid" onSubmit={onSubmit} noValidate>
      {formError ? (
        <div className="state" role="alert">
          <p>{formError}</p>
        </div>
      ) : null}

      <div>
        <label htmlFor="site-name">Site name</label>
        <input
          id="site-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((current) => ({ ...current, name: '' }));
          }}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'site-name-error' : undefined}
        />
        {errors.name ? (
          <p className="field-error" id="site-name-error">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="work-type">Type of work</label>
        <select
          id="work-type"
          value={workType}
          onChange={(event) => setWorkType(event.target.value as WorkType)}
          aria-invalid={Boolean(errors.workType)}
          aria-describedby={errors.workType ? 'work-type-error' : undefined}
        >
          <option value="roofing">Roofing</option>
          <option value="concrete">Concrete</option>
          <option value="crane">Crane work</option>
        </select>
        {errors.workType ? (
          <p className="field-error" id="work-type-error">
            {errors.workType}
          </p>
        ) : null}
      </div>

      <LocationSearch
        value={place}
        onSelect={(next) => {
          setPlace(next);
          if (next) {
            setErrors((current) => ({ ...current, location: '' }));
          }
        }}
        error={errors.location || errors['location.label'] || errors['location.timezone']}
      />

      <div className="actions">
        <button className="button" type="submit" disabled={busy}>
          {busy ? 'Saving…' : site ? 'Save changes' : 'Add site'}
        </button>
      </div>
    </form>
  );
}
