'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';

const REGIONS = [
  ['all', 'All'], ['north', 'North'], ['west', 'West'], ['central', 'Central'],
  ['east', 'East'], ['northeast', 'North-East'], ['south', 'South'],
];

const LOCATIONS = [
  ['Andaman & Nicobar Islands', 'south'], ['Andhra Pradesh', 'south'], ['Arunachal Pradesh', 'northeast'],
  ['Assam', 'northeast'], ['Bihar', 'east'], ['Chandigarh', 'north'], ['Chhattisgarh', 'central'],
  ['Dadra & Nagar Haveli and Daman & Diu', 'west'], ['Delhi', 'north'], ['Goa', 'west'],
  ['Gujarat', 'west'], ['Haryana', 'north'], ['Himachal Pradesh', 'north'], ['Jammu & Kashmir', 'north'],
  ['Jharkhand', 'east'], ['Karnataka', 'south'], ['Kerala', 'south'], ['Ladakh', 'north'],
  ['Lakshadweep', 'south'], ['Madhya Pradesh', 'central'], ['Maharashtra', 'west'], ['Manipur', 'northeast'],
  ['Meghalaya', 'northeast'], ['Mizoram', 'northeast'], ['Nagaland', 'northeast'], ['Odisha', 'east'],
  ['Puducherry', 'south'], ['Punjab', 'north'], ['Rajasthan', 'north'], ['Sikkim', 'northeast'],
  ['Tamil Nadu', 'south'], ['Telangana', 'south'], ['Tripura', 'northeast'], ['Uttar Pradesh', 'north'],
  ['Uttarakhand', 'north'], ['West Bengal', 'east'],
];

export default function Locations() {
  const [region, setRegion] = useState('all');
  const [term, setTerm] = useState('');

  const shown = useMemo(() => {
    const q = term.trim().toLowerCase();
    return LOCATIONS.filter(([name, r]) =>
      (region === 'all' || r === region) && (!q || name.toLowerCase().includes(q)));
  }, [region, term]);

  return (
    <section className="section hm-india" aria-labelledby="india-title">
      <div className="container">
        <div className="section-intro section-intro--split">
          <div>
            <p className="kicker"><span className="kicker__mark"><Icon name="globe" sm /></span>PAN India service</p>
            <h2 id="india-title" data-reveal>Serving customers across India</h2>
          </div>
          <p data-reveal>
            Our consultation runs on a digital process, so you can apply from any part of the country.
          </p>
        </div>

        <div className="hm-india__bar">
          <div className="search-field">
            <Icon name="search" sm />
            <input
              type="search"
              placeholder="Search locations"
              aria-label="Search locations"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
          <div className="chip-row" role="group" aria-label="Filter by region">
            {REGIONS.map(([key, label]) => (
              <button
                className="chip"
                key={key}
                aria-pressed={region === key}
                onClick={() => setRegion(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <p className="hm-india__count">
          {shown.length === LOCATIONS.length
            ? 'Showing all locations'
            : `Showing ${shown.length} of ${LOCATIONS.length} locations`}
        </p>

        {shown.length > 0 ? (
          <div className="hm-india__grid">
            {shown.map(([name]) => (
              <span className="loc" key={name}><Icon name="pin" sm />{name}</span>
            ))}
          </div>
        ) : (
          <div className="hm-india__empty">
            <h3>No match for &ldquo;{term}&rdquo;.</h3>
            <p>
              Our consultation is available across India, so you can still apply. Contact us if
              you&rsquo;d like to confirm.
            </p>
            <Link className="btn btn--primary" href="/contact">
              Contact us<Icon name="arrow" className="btn__arrow" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
