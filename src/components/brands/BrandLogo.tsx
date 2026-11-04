import Image from 'next/image';

export type BrandId = 'knauf' | 'gypsemna' | 'skyline' | 'insulation';

export default function BrandLogo({ brand }: { brand: BrandId }) {
  if (brand === 'insulation') return <span className="brand-logo"><Image src="/brands/insulation.svg" alt="Insulation department" width={76} height={76} priority /></span>;
  return <span className={`brand-logo brand-logo--${brand}`}><Image src={`/brands/${brand === 'gypsemna' ? 'gypsemna.svg' : `${brand}.png`}`} alt={`${brand.toUpperCase()} logo`} width={brand === 'gypsemna' ? 67 : 500} height={brand === 'gypsemna' ? 78 : 500} priority /></span>;
}
