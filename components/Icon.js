export default function Icon({ name, sm, className = '' }) {
  const cls = ['icon', sm ? 'icon--sm' : '', className].filter(Boolean).join(' ');
  return <svg className={cls} aria-hidden="true"><use href={`#i-${name}`} /></svg>;
}
