'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, FileText, Layers, Plus, ChevronDown } from 'lucide-react';
import Navbar from './Navbar';
import { useAuth } from '@/lib/auth/AuthContext';

export default function DeskShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { permissions } = useAuth();
  if (pathname === '/login') {
    return <main id="main-content" className="login-screen">{children}</main>;
  }
  const reports = pathname.startsWith('/reports');
  const insulation = pathname.startsWith('/insulation');
  const skyline = pathname.startsWith('/skyline');
  const brandHome = pathname === '/' || pathname === '/gypsemna';
  const overview = insulation ? '/insulation' : skyline ? '/skyline' : '/knauf';
  const quotes = insulation ? '/insulation/quotes' : skyline ? '/skyline/quotes' : '/quotes';
  const newQuote = insulation ? '/insulation/new' : skyline ? '/skyline/new' : '/quotes/new';
  const catalog = skyline ? '/skyline/catalog' : '/catalog';
  const fullPage = pathname.endsWith('/print') || brandHome;
  return <div className="app-bento-canvas desk-shell"><Navbar onToggle={() => setMobileOpen(value => !value)} expanded={mobileOpen} showToggle={!fullPage} />
    <div className={`desk-body ${fullPage ? 'desk-body-full' : ''}`}>
      {!fullPage && <><button hidden={!mobileOpen} className="desk-sidebar-backdrop no-print" aria-label="Close navigation" onClick={() => setMobileOpen(false)} /><aside id="desk-sidebar" className={`desk-sidebar no-print ${mobileOpen ? 'is-open' : ''}`}>
        <div className="desk-workspace-title"><span className="desk-workspace-icon"><FileText size={16} /></span><span>{reports ? 'All quotations' : insulation ? 'INSULATION' : skyline ? 'SKYLINE' : 'KNAUF'}</span><ChevronDown size={14} className="ml-auto" /></div>
        <p className="desk-sidebar-label">Workspace</p>
        <nav aria-label="Main navigation">{(reports ? [{href:'/',label:'All divisions',icon:LayoutGrid},{href:'/reports',label:'Register & Reports',icon:FileText}] : [{href:'/',label:'All divisions',icon:LayoutGrid},{href:overview,label:'Overview',icon:LayoutGrid},{href:quotes,label:'Quotation',icon:FileText},...(!insulation ? [{href:catalog,label:'Systems and Item Prices',icon:Layers}] : []),{href:'/reports',label:'Register & Reports',icon:FileText}]).map(({href,label,icon:Icon}) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} aria-current={((href === '/' || href === overview) ? pathname === href : pathname.startsWith(href)) ? 'page' : undefined} className="desk-nav-link"><Icon size={16} /><span>{label}</span></Link>)}</nav>
        {!reports && <p className="desk-sidebar-label mt-7">Shortcuts</p>}{!reports && permissions?.canCreateQuote !== false && <Link className="desk-nav-link" href={newQuote} onClick={() => setMobileOpen(false)}><Plus size={16} /> New Quotation</Link>}
        <div className="desk-sidebar-company">Al Namariq<span>{reports ? 'All division' : insulation ? 'INSULATION' : skyline ? 'SKYLINE' : 'KNAUF'} quotations</span></div>
      </aside></>}
      <main id="main-content" className="desk-main">{children}</main>
    </div>
  </div>;
}
