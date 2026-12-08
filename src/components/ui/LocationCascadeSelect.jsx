import React, { useState, useEffect } from 'react';
import { LocateFixed, Loader2 } from 'lucide-react';

const FALLBACK_COUNTRIES = [
  'India',
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'United Arab Emirates',
  'Singapore',
  'Germany',
];

const FALLBACK_STATES = {
  India: [
    'Bihar',
    'Delhi',
    'Maharashtra',
    'Karnataka',
    'Uttar Pradesh',
    'Tamil Nadu',
    'West Bengal',
    'Telangana',
    'Gujarat',
    'Rajasthan',
    'Kerala',
    'Punjab',
  ],
};

const FALLBACK_CITIES = {
  Bihar: ['Muzaffarpur', 'Patna', 'Gaya', 'Bhagalpur', 'Darbhanga', 'Purnia'],
  Delhi: ['New Delhi', 'Delhi', 'Dwarka', 'Rohini', 'Saket'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
  'Uttar Pradesh': ['Lucknow', 'Noida', 'Kanpur', 'Varanasi', 'Prayagraj'],
};

let cachedCountries = null;
const stateCache = {};
const cityCache = {};

export const LocationCascadeSelect = ({
  country,
  state,
  city,
  onChange,
  required = true,
  allowDetect = true,
  compact = false,
}) => {
  const [countries, setCountries] = useState(cachedCountries || FALLBACK_COUNTRIES);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState('');
  const [manualCity, setManualCity] = useState(false);

  useEffect(() => {
    if (cachedCountries) {
      setCountries(cachedCountries);
      return;
    }
    fetch('https://countriesnow.space/api/v0.1/countries/positions')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list = json?.data?.map((c) => c.name).filter(Boolean) || [];
        if (list.length > 0) {
          const sorted = Array.from(new Set(['India', ...list.sort((a, b) => a.localeCompare(b))]));
          cachedCountries = sorted;
          setCountries(sorted);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!country) {
      setStates([]);
      return;
    }
    if (stateCache[country]) {
      setStates(stateCache[country]);
      return;
    }
    setLoadingStates(true);
    fetch('https://countriesnow.space/api/v0.1/countries/states', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const raw = json?.data?.states?.map((s) => s.name).filter(Boolean) || [];
        const resolved = raw.length > 0 ? raw : FALLBACK_STATES[country] || [];
        stateCache[country] = resolved;
        setStates(resolved);
      })
      .catch(() => {
        setStates(FALLBACK_STATES[country] || []);
      })
      .finally(() => setLoadingStates(false));
  }, [country]);

  useEffect(() => {
    if (!country || !state) {
      setCities([]);
      return;
    }
    const cacheKey = `${country}__${state}`;
    if (cityCache[cacheKey]) {
      setCities(cityCache[cacheKey]);
      return;
    }
    setLoadingCities(true);
    fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country, state }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const raw = Array.isArray(json?.data) ? json.data.filter(Boolean) : [];
        const fallback = FALLBACK_CITIES[state] || [];
        const merged = Array.from(new Set([...fallback, ...raw]));
        cityCache[cacheKey] = merged;
        setCities(merged);
      })
      .catch(() => {
        setCities(FALLBACK_CITIES[state] || []);
      })
      .finally(() => setLoadingCities(false));
  }, [country, state]);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setDetectError('Location access is not supported by this browser.');
      return;
    }
    setDetecting(true);
    setDetectError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          if (!res.ok) throw new Error('Reverse geocode unavailable');
          const geo = await res.json();
          const detectedCountry = geo.countryName || 'India';
          const detectedState = geo.principalSubdivision || '';
          const detectedCity = geo.city || geo.locality || '';
          setManualCity(false);
          onChange({
            country: detectedCountry,
            state: detectedState,
            city: detectedCity,
          });
        } catch {
          setDetectError('Could not resolve address automatically. Select Country, State, and City below.');
        } finally {
          setDetecting(false);
        }
      },
      () => {
        setDetectError('Location permission denied. Please choose Country, State, and City step by step.');
        setDetecting(false);
      },
      { timeout: 10000 }
    );
  };

  const gridClass = compact ? '' : 'modal-form-grid-3';
  const compactStyle = compact ? { display: 'flex', flexDirection: 'column', gap: 10 } : { marginBottom: 0 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {allowDetect && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>
            Location (Country -&gt; State -&gt; City) {required ? '*' : ''}
          </span>
          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={detecting}
            className="btn btn-secondary btn-sm"
            style={{ padding: '4px 10px', fontSize: 11.5 }}
          >
            {detecting ? <Loader2 size={12} className="spin" /> : <LocateFixed size={12} />}
            <span>{detecting ? 'Detecting...' : 'Use Live GPS Location'}</span>
          </button>
        </div>
      )}

      {detectError && (
        <div style={{ fontSize: 11.5, color: 'var(--warning)' }}>{detectError}</div>
      )}

      <div className={gridClass} style={compactStyle}>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 700, display: 'block', marginBottom: 4, color: 'var(--text-secondary)' }}>
            1. Country {required ? '*' : ''}
          </label>
          <select
            value={country || ''}
            required={required}
            onChange={(e) => {
              setManualCity(false);
              onChange({ country: e.target.value, state: '', city: '' });
            }}
          >
            <option value="">Select Country</option>
            {country && !countries.includes(country) && <option value={country}>{country}</option>}
            {countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 700, display: 'block', marginBottom: 4, color: 'var(--text-secondary)' }}>
            2. State {loadingStates ? '(Loading...)' : required ? '*' : ''}
          </label>
          {states.length > 0 ? (
            <select
              value={state || ''}
              disabled={!country || loadingStates}
              required={required}
              onChange={(e) => {
                setManualCity(false);
                onChange({ country, state: e.target.value, city: '' });
              }}
            >
              <option value="">{!country ? 'Select Country first' : 'Select State / Province'}</option>
              {state && !states.includes(state) && <option value={state}>{state}</option>}
              {states.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              disabled={!country || loadingStates}
              required={required}
              placeholder={!country ? 'Select Country first' : 'Enter State / Province'}
              value={state || ''}
              onChange={(e) => onChange({ country, state: e.target.value, city: '' })}
            />
          )}
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
              3. City {loadingCities ? '(Loading...)' : required ? '*' : ''}
            </label>
            {cities.length > 0 && state && (
              <button
                type="button"
                onClick={() => setManualCity((m) => !m)}
                style={{ background: 'none', border: 'none', color: 'var(--accent-blue)', fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0 }}
              >
                {manualCity ? 'Use list' : 'Type city'}
              </button>
            )}
          </div>
          {!manualCity && cities.length > 0 ? (
            <select
              value={city || ''}
              disabled={!state || loadingCities}
              required={required}
              onChange={(e) => onChange({ country, state, city: e.target.value })}
            >
              <option value="">{!state ? 'Select State first' : 'Select City'}</option>
              {city && !cities.includes(city) && <option value={city}>{city}</option>}
              {cities.map((ct) => (
                <option key={ct} value={ct}>{ct}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              disabled={!state || loadingCities}
              required={required}
              placeholder={!state ? 'Select State first' : 'Enter City name'}
              value={city || ''}
              onChange={(e) => onChange({ country, state, city: e.target.value })}
            />
          )}
        </div>
      </div>
    </div>
  );
};
