'use client';
import { useState } from 'react';
import Icon from './Icon';

/** One-open-at-a-time accordion. `items` is [question, answer] pairs. */
export default function Accordion({ items, idPrefix = 'faq', defaultOpen = 0 }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="faq-list">
      {items.map(([q, a], i) => (
        <div className="faq" key={q} data-open={open === i ? 'true' : 'false'}>
          <button
            className="faq__q"
            aria-expanded={open === i}
            aria-controls={`${idPrefix}-${i}`}
            onClick={() => setOpen(open === i ? -1 : i)}
          >
            {q}
            <span className="faq__icon"><Icon name="plus" sm /></span>
          </button>
          <div className="faq__a" id={`${idPrefix}-${i}`}><div><p>{a}</p></div></div>
        </div>
      ))}
    </div>
  );
}
