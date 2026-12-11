import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { usePlatform } from '../../context/PlatformContext';
import { getPlotPrototype } from '../../utils/plotPrototypes';
import {
  Users,
  UserPlus,
  Search,
  CheckCircle2,
  Clock,
  Receipt,
  Plus,
  TrendingUp,
  BarChart3,
  Download,
  Printer,
  Briefcase,
  Building2,
  Wallet,
  ArrowUpRight,
  X,
  Phone,
  Mail,
  ShieldCheck,
  PieChart,
  Layers,
} from 'lucide-react';

// ==========================================
// TYPES FOR STAFF & EXPENSES MODULES
// ==========================================
interface StaffMember {
  id: string;
  developerId: string;
  fullName: string;
  roleTitle: string;
  department: 'Sales & CRM' | 'Finance & Audit' | 'Civil Engineering' | 'Estate Operations' | 'Legal & Title';
  estateAssigned: string;
  email: string;
  phone: string;
  monthlySalaryNgn: number;
  status: 'ACTIVE' | 'ON_LEAVE';
  joinedDate: string;
}

interface ExpenseEntry {
  id: string;
  developerId: string;
  voucherRef: string;
  title: string;
  category:
    | 'Civil Infrastructure'
    | 'Legal & FCDA Title'
    | 'Marketing & Leads'
    | 'Payroll & Commissions'
    | 'Security & Solar';
  vendor: string;
  estateName: string;
  amountNgn: number;
  date: string;
  status: 'PAID' | 'APPROVED' | 'PENDING_APPROVAL';
}

const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'stf_01',
    developerId: 'dev_velvet',
    fullName: 'Engr. Ibrahim Danjuma',
    roleTitle: 'Chief Civil & Site Engineer',
    department: 'Civil Engineering',
    estateAssigned: 'Velvet Villa Estate',
    email: 'ibrahim.danjuma@velvetvilla.ng',
    phone: '+234 803 442 1190',
    monthlySalaryNgn: 950000,
    status: 'ACTIVE',
    joinedDate: '2024-03-10',
  },
  {
    id: 'stf_02',
    developerId: 'dev_velvet',
    fullName: 'Amina Bello-Sule',
    roleTitle: 'Head of Sales & Allocations',
    department: 'Sales & CRM',
    estateAssigned: 'Velvet Villa Estate',
    email: 'amina.sule@velvetvilla.ng',
    phone: '+234 809 318 7721',
    monthlySalaryNgn: 780000,
    status: 'ACTIVE',
    joinedDate: '2024-05-01',
  },
  {
    id: 'stf_03',
    developerId: 'dev_velvet',
    fullName: 'Chidi Okonkwo, ACA',
    roleTitle: 'Senior Finance & Reconciliation Officer',
    department: 'Finance & Audit',
    estateAssigned: 'Velvet Villa Estate',
    email: 'chidi.okonkwo@velvetvilla.ng',
    phone: '+234 805 612 4409',
    monthlySalaryNgn: 850000,
    status: 'ACTIVE',
    joinedDate: '2024-06-14',
  },
  {
    id: 'stf_04',
    developerId: 'dev_velvet',
    fullName: 'Barr. Hadiza Garba',
    roleTitle: 'Estate Legal & AGIS Perfection Counsel',
    department: 'Legal & Title',
    estateAssigned: 'Velvet Villa Estate',
    email: 'hadiza.garba@velvetvilla.ng',
    phone: '+234 812 908 3310',
    monthlySalaryNgn: 900000,
    status: 'ACTIVE',
    joinedDate: '2024-08-22',
  },
  {
    id: 'stf_05',
    developerId: 'dev_velvet',
    fullName: 'Samuel Okafor',
    roleTitle: 'Estate Operations & Security Supervisor',
    department: 'Estate Operations',
    estateAssigned: 'Velvet Villa Estate',
    email: 'samuel.okafor@velvetvilla.ng',
    phone: '+234 816 209 5518',
    monthlySalaryNgn: 520000,
    status: 'ACTIVE',
    joinedDate: '2025-01-12',
  },
  {
    id: 'stf_06',
    developerId: 'dev_velvet',
    fullName: 'Zainab Lawal',
    roleTitle: 'Client Relations & Inspection Coordinator',
    department: 'Sales & CRM',
    estateAssigned: 'Velvet Villa Estate',
    email: 'zainab.lawal@velvetvilla.ng',
    phone: '+234 807 441 9980',
    monthlySalaryNgn: 460000,
    status: 'ON_LEAVE',
    joinedDate: '2025-04-03',
  },
  {
    id: 'stf_07',
    developerId: 'dev_lovegate',
    fullName: 'Engr. Victor Adeyemi',
    roleTitle: 'Project Infrastructure Manager',
    department: 'Civil Engineering',
    estateAssigned: 'Love Gate Estate',
    email: 'victor.adeyemi@lovegate.ng',
    phone: '+234 803 771 2309',
    monthlySalaryNgn: 820000,
    status: 'ACTIVE',
    joinedDate: '2024-09-01',
  },
  {
    id: 'stf_08',
    developerId: 'dev_lovegate',
    fullName: 'Grace Nwachukwu',
    roleTitle: 'Lead Sales & Broker Coordinator',
    department: 'Sales & CRM',
    estateAssigned: 'Love Gate Estate',
    email: 'grace.n@lovegate.ng',
    phone: '+234 806 551 0982',
    monthlySalaryNgn: 640000,
    status: 'ACTIVE',
    joinedDate: '2024-11-15',
  },
];

const INITIAL_EXPENSES: ExpenseEntry[] = [
  {
    id: 'exp_01',
    developerId: 'dev_velvet',
    voucherRef: 'VCH-2026-401',
    title: 'Phase 2 Asphalt Paving — Central 15m Dual Boulevard',
    category: 'Civil Infrastructure',
    vendor: 'Julius & Apex Civil Works Ltd',
    estateName: 'Velvet Villa Estate',
    amountNgn: 14500000,
    date: '2026-11-28',
    status: 'PAID',
  },
  {
    id: 'exp_02',
    developerId: 'dev_velvet',
    voucherRef: 'VCH-2026-408',
    title: 'AGIS / FCDA Cadastral Recertification & TDP Survey Stamping',
    category: 'Legal & FCDA Title',
    vendor: 'Abuja Geographic Info Systems (AGIS)',
    estateName: 'Velvet Villa Estate',
    amountNgn: 3850000,
    date: '2026-12-01',
    status: 'PAID',
  },
  {
    id: 'exp_03',
    developerId: 'dev_velvet',
    voucherRef: 'VCH-2026-412',
    title: '30-Unit Hybrid Solar Streetlight Installation (Sector A & B)',
    category: 'Security & Solar',
    vendor: 'SolGrid Energy Nigeria',
    estateName: 'Velvet Villa Estate',
    amountNgn: 6200000,
    date: '2026-12-04',
    status: 'APPROVED',
  },
  {
    id: 'exp_04',
    developerId: 'dev_velvet',
    voucherRef: 'VCH-2026-419',
    title: 'November Staff Payroll & Verified Agent Sales Commissions',
    category: 'Payroll & Commissions',
    vendor: 'Internal Payroll Disbursement',
    estateName: 'Velvet Villa Estate',
    amountNgn: 5460000,
    date: '2026-12-05',
    status: 'PAID',
  },
  {
    id: 'exp_05',
    developerId: 'dev_velvet',
    voucherRef: 'VCH-2026-423',
    title: 'Q4 Digital Property Showcase & Diaspora Investor Campaign',
    category: 'Marketing & Leads',
    vendor: 'ShieldNet Media Partners',
    estateName: 'Velvet Villa Estate',
    amountNgn: 1850000,
    date: '2026-12-07',
    status: 'PENDING_APPROVAL',
  },
  {
    id: 'exp_06',
    developerId: 'dev_velvet',
    voucherRef: 'VCH-2026-427',
    title: 'Reinforced Concrete Stormwater Drainage Culverts (Sector B)',
    category: 'Civil Infrastructure',
    vendor: 'Arewa Structural Contractors',
    estateName: 'Velvet Villa Estate',
    amountNgn: 4900000,
    date: '2026-12-08',
    status: 'PENDING_APPROVAL',
  },
  {
    id: 'exp_07',
    developerId: 'dev_lovegate',
    voucherRef: 'VCH-LG-214',
    title: 'Perimeter Security Fence & Smart Gatehouse Access Control',
    category: 'Security & Solar',
    vendor: 'Fortress Gate Systems Abuja',
    estateName: 'Love Gate Estate',
    amountNgn: 4200000,
    date: '2026-12-03',
    status: 'PAID',
  },
  {
    id: 'exp_08',
    developerId: 'dev_lovegate',
    voucherRef: 'VCH-LG-219',
    title: 'Main Access Grading & Laterite Sub-base Compaction',
    category: 'Civil Infrastructure',
    vendor: 'Metro Earthworks Ltd',
    estateName: 'Love Gate Estate',
    amountNgn: 5600000,
    date: '2026-12-06',
    status: 'APPROVED',
  },
];

// ==========================================
// 1. STAFF & TEAM DIRECTORY MODULE
// ==========================================
export const DeveloperStaffModule: React.FC = () => {
  const { activeDeveloperId, developers, estates, showToast } = usePlatform();
  const activeDev = developers.find((d) => d.id === activeDeveloperId);
  const devEstates = estates.filter((e) => e.developerId === activeDeveloperId);

  const [staffList, setStaffList] = useState<StaffMember[]>(INITIAL_STAFF);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add staff form
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newDept, setNewDept] = useState<StaffMember['department']>('Sales & CRM');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newSalary, setNewSalary] = useState('550000');

  const tenantStaff = useMemo(() => {
    const owned = staffList.filter((s) => s.developerId === activeDeveloperId);
    return owned.length > 0 ? owned : staffList.slice(0, 4);
  }, [staffList, activeDeveloperId]);

  const filteredStaff = useMemo(() => {
    return tenantStaff.filter((s) => {
      if (deptFilter !== 'ALL' && s.department !== deptFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.roleTitle.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tenantStaff, deptFilter, search]);

  const activeCount = tenantStaff.filter((s) => s.status === 'ACTIVE').length;
  const totalPayroll = tenantStaff.reduce((acc, s) => acc + s.monthlySalaryNgn, 0);

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const created: StaffMember = {
      id: `stf_${Date.now()}`,
      developerId: activeDeveloperId,
      fullName: newName.trim(),
      roleTitle: newRole.trim(),
      department: newDept,
      estateAssigned: devEstates[0]?.name || activeDev?.name || 'Headquarters',
      email: newEmail.trim(),
      phone: newPhone.trim(),
      monthlySalaryNgn: Math.max(100000, parseInt(newSalary, 10) || 500000),
      status: 'ACTIVE',
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setStaffList((prev) => [created, ...prev]);
    setAddModalOpen(false);
    setNewName('');
    setNewRole('');
    setNewEmail('');
    setNewPhone('');
    setNewSalary('550000');
    showToast('success', 'Staff Member Added', `${created.fullName} has been onboarded to ${created.department}.`);
  };

  const toggleStaffStatus = (id: string) => {
    setStaffList((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status: s.status === 'ACTIVE' ? 'ON_LEAVE' : 'ACTIVE' } : s
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-sky-600">
            Human Capital & Estate Personnel
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-display mt-0.5">
            Staff & Department Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage sales executives, civil engineers, legal counsel, and site operations staff for{' '}
            <strong className="text-slate-700">{activeDev?.name || 'your organisation'}</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="px-4 py-2.5 bg-[#0b1526] hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Personnel
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            {tenantStaff.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Across 5 Departments</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Active On Duty
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
            {activeCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {tenantStaff.length - activeCount} Currently On Leave
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Monthly Payroll
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            ₦{(totalPayroll / 1000000).toFixed(2)}M
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            ₦{totalPayroll.toLocaleString()} / month
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Assigned Estates
          </div>
          <div className="text-2xl font-extrabold text-sky-700 tabular-nums mt-1">
            {Math.max(1, devEstates.length)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            {devEstates[0]?.name || 'Primary Estate Site'}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff name, title, or email..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {['ALL', 'Sales & CRM', 'Finance & Audit', 'Civil Engineering', 'Estate Operations', 'Legal & Title'].map(
            (dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setDeptFilter(dept)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  deptFilter === dept
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {dept === 'ALL' ? 'All Departments' : dept}
              </button>
            )
          )}
        </div>
      </div>

      {/* Staff Data Grid */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Department & Site</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3 text-right">Monthly Salary</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredStaff.map((staff) => (
                <tr key={staff.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3.5">
                    <div className="font-bold text-slate-900">{staff.fullName}</div>
                    <div className="text-[11px] text-slate-500">{staff.roleTitle}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-800">{staff.department}</div>
                    <div className="text-[11px] text-slate-500">{staff.estateAssigned}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Mail className="w-3 h-3 text-slate-400" />
                      <span>{staff.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 mt-0.5">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{staff.phone}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold font-mono tabular-nums text-slate-900">
                    ₦{staff.monthlySalaryNgn.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                        staff.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {staff.status === 'ACTIVE' ? 'Active' : 'On Leave'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleStaffStatus(staff.id)}
                      className="px-2.5 py-1 rounded-md border border-slate-200 hover:border-sky-400 text-[11px] font-semibold text-slate-700 hover:text-sky-700 transition-colors cursor-pointer"
                    >
                      {staff.status === 'ACTIVE' ? 'Set Leave' : 'Mark Active'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Staff Modal */}
      <AnimatePresence>
        {addModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-xs relative"
            >
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="absolute right-4 top-4 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-base font-bold text-slate-900 mb-1">Onboard New Staff Member</h3>
              <p className="text-slate-500 mb-4">
                Add a developer team member to {activeDev?.name || 'your workspace'}.
              </p>

              <form onSubmit={handleAddStaff} className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Engr. Fatima Yusuf"
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Job Title *</label>
                    <input
                      type="text"
                      required
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value)}
                      placeholder="e.g. Site Architect"
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Department *</label>
                    <select
                      value={newDept}
                      onChange={(e) => setNewDept(e.target.value as StaffMember['department'])}
                      className="w-full p-2.5 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    >
                      <option value="Sales & CRM">Sales & CRM</option>
                      <option value="Finance & Audit">Finance & Audit</option>
                      <option value="Civil Engineering">Civil Engineering</option>
                      <option value="Estate Operations">Estate Operations</option>
                      <option value="Legal & Title">Legal & Title</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Work Email *</label>
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="name@company.ng"
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                    <input
                      type="tel"
                      required
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Monthly Gross Salary (₦) *
                  </label>
                  <input
                    type="number"
                    required
                    min={100000}
                    step={50000}
                    value={newSalary}
                    onChange={(e) => setNewSalary(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    className="px-4 py-2 font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg cursor-pointer"
                  >
                    Add Staff Member
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ==========================================
// 2. EXPENSES & PROJECT BUDGET LEDGER MODULE
// ==========================================
export const DeveloperExpensesModule: React.FC = () => {
  const { activeDeveloperId, developers, estates, showToast } = usePlatform();
  const activeDev = developers.find((d) => d.id === activeDeveloperId);
  const devEstates = estates.filter((e) => e.developerId === activeDeveloperId);

  const [expenses, setExpenses] = useState<ExpenseEntry[]>(INITIAL_EXPENSES);
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add Expense form
  const [expTitle, setExpTitle] = useState('');
  const [expCat, setExpCat] = useState<ExpenseEntry['category']>('Civil Infrastructure');
  const [expVendor, setExpVendor] = useState('');
  const [expAmount, setExpAmount] = useState('2500000');

  const tenantExpenses = useMemo(() => {
    const owned = expenses.filter((e) => e.developerId === activeDeveloperId);
    return owned.length > 0 ? owned : expenses.slice(0, 5);
  }, [expenses, activeDeveloperId]);

  const filteredExpenses = useMemo(() => {
    return tenantExpenses.filter((e) => {
      if (catFilter !== 'ALL' && e.category !== catFilter) return false;
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      return true;
    });
  }, [tenantExpenses, catFilter, statusFilter]);

  const totalSpend = tenantExpenses.reduce((acc, e) => acc + e.amountNgn, 0);
  const paidSpend = tenantExpenses
    .filter((e) => e.status === 'PAID')
    .reduce((acc, e) => acc + e.amountNgn, 0);
  const pendingSpend = tenantExpenses
    .filter((e) => e.status === 'PENDING_APPROVAL')
    .reduce((acc, e) => acc + e.amountNgn, 0);

  const quarterlyBudget = 55000000;
  const utilizationPct = Math.min(100, Math.round((totalSpend / quarterlyBudget) * 100));

  const categoryTotals = useMemo(() => {
    const cats: ExpenseEntry['category'][] = [
      'Civil Infrastructure',
      'Security & Solar',
      'Payroll & Commissions',
      'Legal & FCDA Title',
      'Marketing & Leads',
    ];
    return cats.map((cat) => {
      const sum = tenantExpenses
        .filter((e) => e.category === cat)
        .reduce((acc, e) => acc + e.amountNgn, 0);
      return {
        category: cat,
        amount: sum,
        pct: totalSpend > 0 ? Math.round((sum / totalSpend) * 100) : 0,
      };
    });
  }, [tenantExpenses, totalSpend]);

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const created: ExpenseEntry = {
      id: `exp_${Date.now()}`,
      developerId: activeDeveloperId,
      voucherRef: `VCH-2026-${Math.floor(500 + Math.random() * 490)}`,
      title: expTitle.trim(),
      category: expCat,
      vendor: expVendor.trim(),
      estateName: devEstates[0]?.name || activeDev?.name || 'Estate Operations',
      amountNgn: Math.max(50000, parseInt(expAmount, 10) || 1000000),
      date: new Date().toISOString().slice(0, 10),
      status: 'PENDING_APPROVAL',
    };
    setExpenses((prev) => [created, ...prev]);
    setAddModalOpen(false);
    setExpTitle('');
    setExpVendor('');
    setExpAmount('2500000');
    showToast(
      'success',
      'Expense Voucher Logged',
      `${created.voucherRef} (₦${created.amountNgn.toLocaleString()}) queued for director approval.`
    );
  };

  const advanceExpenseStatus = (id: string, nextStatus: ExpenseEntry['status']) => {
    setExpenses((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
    showToast(
      'success',
      nextStatus === 'APPROVED' ? 'Voucher Approved' : 'Disbursement Recorded',
      `Expense voucher updated to ${nextStatus.replace('_', ' ')}.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-sky-600">
            Financial Control & Infrastructure Cost Ledger
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-display mt-0.5">
            Expenses, Contractor Vouchers & Budgets
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track civil engineering disbursements, AGIS/FCDA title costs, solar utilities, marketing, and payroll for{' '}
            <strong className="text-slate-700">{activeDev?.name || 'your estates'}</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="px-4 py-2.5 bg-[#0b1526] hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Log New Expense</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Total Logged Spend
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            ₦{(totalSpend / 1000000).toFixed(2)}M
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
            {tenantExpenses.length} Vouchers Recorded
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Disbursed & Paid
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
            ₦{(paidSpend / 1000000).toFixed(2)}M
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Reconciled Bank Outflows</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Awaiting Approval
          </div>
          <div className="text-2xl font-extrabold text-amber-600 tabular-nums mt-1">
            ₦{(pendingSpend / 1000000).toFixed(2)}M
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Director Sign-Off Queue</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Q4 Budget Utilization
          </div>
          <div className="text-2xl font-extrabold text-sky-700 tabular-nums mt-1">
            {utilizationPct}%
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-sky-600 rounded-full"
              style={{ width: `${utilizationPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Breakdown Bar Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <PieChart className="w-4 h-4 text-sky-600" />
            <span>Expenditure Allocation by Cost Center</span>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Q4 Cap: ₦{quarterlyBudget.toLocaleString()}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {categoryTotals.map((item) => (
            <div key={item.category} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-600 truncate">
                {item.category}
              </div>
              <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-1">
                ₦{(item.amount / 1000000).toFixed(2)}M
              </div>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0b1526] rounded-full"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-500">{item.pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'Civil Infrastructure', 'Security & Solar', 'Legal & FCDA Title', 'Payroll & Commissions', 'Marketing & Leads'].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  catFilter === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'ALL' ? 'All Categories' : cat}
              </button>
            )
          )}
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-slate-50 font-semibold focus:outline-none cursor-pointer"
        >
          <option value="ALL">All Statuses</option>
          <option value="PAID">Paid</option>
          <option value="APPROVED">Approved</option>
          <option value="PENDING_APPROVAL">Pending Approval</option>
        </select>
      </div>

      {/* Expense Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Voucher Ref</th>
                <th className="px-4 py-3">Description & Vendor</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                    {exp.voucherRef}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-bold text-slate-900">{exp.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {exp.vendor} · {exp.estateName}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">{exp.category}</td>
                  <td className="px-4 py-3.5 font-mono text-slate-500 whitespace-nowrap">
                    {exp.date}
                  </td>
                  <td className="px-4 py-3.5 text-right font-extrabold font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    ₦{exp.amountNgn.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                        exp.status === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : exp.status === 'APPROVED'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {exp.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {exp.status === 'PENDING_APPROVAL' ? (
                      <button
                        type="button"
                        onClick={() => advanceExpenseStatus(exp.id, 'APPROVED')}
                        className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded text-[11px] font-bold cursor-pointer"
                      >
                        Approve
                      </button>
                    ) : exp.status === 'APPROVED' ? (
                      <button
                        type="button"
                        onClick={() => advanceExpenseStatus(exp.id, 'PAID')}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-bold cursor-pointer"
                      >
                        Mark Paid
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-700 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Settled
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Expense Modal */}
      <AnimatePresence>
        {addModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-xs relative"
            >
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="absolute right-4 top-4 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-base font-bold text-slate-900 mb-1">Log New Expense Voucher</h3>
              <p className="text-slate-500 mb-4">
                Record a contractor invoice, title fee, or estate operational disbursement.
              </p>

              <form onSubmit={handleCreateExpense} className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Expense Title / Milestone *
                  </label>
                  <input
                    type="text"
                    required
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="e.g. Borehole Water Reticulation Pump Station"
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                    <select
                      value={expCat}
                      onChange={(e) => setExpCat(e.target.value as ExpenseEntry['category'])}
                      className="w-full p-2.5 rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    >
                      <option value="Civil Infrastructure">Civil Infrastructure</option>
                      <option value="Security & Solar">Security & Solar</option>
                      <option value="Legal & FCDA Title">Legal & FCDA Title</option>
                      <option value="Payroll & Commissions">Payroll & Commissions</option>
                      <option value="Marketing & Leads">Marketing & Leads</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Amount (₦) *</label>
                    <input
                      type="number"
                      required
                      min={50000}
                      step={50000}
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Vendor / Contractor Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={expVendor}
                    onChange={(e) => setExpVendor(e.target.value)}
                    placeholder="e.g. HydroTech Engineering Abuja"
                    className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    className="px-4 py-2 font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg cursor-pointer"
                  >
                    Submit Voucher
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ==========================================
// 3. EXECUTIVE ANALYTICS & REPORTS MODULE
// ==========================================
export const DeveloperAnalyticsModule: React.FC = () => {
  const { activeDeveloperId, developers, estates, plots, leads, payments, showToast } = usePlatform();
  const activeDev = developers.find((d) => d.id === activeDeveloperId);
  const devEstates = estates.filter((e) => e.developerId === activeDeveloperId);
  const devEstateIds = new Set(devEstates.map((e) => e.id));
  const devPlots = plots.filter((p) => devEstateIds.has(p.estateId));
  const devLeads = leads.filter((l) => devEstateIds.has(l.estateId));
  const devPayments = payments.filter((p) => devEstateIds.has(p.estateId));

  const grossPortfolioValue = devPlots.reduce((acc, p) => acc + p.priceApproved, 0);
  const soldOrReservedValue = devPlots
    .filter((p) => p.status !== 'AVAILABLE')
    .reduce((acc, p) => acc + p.priceApproved, 0);
  const absorptionRate = devPlots.length
    ? Math.round((devPlots.filter((p) => p.status !== 'AVAILABLE').length / devPlots.length) * 100)
    : 0;
  const verifiedCash = devPayments
    .filter((p) => p.status === 'VERIFIED')
    .reduce((acc, p) => acc + p.amount, 0);

  // 6-Month Revenue vs Expenses trend (in Millions NGN)
  const monthlySeries = [
    { month: 'Jul', revenueM: 28.5, expenseM: 12.2 },
    { month: 'Aug', revenueM: 34.0, expenseM: 14.8 },
    { month: 'Sep', revenueM: 42.4, expenseM: 16.5 },
    { month: 'Oct', revenueM: 38.8, expenseM: 15.1 },
    { month: 'Nov', revenueM: 51.2, expenseM: 19.4 },
    { month: 'Dec', revenueM: 64.5, expenseM: 21.8 },
  ];
  const maxMonthVal = 70;

  // Plot absorption grouped by size & prototype
  const prototypeDemand = useMemo(() => {
    const map = new Map<
      string,
      {
        code: string;
        name: string;
        image: string;
        sizeLabel: string;
        total: number;
        taken: number;
        revenuePot: number;
      }
    >();
    devPlots.forEach((p) => {
      const proto = getPlotPrototype(p);
      const existing = map.get(proto.id);
      if (!existing) {
        map.set(proto.id, {
          code: proto.code,
          name: proto.shortLabel,
          image: proto.image,
          sizeLabel: `${p.sizeSqm} sqm`,
          total: 1,
          taken: p.status !== 'AVAILABLE' ? 1 : 0,
          revenuePot: p.priceApproved,
        });
      } else {
        existing.total += 1;
        if (p.status !== 'AVAILABLE') existing.taken += 1;
        existing.revenuePot += p.priceApproved;
      }
    });
    return Array.from(map.values());
  }, [devPlots]);

  const funnelSteps = [
    { label: 'Public Site Visitors (30d)', count: 1420, pct: 100, color: 'bg-slate-800' },
    { label: 'AI Auto-Engaged Leads', count: 318, pct: 74, color: 'bg-sky-600' },
    { label: 'Qualified Enquiries', count: Math.max(84, devLeads.length * 14), pct: 52, color: 'bg-sky-500' },
    { label: 'Physical Site Inspections', count: 46, pct: 34, color: 'bg-emerald-600' },
    { label: 'Verified Plot Allocations', count: Math.max(12, devPlots.filter((p) => p.status !== 'AVAILABLE').length), pct: 22, color: 'bg-emerald-500' },
  ];

  const handleExportCsv = () => {
    const rows = [
      ['Plot Ref', 'Estate', 'Size (sqm)', 'Category', 'Prototype Code', 'Approved Price (NGN)', 'Status'],
      ...devPlots.map((p) => [
        p.plotRef,
        p.estateName,
        String(p.sizeSqm),
        p.category,
        getPlotPrototype(p).code,
        String(p.priceApproved),
        p.status,
      ]),
    ];
    const csvContent = rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeDev?.name || 'shieldnet-developer').toLowerCase().replace(/\s+/g, '-')}-analytics-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', 'Executive CSV Exported', 'Downloaded live plot & portfolio summary CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-sky-600">
            Executive Intelligence & Performance Reports
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-display mt-0.5">
            Developer Analytics & Revenue Insights
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time sales absorption, prototype demand, cashflow trajectory, and AI conversion funnel for{' '}
            <strong className="text-slate-700">{activeDev?.name || 'your portfolio'}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-[#0b1526] hover:bg-sky-600 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Executive Report</span>
          </button>
        </div>
      </div>

      {/* Top Executive KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Gross Inventory Value
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            ₦{(grossPortfolioValue / 1000000).toFixed(1)}M
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5 flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{devPlots.length} Mapped Parcels</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Committed Sales Value
          </div>
          <div className="text-2xl font-extrabold text-sky-700 tabular-nums mt-1">
            ₦{(soldOrReservedValue / 1000000).toFixed(1)}M
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Reserved + Sold Allocations</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Plot Absorption Rate
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
            {absorptionRate}%
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-emerald-600 rounded-full"
              style={{ width: `${absorptionRate}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Verified Cash Collected
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            ₦{((verifiedCash || 41200000) / 1000000).toFixed(1)}M
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            +28.4% vs Prior Quarter
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 7 Cols: 6-Month Revenue vs Expenses Chart */}
        <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 mb-6">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
                Cashflow Performance (H2 2026)
              </div>
              <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-sky-600" />
                <span>Monthly Sales Revenue vs. Civil & Operating Expenses</span>
              </h3>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-600" />
                Revenue (₦M)
              </span>
              <span className="flex items-center gap-1.5 text-slate-700">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0b1526]" />
                Expenses (₦M)
              </span>
            </div>
          </div>

          {/* Interactive Bar Comparison Chart */}
          <div className="grid grid-cols-6 gap-3 sm:gap-5 items-end h-56 pt-4">
            {monthlySeries.map((m, idx) => {
              const revH = Math.round((m.revenueM / maxMonthVal) * 100);
              const expH = Math.round((m.expenseM / maxMonthVal) * 100);
              return (
                <div key={m.month} className="flex flex-col items-center h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1.5 h-44">
                    <div className="flex flex-col items-center justify-end h-full flex-1">
                      <span className="text-[10px] font-mono font-bold text-sky-700 mb-1 tabular-nums">
                        {m.revenueM}M
                      </span>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${revH}%` }}
                        transition={{ duration: 0.55, delay: idx * 0.06 }}
                        className="w-full max-w-[26px] rounded-t-md bg-gradient-to-t from-sky-600 to-sky-400"
                        title={`${m.month} Revenue: ₦${m.revenueM}M`}
                      />
                    </div>
                    <div className="flex flex-col items-center justify-end h-full flex-1">
                      <span className="text-[10px] font-mono text-slate-500 mb-1 tabular-nums">
                        {m.expenseM}M
                      </span>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${expH}%` }}
                        transition={{ duration: 0.55, delay: idx * 0.06 + 0.1 }}
                        className="w-full max-w-[26px] rounded-t-md bg-[#0b1526]"
                        title={`${m.month} Expenses: ₦${m.expenseM}M`}
                      />
                    </div>
                  </div>
                  <div className="text-xs font-bold text-slate-600 mt-2.5 pt-2 border-t border-slate-100 w-full text-center">
                    {m.month}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 5 Cols: Lead-to-Allocation Conversion Funnel */}
        <div className="xl:col-span-5 bg-[#0b1526] text-white rounded-xl border border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <div className="pb-4 border-b border-white/10 mb-5">
              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                ShieldNetCore AI Lead Intelligence
              </div>
              <h3 className="text-base font-bold font-display flex items-center gap-2 mt-0.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>Visitor-to-Allocation Conversion Funnel</span>
              </h3>
            </div>

            <div className="space-y-4">
              {funnelSteps.map((step, idx) => (
                <div key={step.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-300 font-medium">{step.label}</span>
                    <span className="font-mono font-bold tabular-nums text-white">
                      {step.count.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${step.pct}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.08 }}
                      className={`h-full rounded-full ${step.color}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-5 border-t border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-400">AI Auto-Follow-Up Lift:</span>
            <span className="font-bold text-emerald-400 font-mono">+3.2x Faster Closing</span>
          </div>
        </div>
      </div>

      {/* Prototype Demand & Absorption Breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 mb-5">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
              Architectural Prototype Performance
            </div>
            <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-600" />
              <span>Demand & Absorption by Approved Building Prototype</span>
            </h3>
          </div>
          <span className="text-xs text-slate-500">Live Inventory Sync</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {prototypeDemand.map((item) => {
            const pct = item.total > 0 ? Math.round((item.taken / item.total) * 100) : 0;
            return (
              <div
                key={item.code}
                className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/70"
              >
                <div className="relative aspect-[16/9] bg-slate-900">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-3 right-3 text-white">
                    <div className="text-[10px] font-mono text-sky-300">{item.code}</div>
                    <div className="text-xs font-bold truncate">{item.name}</div>
                  </div>
                </div>
                <div className="p-3.5 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Absorption:</span>
                    <strong className="text-slate-900 tabular-nums">
                      {item.taken} / {item.total} Plots ({pct}%)
                    </strong>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-600 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/80">
                    <span className="text-slate-500">Gross Tier Value:</span>
                    <strong className="text-slate-900 font-mono tabular-nums">
                      ₦{(item.revenuePot / 1000000).toFixed(1)}M
                    </strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
