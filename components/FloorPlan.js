import { pitchCodes } from '@/lib/events';

// Category colours for the floor plan (matches category ids in the database).
const COLOURS = { 1: '#a8323e', 2: '#2b5444', 3: '#d9a441', 4: '#5a4a8a', 5: '#2f6f8f' };

// A simple site plan: rows of chalets around a central walkway.
// Booked pitches are coloured by category; free pitches are dashed.
export default function FloorPlan({ layout, stalls, categories, highlight }) {
  const byPitch = Object.fromEntries((stalls || []).filter((s) => s.pitch_code).map((s) => [s.pitch_code, s]));
  const rows = layout?.rows || ['A', 'B', 'C'];
  const codes = pitchCodes(layout);
  const cols = layout?.cols || 8;

  return (
    <figure className="floorplan card">
      <div className="fp-grid" style={{ gridTemplateColumns: `auto repeat(${cols}, minmax(0, 1fr))` }}>
        {rows.map((r, ri) => (
          <div key={r} className="fp-row" style={{ display: 'contents' }}>
            <div className="fp-label">Row {r}</div>
            {codes
              .filter((c) => c.startsWith(r) && /^\d+$/.test(c.slice(r.length)))
              .map((code) => {
                const s = byPitch[code];
                return (
                  <div
                    key={code}
                    className={`fp-pitch ${s ? 'taken' : 'free'} ${highlight === code ? 'hl' : ''}`}
                    style={s ? { background: COLOURS[s.category_id] || '#2b5444' } : undefined}
                    title={s ? `${code}: ${s.name}` : `${code}: free`}
                  >
                    <span className="fp-code">{code}</span>
                    {s && <span className="fp-name">{s.name}</span>}
                  </div>
                );
              })}
            {ri === 0 && rows.length > 1 && (
              <div className="fp-walk" style={{ gridColumn: `1 / span ${cols + 1}` }}>
                Main walkway
              </div>
            )}
          </div>
        ))}
      </div>
      {/* Phone-width alternative: the same pitches as a list, so nothing is cut off. */}
      <div className="fp-list" aria-label="Site plan as a list">
        {rows.map((r) => (
          <div key={r} className="fp-list-row">
            <h3>Row {r}</h3>
            <ul>
              {codes
                .filter((c) => c.startsWith(r) && /^\d+$/.test(c.slice(r.length)))
                .map((code) => {
                  const s = byPitch[code];
                  return (
                    <li key={code} className={`${s ? 'taken' : 'free'} ${highlight === code ? 'hl' : ''}`}>
                      <i style={s ? { background: COLOURS[s.category_id] || '#2b5444' } : undefined} className={s ? '' : 'free-swatch'} />
                      <b>{code}</b> {s ? s.name : 'Free'}
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </div>
      {categories && (
        <figcaption className="fp-legend">
          {categories.map((c) => (
            <span key={c.id}>
              <i style={{ background: COLOURS[c.id] || '#2b5444' }} /> {c.name}
            </span>
          ))}
          <span>
            <i className="free-swatch" /> Free pitch
          </span>
        </figcaption>
      )}
    </figure>
  );
}
