import Image from 'next/image';

export const SKYLINE_IMAGE_SOURCE = 'https://gypsemna.com/product/internal-suspension-ceiling-system/';

export function skylineImage(code: string) {
  return code === 'SKY-MRH2-045' ? '/systems/skyline-rigid-moisture.png' : '/systems/skyline-rigid-regular.png';
}

export default function SkylineSystemIllustration({ code }: { code: string }) {
  return <section className="quote-panel overflow-hidden" aria-label={`${code} system drawings`}>
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3"><h2 className="text-sm font-medium">System image · {code}</h2><a className="quote-text-button text-xs" href={skylineImage(code)} target="_blank" rel="noopener noreferrer">Open full-size ↗</a></div>
    <figure className="px-5 py-4"><Image src={skylineImage(code)} width={800} height={610} alt={`Rigid suspended ceiling with ${code === 'SKY-MRH2-045' ? 'moisture-resistant' : 'regular'} gypsum board, main channels, furring channels and angle hangers`} sizes="(max-width: 768px) 100vw, 700px" className="mx-auto h-60 w-full object-contain sm:h-72" /><figcaption className="mt-3 text-center text-xs text-slate-600"><a className="underline underline-offset-2" href={SKYLINE_IMAGE_SOURCE} target="_blank" rel="noopener noreferrer">Gypsemna · Internal Suspension Ceiling System ↗</a></figcaption></figure>
    <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">Reference illustration. SKYLINE material types, metal thicknesses and spacing follow the quotation items.</p>
  </section>;
}
