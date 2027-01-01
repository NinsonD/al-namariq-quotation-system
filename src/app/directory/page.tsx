import Link from 'next/link';
import {requirePageUser} from '@/lib/auth/security';
import DirectoryEditor from '@/components/quotation/DirectoryEditor';
import PageHeader from '@/components/layout/PageHeader';

export const dynamic='force-dynamic';
export default async function DirectoryPage(){
 const user=await requirePageUser();
 if(user.role!=='ADMIN')return <div className="space-y-4"><PageHeader title="Quotation directories"/><p className="quote-panel p-5">Only administrators can manage customer and product records.</p><Link href="/" className="quote-text-button">Back to quotations</Link></div>;
 return <div className="space-y-5"><PageHeader title="Customers and product prices" subtitle="These records are copied into a quotation only when selected."/><DirectoryEditor/></div>;
}
