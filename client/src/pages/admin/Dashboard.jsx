// client/src/pages/admin/Dashboard.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../../services/api';
import Chart from 'chart.js/auto';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    system: { totalMembers: 0, totalAgents: 0, totalSupervisors: 0, totalDatabase: 0 },
    kpi: { uniqueId: 0, totalValue: 0, churnRate: 0, retention: 0 },
    alerts: [],
    memberDistribution: { active: 0, churn_risk: 0, inactive: 0, new: 0 },
    databaseUsage: { total: 0, active: 0, inactive: 0, quota: 1000, remaining: 1000 }
  });

  const [reports, setReports] = useState([]);
  const [agents, setAgents] = useState([]);
  const [activePage, setActivePage] = useState('dashboard');
  
  // Page-specific state
  const [users, setUsers] = useState([]);
  const [members, setMembers] = useState([]);
  const [databaseAnalysis, setDatabaseAnalysis] = useState(null);
  const [agentReports, setAgentReports] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [memberConfig, setMemberConfig] = useState({ status: [], badge: [] });
  const [editingConfig, setEditingConfig] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'agent' });
  const [filters, setFilters] = useState({
    agentId: '',
    startDate: '',
    endDate: '',
    period: 'month',
    role: '',
    status: '',
    search: ''
  });

  const navigate = useNavigate();
  let kpiChart = null;
  let memberChart = null;

  // Format Rupiah
  const formatRupiah = (angka) => {
    if (!angka && angka !== 0) return 'Rp 0';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(angka);
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Fetch Dashboard Stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get('/admin/dashboard/stats');
        if (response.data.success) {
          const apiStats = response.data.stats;
          setStats({
            system: { 
              totalMembers: apiStats.system.total_members, 
              totalAgents: apiStats.system.total_agents, 
              totalSupervisors: apiStats.system.total_supervisors, 
              totalDatabase: apiStats.system.total_database 
            },
            kpi: { 
              uniqueId: apiStats.kpi.unique_id, 
              totalValue: apiStats.kpi.total_value, 
              churnRate: apiStats.kpi.churn_rate, 
              retention: apiStats.kpi.retention 
            },
            alerts: apiStats.alerts,
            memberDistribution: apiStats.member_distribution,
            databaseUsage: apiStats.database_usage
          });
          renderCharts({ kpi: { uniqueId: apiStats.kpi.unique_id, totalValue: apiStats.kpi.total_value }, memberDistribution: apiStats.member_distribution });
        }
      } catch (error) {
        console.error('❌ Gagal ambil statistik:', error.message);
      }
    };
    fetchStats();
  }, []);

  // Fetch Reports
  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await axios.get('/admin/reports');
        if (response.data.success) {
          setReports(response.data.reports);
        }
      } catch (error) {
        console.error('❌ Gagal ambil laporan:', error.message);
      }
    };
    fetchReports();
    const interval = setInterval(fetchReports, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Agents
  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const response = await axios.get('/admin/agents');
        if (response.data.success) {
          setAgents(response.data.agents.map(agent => ({
            id: agent.id,
            name: agent.name,
            email: agent.email,
            role: agent.role,
            currentUniqueId: agent.unique_ids_valid,
            currentValue: agent.total_value_valid,
            accuracy: agent.accuracy_rate,
            totalReports: agent.total_reports,
            validReports: agent.valid_reports,
            errorReports: agent.error_reports
          })));
        }
      } catch (error) {
        console.error('❌ Gagal ambil data agent:', error.message);
      }
    };
    fetchAgents();
  }, []);

  // Render Charts
  const renderCharts = (data) => {
    const kpiCtx = document.getElementById('kpiChart');
    if (kpiCtx) {
      if (kpiChart) kpiChart.destroy();
      kpiChart = new Chart(kpiCtx, {
        type: 'bar',
        data: {
          labels: ['Unique ID', 'Total Value (jt)'],
          datasets: [{
            label: 'KPI Bulan Ini',
            data: [data.kpi.uniqueId, data.kpi.totalValue / 1000000],
            backgroundColor: ['#3b82f6', '#10b981'],
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } }
        }
      });
    }

    const memberCtx = document.getElementById('memberChart');
    if (memberCtx) {
      if (memberChart) memberChart.destroy();
      memberChart = new Chart(memberCtx, {
        type: 'pie',
        data: {
          labels: ['Active', 'Churn Risk', 'Inactive', 'New'],
          datasets: [{
            data: [
              data.memberDistribution.active,
              data.memberDistribution.churn_risk,
              data.memberDistribution.inactive,
              data.memberDistribution.new
            ],
            backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#3b82f6']
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { position: 'bottom' } }
        }
      });
    }
  };

  // Menu Items
  const menuItems = [
    { id: 'dashboard', icon: 'fas fa-home', label: 'Dashboard' },
    { id: 'agent-report', icon: 'fas fa-chart-line', label: 'Laporan Agent' },
    { id: 'database-analysis', icon: 'fas fa-database', label: 'Analisis Database' },
    { id: 'upload', icon: 'fas fa-upload', label: 'Upload Data' },
    { id: 'users', icon: 'fas fa-users', label: 'Kelola Pengguna' },
    { id: 'members', icon: 'fas fa-address-book', label: 'Data Member' },
    { id: 'settings', icon: 'fas fa-cog', label: 'Pengaturan' },
    { id: 'audit', icon: 'fas fa-clipboard-list', label: 'Audit Log' },
    { id: 'export', icon: 'fas fa-file-export', label: 'Export' }
  ];

  const showPage = async (pageId) => {
    setActivePage(pageId);
    
    // Fetch data based on page
    switch(pageId) {
      case 'users':
        try {
          const response = await axios.get('/admin/users');
          if (response.data.success) setUsers(response.data.users);
        } catch (error) {
          console.error('❌ Gagal ambil users:', error);
        }
        break;
      case 'members':
        try {
          const response = await axios.get('/admin/members', {
            params: { limit: 100, offset: 0 }
          });
          if (response.data.success) setMembers(response.data.members);
        } catch (error) {
          console.error('❌ Gagal ambil members:', error);
        }
        break;
      case 'database-analysis':
        try {
          const response = await axios.get('/admin/database-analysis', {
            params: { period: filters.period }
          });
          if (response.data.success) setDatabaseAnalysis(response.data);
        } catch (error) {
          console.error('❌ Gagal ambil database analysis:', error);
        }
        break;
      case 'agent-report':
        try {
          const response = await axios.get('/admin/agent-reports');
          if (response.data.success) setAgentReports(response.data);
        } catch (error) {
          console.error('❌ Gagal ambil agent reports:', error);
        }
        break;
      case 'audit':
        try {
          const response = await axios.get('/admin/audit-log');
          if (response.data.success) setAuditLogs(response.data.logs);
        } catch (error) {
          console.error('❌ Gagal ambil audit log:', error);
        }
        break;
      case 'settings':
        try {
          const response = await axios.get('/admin/member-config');
          if (response.data.success) setMemberConfig(response.data.configuration);
        } catch (error) {
          console.error('❌ Gagal ambil konfigurasi:', error);
        }
        break;
      default:
        break;
    }
  };

  // Handle Export
  const handleExport = async (category) => {
    try {
      const response = await axios.get(`/admin/export?category=${category}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${category}_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('❌ Gagal export:', error);
      alert('Gagal melakukan export data');
    }
  };

  // Apply Filters
  const applyFilters = async () => {
    if (activePage === 'database-analysis') {
      try {
        const response = await axios.get('/admin/database-analysis', {
          params: {
            period: filters.period,
            agent_id: filters.agentId || undefined
          }
        });
        if (response.data.success) setDatabaseAnalysis(response.data);
      } catch (error) {
        console.error('❌ Gagal filter database analysis:', error);
      }
    } else if (activePage === 'agent-report') {
      try {
        const response = await axios.get('/admin/agent-reports', {
          params: {
            agent_id: filters.agentId || undefined,
            start_date: filters.startDate || undefined,
            end_date: filters.endDate || undefined
          }
        });
        if (response.data.success) setAgentReports(response.data);
      } catch (error) {
        console.error('❌ Gagal filter agent reports:', error);
      }
    }
  };

  // Handle Edit Config
  const handleEditConfig = (type, rule) => {
    setEditingConfig({ type, ...rule });
  };

  // Handle Save Config
  const handleSaveConfig = async () => {
    try {
      const response = await axios.put(`/admin/member-config/${editingConfig.id}`, {
        min_amount: parseInt(editingConfig.min_amount),
        max_amount: editingConfig.max_amount ? parseInt(editingConfig.max_amount) : null,
        description: editingConfig.description
      });
      
      if (response.data.success) {
        alert('✅ Konfigurasi berhasil diupdate');
        setEditingConfig(null);
        // Refresh config
        showPage('settings');
      }
    } catch (error) {
      console.error('❌ Gagal update konfigurasi:', error);
      alert('❌ Gagal update konfigurasi: ' + (error.response?.data?.message || error.message));
    }
  };

  // Handle Cancel Edit
  const handleCancelEdit = () => {
    setEditingConfig(null);
  };

  // Handle Add User
  const handleAddUser = () => {
    setEditingUser(null);
    setUserForm({ name: '', email: '', password: '', role: 'agent' });
    setShowUserModal(true);
  };

  // Handle Edit User
  const handleEditUser = (user) => {
    setEditingUser(user);
    setUserForm({ name: user.name, email: user.email, password: '', role: user.role });
    setShowUserModal(true);
  };

  // Handle Save User
  const handleSaveUser = async () => {
    try {
      if (!userForm.name || !userForm.email || !userForm.role) {
        alert('❌ Nama, email, dan role wajib diisi');
        return;
      }

      if (!editingUser && !userForm.password) {
        alert('❌ Password wajib diisi untuk user baru');
        return;
      }

      if (editingUser) {
        // Update user
        const response = await axios.put(`/admin/users/${editingUser.id}`, userForm);
        if (response.data.success) {
          alert('✅ User berhasil diupdate');
          setShowUserModal(false);
          showPage('users');
        }
      } else {
        // Create user
        const response = await axios.post('/admin/users', userForm);
        if (response.data.success) {
          alert('✅ User berhasil ditambahkan');
          setShowUserModal(false);
          showPage('users');
        }
      }
    } catch (error) {
      console.error('❌ Gagal save user:', error);
      alert('❌ Gagal save user: ' + (error.response?.data?.error || error.message));
    }
  };

  // Handle Delete User
  const handleDeleteUser = async (user) => {
    if (!confirm(`Hapus user ${user.name}?`)) return;

    try {
      const response = await axios.delete(`/admin/users/${user.id}`);
      if (response.data.success) {
        alert('✅ User berhasil dihapus');
        showPage('users');
      }
    } catch (error) {
      console.error('❌ Gagal hapus user:', error);
      alert('❌ Gagal hapus user: ' + (error.response?.data?.error || error.message));
    }
  };

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* SIDEBAR */}
      <div className="w-60 bg-white shadow-md min-h-screen fixed" style={{ zIndex: 100 }}>
        <div className="p-5 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-800 flex items-center">
            <i className="fas fa-crown text-emerald-600 mr-2"></i>
            Admin CRM
          </h1>
          <p className="text-xs text-gray-500 mt-1">Game Online</p>
        </div>
        
        <nav className="mt-4">
          {menuItems.map(item => (
            <div 
              key={item.id}
              className={`flex items-center px-5 py-3.5 cursor-pointer font-medium transition ${
                activePage === item.id 
                  ? 'bg-emerald-50 text-emerald-800 border-l-4 border-emerald-600' 
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
              onClick={() => showPage(item.id)}
            >
              <i className={`${item.icon} mr-3 w-5 text-center`}></i>
              {item.label}
            </div>
          ))}
        </nav>
      </div>

      {/* MAIN CONTENT */}
      <div className="ml-60 flex-1 p-6">
        {/* HEADER */}
        <div className="bg-white shadow-sm mb-6 rounded-lg p-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {menuItems.find(m => m.id === activePage)?.label || 'Dashboard Admin'}
            </h1>
            <p className="text-gray-600 mt-1 text-sm">
              {activePage === 'dashboard' && 'Ringkasan sistem CRM'}
              {activePage === 'agent-report' && 'Monitoring performa agent'}
              {activePage === 'database-analysis' && 'Analisis kualitas database follow-up'}
              {activePage === 'upload' && 'Upload data member dan transaksi'}
              {activePage === 'users' && 'Kelola pengguna sistem'}
              {activePage === 'members' && 'Database member lengkap'}
              {activePage === 'audit' && 'Riwayat aktivitas sistem'}
              {activePage === 'export' && 'Export data ke CSV'}
            </p>
          </div>
          <button 
            onClick={() => {
              localStorage.removeItem('crm_token');
              localStorage.removeItem('crm_user');
              navigate('/login');
            }}
            className="text-sm text-gray-600 hover:text-gray-900 flex items-center px-4 py-2 rounded-lg hover:bg-gray-100"
          >
            <i className="fas fa-sign-out-alt mr-2"></i> Logout
          </button>
        </div>

        {/* DASHBOARD PAGE */}
        {activePage === 'dashboard' && (
          <div className="space-y-6">
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-sm p-5 text-center">
                <div className="text-4xl mb-2">👥</div>
                <div className="text-gray-600 text-sm">Total Member</div>
                <div className="text-2xl font-bold mt-2">{stats.system.totalMembers.toLocaleString('id-ID')}</div>
              </div>
              
              <div className="bg-white rounded-xl shadow-sm p-5 text-center">
                <div className="text-4xl mb-2">📝</div>
                <div className="text-gray-600 text-sm">Laporan Hari Ini</div>
                <div className="text-2xl font-bold mt-2">{reports.filter(r => r.reported_date === new Date().toISOString().split('T')[0]).length}</div>
              </div>
              
              <div className="bg-white rounded-xl shadow-sm p-5 text-center">
                <div className="text-4xl mb-2">🎯</div>
                <div className="text-gray-600 text-sm">Total Agent</div>
                <div className="text-2xl font-bold mt-2">{stats.system.totalAgents}</div>
              </div>
              
              <div className="bg-white rounded-xl shadow-sm p-5 text-center">
                <div className="text-4xl mb-2">✅</div>
                <div className="text-gray-600 text-sm">Transaksi Valid</div>
                <div className="text-2xl font-bold mt-2">{reports.filter(r => r.status === 'valid').length}</div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl shadow-sm p-5">
                <h2 className="font-bold text-gray-800 mb-4 flex items-center">
                  📊 Distribusi Member
                </h2>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="p-4 border rounded-lg text-center">
                    <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Active</div>
                    <div className="text-2xl font-bold mt-2">{stats.memberDistribution.active}</div>
                  </div>
                  <div className="p-4 border rounded-lg text-center">
                    <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">Churn Risk</div>
                    <div className="text-2xl font-bold mt-2">{stats.memberDistribution.churn_risk}</div>
                  </div>
                  <div className="p-4 border rounded-lg text-center">
                    <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">Inactive</div>
                    <div className="text-2xl font-bold mt-2">{stats.memberDistribution.inactive}</div>
                  </div>
                  <div className="p-4 border rounded-lg text-center">
                    <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">New</div>
                    <div className="text-2xl font-bold mt-2">{stats.memberDistribution.new}</div>
                  </div>
                </div>
                <canvas id="memberChart" width="400" height="250"></canvas>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-5">
                <h2 className="font-bold text-gray-800 mb-4">⚠️ Early Warning</h2>
                {stats.alerts && stats.alerts.length > 0 ? (
                  <ul className="space-y-3 text-sm text-gray-700">
                    {stats.alerts.map((alert, index) => (
                      <li key={index} className="flex items-start p-3 bg-amber-50 rounded-lg">
                        <i className="fas fa-exclamation-triangle text-amber-500 mt-0.5 mr-2"></i>
                        <span>{alert}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <i className="fas fa-check-circle text-4xl text-green-500 mb-2"></i>
                    <p>Tidak ada alert saat ini</p>
                  </div>
                )}
              </div>
            </div>

            {/* KPI */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h2 className="font-bold text-gray-800 mb-4">📈 KPI Bisnis</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-gray-600">Unique ID Valid</div>
                  <div className="text-xl font-bold">{stats.kpi.uniqueId.toLocaleString('id-ID')}</div>
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-gray-600">Total Value Valid</div>
                  <div className="text-xl font-bold">{formatRupiah(stats.kpi.totalValue)}</div>
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-gray-600">Churn Rate</div>
                  <div className="text-xl font-bold text-red-600">{stats.kpi.churnRate}%</div>
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-gray-600">Retention Rate</div>
                  <div className="text-xl font-bold text-green-600">{stats.kpi.retention}%</div>
                </div>
              </div>
              <canvas id="kpiChart" width="400" height="150"></canvas>
            </div>

            {/* Real-time Reports */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-gray-800">⚡ Laporan Agent Realtime</h2>
                <button 
                  onClick={() => showPage('agent-report')}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  Lihat Semua →
                </button>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full" style={{ borderCollapse: 'collapse' }}>
                  <thead style={{ backgroundColor: '#f9fafb' }}>
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Agent</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Member ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Tanggal</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Nominal</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.slice(0, 10).map(report => {
                      const agent = agents.find(a => a.id === report.agent_id);
                      return (
                        <tr key={report.id} className="hover:bg-gray-50" style={{ borderBottom: '1px solid #e5e7eb' }}>
                          <td className="px-4 py-3 text-sm">{agent ? agent.name : `Agent #${report.agent_id}`}</td>
                          <td className="px-4 py-3 text-sm text-gray-500">{report.member_id}</td>
                          <td className="px-4 py-3 text-sm text-gray-500">{formatDate(report.transaction_date)}</td>
                          <td className="px-4 py-3 text-sm text-gray-500">{formatRupiah(report.amount)}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              report.status === 'valid' ? 'bg-green-100 text-green-800' :
                              report.status === 'error' ? 'bg-red-100 text-red-800' :
                              report.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {report.status === 'valid' ? '✅ Valid' :
                               report.status === 'error' ? '❌ Error' :
                               report.status === 'pending' ? '⏳ Pending' :
                               '📅 Hari Ini'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* AGENT REPORT PAGE */}
        {activePage === 'agent-report' && agentReports && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Pilih Agent</label>
                  <select 
                    className="w-full p-2 border rounded"
                    value={filters.agentId}
                    onChange={(e) => setFilters({...filters, agentId: e.target.value})}
                  >
                    <option value="">Semua Agent</option>
                    {agents.map(agent => (
                      <option key={agent.id} value={agent.id}>{agent.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tanggal Mulai</label>
                  <input 
                    type="date" 
                    className="w-full p-2 border rounded"
                    value={filters.startDate}
                    onChange={(e) => setFilters({...filters, startDate: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tanggal Akhir</label>
                  <input 
                    type="date" 
                    className="w-full p-2 border rounded"
                    value={filters.endDate}
                    onChange={(e) => setFilters({...filters, endDate: e.target.value})}
                  />
                </div>
              </div>
              <button 
                onClick={applyFilters}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Terapkan Filter
              </button>
            </div>

            {/* Agent Summary */}
            {agentReports.agentSummary && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg shadow-sm p-5">
                  <h3 className="font-bold mb-3">📊 Ringkasan Agent</h3>
                  {Array.isArray(agentReports.agentSummary) ? (
                    <div className="space-y-2">
                      {agentReports.agentSummary.map(agent => (
                        <div key={agent.id} className="p-3 border rounded">
                          <div className="font-medium">{agent.name}</div>
                          <div className="text-sm text-gray-600">
                            ID Valid: {agent.unique_id_valid} | Value: {formatRupiah(agent.total_value_valid)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span>Total Penggunaan Database</span>
                        <span className="font-medium">{agentReports.agentSummary.total_database || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Aktif / Tidak Aktif</span>
                        <span className="font-medium">
                          {agentReports.agentSummary.active_count || 0} / {agentReports.agentSummary.inactive_count || 0}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Respon</span>
                        <span className="font-medium">{agentReports.agentSummary.responded_count || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total ID Valid</span>
                        <span className="font-medium">{agentReports.agentSummary.unique_id_valid || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Value Valid</span>
                        <span className="font-medium">{formatRupiah(agentReports.agentSummary.total_value_valid || 0)}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Daily Breakdown */}
                {agentReports.dailyBreakdown && agentReports.dailyBreakdown.length > 0 && (
                  <div className="bg-white rounded-lg shadow-sm p-5">
                    <h3 className="font-bold mb-3">📋 Detail Laporan Harian</h3>
                    <div className="overflow-x-auto">
                      <table className="min-w-full" style={{ borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f9fafb' }}>
                            <th className="px-3 py-2 text-left text-xs" style={{ borderBottom: '1px solid #e5e7eb' }}>Tanggal</th>
                            <th className="px-3 py-2 text-left text-xs" style={{ borderBottom: '1px solid #e5e7eb' }}>Generate</th>
                            <th className="px-3 py-2 text-left text-xs" style={{ borderBottom: '1px solid #e5e7eb' }}>Aktif</th>
                            <th className="px-3 py-2 text-left text-xs" style={{ borderBottom: '1px solid #e5e7eb' }}>Respon</th>
                            <th className="px-3 py-2 text-left text-xs" style={{ borderBottom: '1px solid #e5e7eb' }}>ID Valid</th>
                            <th className="px-3 py-2 text-left text-xs" style={{ borderBottom: '1px solid #e5e7eb' }}>Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {agentReports.dailyBreakdown.map((day, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                              <td className="px-3 py-2 text-sm">{formatDate(day.date)}</td>
                              <td className="px-3 py-2 text-sm">{day.generated}</td>
                              <td className="px-3 py-2 text-sm">{day.active}</td>
                              <td className="px-3 py-2 text-sm">{day.responded}</td>
                              <td className="px-3 py-2 text-sm">{day.id_valid}</td>
                              <td className="px-3 py-2 text-sm">{formatRupiah(day.value)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* DATABASE ANALYSIS PAGE */}
        {activePage === 'database-analysis' && databaseAnalysis && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="p-4 rounded-lg" style={{ backgroundColor: '#f8fafc' }}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Periode Analisis</label>
                  <select 
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={filters.period}
                    onChange={(e) => setFilters({...filters, period: e.target.value})}
                  >
                    <option value="today">Hari Ini</option>
                    <option value="week">Minggu Ini</option>
                    <option value="month">Bulan Ini</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Agent</label>
                  <select 
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={filters.agentId}
                    onChange={(e) => setFilters({...filters, agentId: e.target.value})}
                  >
                    <option value="">Semua Agent</option>
                    {agents.map(agent => (
                      <option key={agent.id} value={agent.id}>{agent.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button 
                onClick={applyFilters}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium text-sm"
              >
                Terapkan Filter
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Statistics */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                  <span className="text-2xl mr-2">📊</span>
                  Statistik Penggunaan Database
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2 text-sm">
                      <span className="text-gray-700 font-medium">Total Generate</span>
                      <span className="font-bold text-gray-900">{databaseAnalysis.statistics.total_generated}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full" style={{ width: '100%' }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-2 text-sm">
                      <span className="text-gray-700 font-medium">Aktif</span>
                      <span className="font-bold text-gray-900">
                        {databaseAnalysis.statistics.active_count} ({((databaseAnalysis.statistics.active_count / databaseAnalysis.statistics.total_generated) * 100).toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full transition-all" 
                        style={{ width: `${(databaseAnalysis.statistics.active_count / databaseAnalysis.statistics.total_generated) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-2 text-sm">
                      <span className="text-gray-700 font-medium">Tidak Aktif</span>
                      <span className="font-bold text-gray-900">
                        {databaseAnalysis.statistics.inactive_count} ({((databaseAnalysis.statistics.inactive_count / databaseAnalysis.statistics.total_generated) * 100).toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-red-600 h-2 rounded-full transition-all" 
                        style={{ width: `${(databaseAnalysis.statistics.inactive_count / databaseAnalysis.statistics.total_generated) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Complaints */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                  <span className="text-2xl mr-2">💬</span>
                  Keluhan Member
                </h3>
                {databaseAnalysis.complaints && databaseAnalysis.complaints.length > 0 ? (
                  <div className="space-y-3">
                    {databaseAnalysis.complaints.map((complaint, idx) => (
                      <div key={idx} className="p-3 bg-red-50 rounded-lg border border-red-100">
                        <div className="font-medium text-gray-900 mb-1">"{complaint.complaint_text}"</div>
                        <div className="text-sm text-red-600">{complaint.count} kali dilaporkan</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <i className="fas fa-smile text-5xl text-green-500 mb-3"></i>
                    <p className="text-sm">Tidak ada keluhan</p>
                  </div>
                )}
              </div>
            </div>

            {/* Detailed Records */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <span className="text-2xl mr-2">📋</span>
                Detail Respon Database
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full" style={{ borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f9fafb' }}>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider" style={{ borderBottom: '2px solid #e5e7eb' }}>
                        ID Member
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider" style={{ borderBottom: '2px solid #e5e7eb' }}>
                        Nomor HP
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider" style={{ borderBottom: '2px solid #e5e7eb' }}>
                        Aktif/Tidak
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider" style={{ borderBottom: '2px solid #e5e7eb' }}>
                        Respon/Tidak
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider" style={{ borderBottom: '2px solid #e5e7eb' }}>
                        Keluhan
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider" style={{ borderBottom: '2px solid #e5e7eb' }}>
                        Agent
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider" style={{ borderBottom: '2px solid #e5e7eb' }}>
                        Tanggal
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {databaseAnalysis.records && databaseAnalysis.records.map((record, idx) => (
                      <tr 
                        key={record.id} 
                        className="hover:bg-gray-50 transition-colors" 
                        style={{ borderBottom: '1px solid #e5e7eb' }}
                      >
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{record.member_id}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{record.phone}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                            record.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {record.is_active ? 'Aktif' : 'Tidak Aktif'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {record.responded !== null ? (
                            <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${
                              record.responded 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {record.responded ? 'Respon' : 'Tidak Respon'}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-sm">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700 max-w-xs truncate" title={record.complaint_text || '-'}>
                          {record.complaint_text || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">{record.agent_name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{formatDate(record.created_at)}</td>
                      </tr>
                    ))}
                    {(!databaseAnalysis.records || databaseAnalysis.records.length === 0) && (
                      <tr>
                        <td colSpan="7" className="px-4 py-8 text-center text-gray-500">
                          <i className="fas fa-inbox text-4xl text-gray-300 mb-2"></i>
                          <p className="text-sm">Tidak ada data respon database</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* USERS PAGE */}
        {activePage === 'users' && (
          <>
            <div className="bg-white rounded-lg shadow-sm p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold">👥 Daftar Pengguna</h3>
                <button 
                  onClick={handleAddUser}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                  <i className="fas fa-plus mr-2"></i>Tambah Pengguna
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full" style={{ borderCollapse: 'collapse' }}>
                  <thead style={{ backgroundColor: '#f9fafb' }}>
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Nama</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Email</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Role</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Dibuat</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user.id} className="hover:bg-gray-50" style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <td className="px-4 py-3 text-sm font-medium">{user.name}</td>
                        <td className="px-4 py-3 text-sm">{user.email}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                            user.role === 'supervisor' ? 'bg-blue-100 text-blue-800' :
                            user.role === 'agent' ? 'bg-green-100 text-green-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">{formatDate(user.created_at)}</td>
                        <td className="px-4 py-3">
                          <button 
                            onClick={() => handleEditUser(user)}
                            className="text-blue-600 hover:text-blue-800 mr-3"
                          >
                            <i className="fas fa-edit"></i>
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(user)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* User Modal */}
            {showUserModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center" style={{ zIndex: 1000 }}>
                <div className="bg-white rounded-lg p-6 w-full max-w-md">
                  <h3 className="text-lg font-bold mb-4">
                    {editingUser ? 'Edit Pengguna' : 'Tambah Pengguna'}
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Nama</label>
                      <input
                        type="text"
                        value={userForm.name}
                        onChange={(e) => setUserForm({...userForm, name: e.target.value})}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Nama lengkap"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Email</label>
                      <input
                        type="email"
                        value={userForm.email}
                        onChange={(e) => setUserForm({...userForm, email: e.target.value})}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="email@example.com"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Password {editingUser && '(Kosongkan jika tidak diubah)'}</label>
                      <input
                        type="password"
                        value={userForm.password}
                        onChange={(e) => setUserForm({...userForm, password: e.target.value})}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder={editingUser ? 'Kosongkan jika tidak diubah' : 'Minimal 6 karakter'}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Role</label>
                      <select
                        value={userForm.role}
                        onChange={(e) => setUserForm({...userForm, role: e.target.value})}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="agent">Agent</option>
                        <option value="supervisor">Supervisor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 mt-6">
                    <button
                      onClick={() => setShowUserModal(false)}
                      className="px-4 py-2 text-gray-600 hover:text-gray-800"
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleSaveUser}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      {editingUser ? 'Update' : 'Tambah'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* MEMBERS PAGE */}
        {activePage === 'members' && (
          <div className="bg-white rounded-lg shadow-sm p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold">📇 Data Member</h3>
              <input 
                type="text" 
                placeholder="Cari ID atau HP..." 
                className="px-4 py-2 border rounded"
                value={filters.search}
                onChange={(e) => setFilters({...filters, search: e.target.value})}
              />
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full" style={{ borderCollapse: 'collapse' }}>
                <thead style={{ backgroundColor: '#f9fafb' }}>
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>ID Member</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>HP</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Badge</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Last Deposit</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Amount</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Total Month Deposit</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map(member => (
                    <tr key={member.id} className="hover:bg-gray-50" style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td className="px-4 py-3 text-sm font-medium">{member.id}</td>
                      <td className="px-4 py-3 text-sm">{member.phone}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          member.status === 'active' ? 'bg-green-100 text-green-800' :
                          member.status === 'churn_risk' ? 'bg-orange-100 text-orange-800' :
                          member.status === 'inactive' ? 'bg-red-100 text-red-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {member.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          member.badge === 'vip' ? 'bg-yellow-100 text-yellow-800' :
                          member.badge === 'premium' ? 'bg-blue-100 text-blue-800' :
                          member.badge === 'reguler' ? 'bg-green-100 text-green-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {member.badge}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">{formatDate(member.last_deposit_date)}</td>
                      <td className="px-4 py-3 text-sm">{formatRupiah(member.last_deposit_amount)}</td>
                      <td className="px-4 py-3 text-sm font-medium text-blue-600">{formatRupiah(member.total_deposit_last_month || 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AUDIT LOG PAGE */}
        {activePage === 'audit' && (
          <div className="bg-white rounded-lg shadow-sm p-5">
            <h3 className="font-bold mb-4">📋 Audit Log</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full" style={{ borderCollapse: 'collapse' }}>
                <thead style={{ backgroundColor: '#f9fafb' }}>
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Waktu</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Pengguna</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Aksi</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ borderBottom: '1px solid #e5e7eb' }}>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log, idx) => (
                    <tr key={idx} className="hover:bg-gray-50" style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td className="px-4 py-3 text-sm">{new Date(log.timestamp).toLocaleString('id-ID')}</td>
                      <td className="px-4 py-3 text-sm">{log.user_name} ({log.user_role})</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          log.action === 'report_submitted' ? 'bg-green-100 text-green-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {log.action === 'report_submitted' ? 'Submit Laporan' : 'Follow-up Created'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {log.target_id} - {typeof log.details === 'number' ? formatRupiah(log.details) : log.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* EXPORT PAGE */}
        {activePage === 'export' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow-sm p-6 text-center">
              <div className="text-5xl mb-4">👥</div>
              <h3 className="font-bold text-lg mb-2">Export Members</h3>
              <p className="text-sm text-gray-600 mb-4">Export semua data member ke CSV</p>
              <button 
                onClick={() => handleExport('members')}
                className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 w-full"
              >
                <i className="fas fa-download mr-2"></i>Download CSV
              </button>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6 text-center">
              <div className="text-5xl mb-4">📊</div>
              <h3 className="font-bold text-lg mb-2">Export Reports</h3>
              <p className="text-sm text-gray-600 mb-4">Export semua laporan agent ke CSV</p>
              <button 
                onClick={() => handleExport('reports')}
                className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 w-full"
              >
                <i className="fas fa-download mr-2"></i>Download CSV
              </button>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6 text-center">
              <div className="text-5xl mb-4">🎯</div>
              <h3 className="font-bold text-lg mb-2">Export Agents</h3>
              <p className="text-sm text-gray-600 mb-4">Export data performa agent ke CSV</p>
              <button 
                onClick={() => handleExport('agents')}
                className="px-6 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 w-full"
              >
                <i className="fas fa-download mr-2"></i>Download CSV
              </button>
            </div>
          </div>
        )}

        {/* SETTINGS PAGE */}
        {activePage === 'settings' && (
          <div className="space-y-6">
            {/* Header with Refresh Button */}
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">⚙️ Pengaturan Konfigurasi Member</h2>
              <button
                onClick={async () => {
                  if (confirm('Refresh semua statistik member berdasarkan data transaksi terbaru?')) {
                    try {
                      const response = await axios.post('/admin/refresh-member-stats');
                      if (response.data.success) {
                        alert(`✅ Berhasil update ${response.data.result.updated} member`);
                      }
                    } catch (error) {
                      alert('❌ Gagal refresh statistik member');
                    }
                  }
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                <i className="fas fa-sync-alt mr-2"></i>Refresh Semua Statistik
              </button>
            </div>

            {/* Status Rules */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <span className="text-2xl mr-2">📊</span>
                Aturan Status Member
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Status member ditentukan berdasarkan total deposit dalam 30 hari terakhir
              </p>
              <div className="overflow-x-auto">
                <table className="min-w-full" style={{ borderCollapse: 'collapse' }}>
                  <thead style={{ backgroundColor: '#f9fafb' }}>
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Status</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Min Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Max Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Deskripsi</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberConfig.status.map((rule) => (
                      <tr key={rule.id} className="hover:bg-gray-50" style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <td className="px-4 py-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            rule.value === 'active' ? 'bg-green-100 text-green-800' :
                            rule.value === 'new' ? 'bg-blue-100 text-blue-800' :
                            rule.value === 'churn_risk' ? 'bg-orange-100 text-orange-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {rule.value}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {editingConfig?.id === rule.id ? (
                            <input
                              type="number"
                              value={editingConfig.min_amount}
                              onChange={(e) => setEditingConfig({...editingConfig, min_amount: e.target.value})}
                              className="w-full px-2 py-1 border rounded"
                            />
                          ) : (
                            formatRupiah(rule.min_amount)
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {editingConfig?.id === rule.id ? (
                            <input
                              type="number"
                              value={editingConfig.max_amount || ''}
                              onChange={(e) => setEditingConfig({...editingConfig, max_amount: e.target.value})}
                              placeholder="Kosongkan untuk ∞"
                              className="w-full px-2 py-1 border rounded"
                            />
                          ) : (
                            rule.max_amount ? formatRupiah(rule.max_amount) : '∞'
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {editingConfig?.id === rule.id ? (
                            <input
                              type="text"
                              value={editingConfig.description}
                              onChange={(e) => setEditingConfig({...editingConfig, description: e.target.value})}
                              className="w-full px-2 py-1 border rounded"
                            />
                          ) : (
                            rule.description
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {editingConfig?.id === rule.id ? (
                            <div className="flex gap-2">
                              <button 
                                onClick={handleSaveConfig}
                                className="text-green-600 hover:text-green-800 text-sm"
                              >
                                <i className="fas fa-check"></i> Simpan
                              </button>
                              <button 
                                onClick={handleCancelEdit}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                <i className="fas fa-times"></i> Batal
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => handleEditConfig('status', rule)}
                              className="text-blue-600 hover:text-blue-800 text-sm"
                            >
                              <i className="fas fa-edit"></i> Edit
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Badge Rules */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <span className="text-2xl mr-2">🏆</span>
                Aturan Badge Member
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Badge member ditentukan berdasarkan total deposit dalam 30 hari terakhir
              </p>
              <div className="overflow-x-auto">
                <table className="min-w-full" style={{ borderCollapse: 'collapse' }}>
                  <thead style={{ backgroundColor: '#f9fafb' }}>
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Badge</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Min Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Max Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Deskripsi</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase" style={{ borderBottom: '2px solid #e5e7eb' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberConfig.badge.map((rule) => (
                      <tr key={rule.id} className="hover:bg-gray-50" style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <td className="px-4 py-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            rule.value === 'vip' ? 'bg-purple-100 text-purple-800' :
                            rule.value === 'premium' ? 'bg-yellow-100 text-yellow-800' :
                            rule.value === 'reguler' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {rule.value}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {editingConfig?.id === rule.id ? (
                            <input
                              type="number"
                              value={editingConfig.min_amount}
                              onChange={(e) => setEditingConfig({...editingConfig, min_amount: e.target.value})}
                              className="w-full px-2 py-1 border rounded"
                            />
                          ) : (
                            formatRupiah(rule.min_amount)
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {editingConfig?.id === rule.id ? (
                            <input
                              type="number"
                              value={editingConfig.max_amount || ''}
                              onChange={(e) => setEditingConfig({...editingConfig, max_amount: e.target.value})}
                              placeholder="Kosongkan untuk ∞"
                              className="w-full px-2 py-1 border rounded"
                            />
                          ) : (
                            rule.max_amount ? formatRupiah(rule.max_amount) : '∞'
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {editingConfig?.id === rule.id ? (
                            <input
                              type="text"
                              value={editingConfig.description}
                              onChange={(e) => setEditingConfig({...editingConfig, description: e.target.value})}
                              className="w-full px-2 py-1 border rounded"
                            />
                          ) : (
                            rule.description
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {editingConfig?.id === rule.id ? (
                            <div className="flex gap-2">
                              <button 
                                onClick={handleSaveConfig}
                                className="text-green-600 hover:text-green-800 text-sm"
                              >
                                <i className="fas fa-check"></i> Simpan
                              </button>
                              <button 
                                onClick={handleCancelEdit}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                <i className="fas fa-times"></i> Batal
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => handleEditConfig('badge', rule)}
                              className="text-blue-600 hover:text-blue-800 text-sm"
                            >
                              <i className="fas fa-edit"></i> Edit
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start">
                <i className="fas fa-info-circle text-blue-600 text-xl mt-1 mr-3"></i>
                <div>
                  <h4 className="font-semibold text-blue-900 mb-2">Cara Kerja Auto-Update</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>✓ Setiap upload transaksi, sistem akan otomatis menghitung total deposit 30 hari terakhir</li>
                    <li>✓ Status dan badge member akan diupdate otomatis berdasarkan aturan di atas</li>
                    <li>✓ Last deposit date dan amount diambil dari transaksi terbaru</li>
                    <li>✓ Klik "Refresh Semua Statistik" untuk update manual semua member</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* UPLOAD PAGE */}
        {activePage === 'upload' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-bold text-lg mb-4">📤 Upload Data Member</h3>
              <p className="text-sm text-gray-600 mb-4">Format CSV: id,phone, last_deposit_date, last_deposit_amount, status, badge, total_deposit_last_month</p>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <i className="fas fa-cloud-upload-alt text-4xl text-gray-400 mb-4"></i>
                <p className="text-gray-600 mb-4">Drag & drop file CSV atau klik untuk memilih</p>
                <input 
                  type="file" 
                  accept=".csv" 
                  className="hidden" 
                  id="member-upload"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;

                    const formData = new FormData();
                    formData.append('file', file);

                    try {
                      const response = await axios.post('/upload/members', formData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                      });
                      alert(`✅ Upload berhasil!\n${response.data.stats.inserted} member ditambahkan\n${response.data.stats.updated} member diupdate`);
                      e.target.value = '';
                      // Refresh members data
                      showPage('members');
                    } catch (error) {
                      console.error('Upload error:', error);
                      alert('❌ Upload gagal: ' + (error.response?.data?.message || error.message));
                      e.target.value = '';
                    }
                  }}
                />
                <label 
                  htmlFor="member-upload"
                  className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer inline-block"
                >
                  Pilih File CSV
                </label>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-bold text-lg mb-4">📤 Upload Data Transaksi</h3>
              <p className="text-sm text-gray-600 mb-4">Format CSV: id,nominal,tanggal</p>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <i className="fas fa-cloud-upload-alt text-4xl text-gray-400 mb-4"></i>
                <p className="text-gray-600 mb-4">Drag & drop file CSV atau klik untuk memilih</p>
                <input 
                  type="file" 
                  accept=".csv" 
                  className="hidden" 
                  id="transaction-upload"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;

                    const formData = new FormData();
                    formData.append('file', file);

                    try {
                      const response = await axios.post('/upload/transactions', formData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                      });
                      alert(`✅ Upload berhasil!\n${response.data.stats.inserted} transaksi ditambahkan\n${response.data.stats.updated} transaksi diupdate`);
                      e.target.value = '';
                    } catch (error) {
                      console.error('Upload error:', error);
                      alert('❌ Upload gagal: ' + (error.response?.data?.message || error.message));
                      e.target.value = '';
                    }
                  }}
                />
                <label 
                  htmlFor="transaction-upload"
                  className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 cursor-pointer inline-block"
                >
                  Pilih File CSV
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
