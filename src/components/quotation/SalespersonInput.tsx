'use client';

import { useEffect, useId, useState } from 'react';

export default function SalespersonInput({ value, onChange, className = 'quote-input mt-2' }: { value: string; onChange: (value: string) => void; className?: string }) {
  const id = useId();
  const [names, setNames] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/quotations/salespeople', { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('Could not load names'); return response.json(); })
      .then(data => setNames(Array.isArray(data.names) ? data.names : []))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);
  return <><input aria-label="Salesperson" className={className} list={id} maxLength={150} value={value} onChange={event => onChange(event.target.value)} placeholder="Choose or enter a name" /><datalist id={id}>{names.map(name => <option key={name} value={name} />)}</datalist>{failed && <span className="block text-xs text-amber-700">Saved names could not be loaded; you can still enter a name.</span>}</>;
}
