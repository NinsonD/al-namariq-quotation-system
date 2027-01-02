import type {UserRole} from '@/lib/auth/permissions';
const hints:Record<UserRole,string>={
 ADMIN:'Administrator: you can edit prices, manage directories and change quotation status.',
 ESTIMATOR:'Estimator: you can prepare quotations and edit product quantities and prices.',
 SALES:'Sales: you can prepare customer details. Ask an administrator or estimator to change products and prices.',
 VIEWER:'Viewer: you can open and export saved quotations and view reports. Editing is unavailable.',
};
export default function RoleHint({role}:{role?:UserRole}){return role?<p className="text-xs text-slate-600">{hints[role]}</p>:null;}
