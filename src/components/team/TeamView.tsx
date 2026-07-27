import React, { useState } from 'react';
import {
  Users,
  Shield,
  UserPlus,
  CheckCircle2,
  XCircle,
  X,
} from 'lucide-react';
import type { UserMember, UserRole } from '../../types/bi';

interface TeamViewProps {
  members: UserMember[];
  onAddMember: (member: UserMember) => void;
  onUpdateRole: (id: string, newRole: UserRole) => void;
  currentUserRole: UserRole;
}

export const TeamView: React.FC<TeamViewProps> = ({
  members,
  onAddMember,
  onUpdateRole,
  currentUserRole,
}) => {
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('analyst');
  const [department, setDepartment] = useState('Data Analytics');

  const permissionsMatrix = [
    { feature: 'View Dashboards & Reports', admin: true, analyst: true, viewer: true },
    { feature: 'Run Natural Language Queries', admin: true, analyst: true, viewer: true },
    { feature: 'Execute ML Forecasting & Anomalies', admin: true, analyst: true, viewer: false },
    { feature: 'Clean Datasets & Impute Values', admin: true, analyst: true, viewer: false },
    { feature: 'Upload Custom Datasets & CSVs', admin: true, analyst: true, viewer: false },
    { feature: 'Manage Team Roles & RBAC', admin: true, analyst: false, viewer: false },
    { feature: 'Configure System API Keys', admin: true, analyst: false, viewer: false },
  ];

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const newMember: UserMember = {
      id: `user-${Date.now()}`,
      name: name || 'New Team Member',
      email: email || 'user@enterprise.ai',
      role,
      avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120`,
      department,
      status: 'active',
      lastActive: 'Just now',
    };
    onAddMember(newMember);
    setShowInviteModal(false);
    setName('');
    setEmail('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Team Management & Role Permissions (RBAC)</h1>
          <p className="text-xs text-slate-400">
            Control workspace user permissions across Admin, Data Analyst, and Business Viewer tiers
          </p>
        </div>

        {currentUserRole === 'admin' && (
          <button
            onClick={() => setShowInviteModal(true)}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Invite Team Member</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-400" />
            <span>Workspace Members ({members.length})</span>
          </h3>

          <div className="divide-y divide-slate-800">
            {members.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img src={m.avatar} alt={m.name} className="w-10 h-10 rounded-full object-cover border border-slate-700" />
                  <div>
                    <h4 className="text-sm font-bold text-white">{m.name}</h4>
                    <p className="text-xs text-slate-400">{m.email} • <span className="text-slate-300">{m.department}</span></p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <select
                    value={m.role}
                    disabled={currentUserRole !== 'admin'}
                    onChange={(e) => onUpdateRole(m.id, e.target.value as UserRole)}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-semibold focus:outline-none focus:border-blue-500 capitalize cursor-pointer disabled:opacity-60"
                  >
                    <option value="admin" className="bg-slate-900">Admin</option>
                    <option value="analyst" className="bg-slate-900">Analyst</option>
                    <option value="viewer" className="bg-slate-900">Viewer</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Shield className="w-5 h-5 text-emerald-400" />
            <span>Role Permissions Matrix</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800">
                  <th className="p-2">Capability</th>
                  <th className="p-2 text-center">Admin</th>
                  <th className="p-2 text-center">Analyst</th>
                  <th className="p-2 text-center">Viewer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {permissionsMatrix.map((pm, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/40">
                    <td className="p-2 font-medium">{pm.feature}</td>
                    <td className="p-2 text-center">{pm.admin ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-600 mx-auto" />}</td>
                    <td className="p-2 text-center">{pm.analyst ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-600 mx-auto" />}</td>
                    <td className="p-2 text-center">{pm.viewer ? <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" /> : <XCircle className="w-4 h-4 text-slate-600 mx-auto" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md glass-panel border border-slate-700/80 rounded-2xl shadow-2xl p-6 relative">
            <button
              onClick={() => setShowInviteModal(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-4">Invite Team Member</h3>
            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jordan Miller"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Corporate Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jordan.m@enterprise.ai"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Assign Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-medium"
                  >
                    <option value="admin">Admin</option>
                    <option value="analyst">Analyst</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Data & Strategy"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
