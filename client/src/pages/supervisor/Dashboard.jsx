// client/src/pages/supervisor/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../../services/api';
import Chart from 'chart.js/auto';

const SupervisorDashboard = () => {
  const [stats, setStats] = useState({
    system: { totalMembers: 0, totalAgents: 0, totalDatabase: 0 },
    kpi: { uniqueId: 0, totalValue: 0 },
    memberDistribution: { active: 0, churn_risk: 0, inactive: 0, new: 0 }
  });

  const [agents, setAgents] = useState([]);
  const [activePage, setActivePage] = useState('dashboard');
  
  // Page-specific state
  const [members, setMembers] = useState([]);
  const [databaseAnalysis, setDatabaseAnalysis] = useState(null);
  const [agentReports, setAgentReports] = useState(null);
  const [filters, setFilters] = useState({
    agentId: '',
    startDate: '',
    endDate: '',
    period: 'month',
    status: '',
    search: ''
  });

  const navigate = useNavigate();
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
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Fetch Dashboard Stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get('/admin/dashboard/stats');
        if (response.data.success) {
          setStats({
            system: response.data.stats.system,
            kpi: response.data.stats.kpi,
            memberDistribution: response.data.stats.member_distribution
          });
          renderCharts(response.data.stats);
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };

    fetchStats();
  }, []);

  // Fetch Agents
  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const response = await axios.get('/admin/agents');
        if (response.data.success) {
          setAgents(response.data.agents);
        }
      } catch (error) {
        console.error('Error fetching agents:', error);
      }
    };

    fetchAgents();
  }, []);

  // Render Charts
  const renderCharts = (data) => {
    // Member Distribution Chart
    if (memberChart) {
      memberChart.destroy();
    }

    const memberCtx = document.getElementById('memberChart');
    if (memberCtx) {
      memberChart = new Chart(memberCtx, {
        type: 'doughnut',
        data: {
          labels: ['Active', 'Churn Risk', 'Inactive', 'New'],
          datasets: [{
            data: [
              data.member_distribution.active,
              data.member_distribution.churn_risk,
              data.member_distribution.inactive,
              data.member_distribution.new
            ],
            backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#3b82f6']
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false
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
    { id: 'members', icon: 'fas fa-address-book', label: 'Data Member' }
  ];

  const showPage = async (pageId) => {
    setActivePage(pageId);
    
    if (pageId === 'members') {
      try {
        const response = await axios.get('/admin/members?limit=100&offset=0');
        if (response.data.success) {
          setMembers(response.data.members);
        }
      } catch (error) {
        console.error('Error fetching members:', error);
      }
    } else if (pageId === 'database-analysis') {
      applyFilters();
    } else if (pageId === 'agent-report') {
      // Load agent reports when page opens
      applyFilters();
    }
  };

  // Apply Filters
  const applyFilters = async () => {
    try {
      if (activePage === 'database-analysis') {
        const params = new URLSearchParams();
        if (filters.agentId) params.append('agent_id', filters.agentId);
        if (filters.period) params.append('period', filters.period);

        const response = await axios.get(`/admin/database-analysis?${params.toString()}`);
        if (response.data.success) {
          setDatabaseAnalysis(response.data);
        }
      } else if (activePage === 'agent-report') {
        const params = new URLSearchParams();
        if (filters.agentId) params.append('agent_id', filters.agentId);
        if (filters.startDate) params.append('start_date', filters.startDate);
        if (filters.endDate) params.append('end_date', filters.endDate);

        const response = await axios.get(`/admin/agent-reports?${params.toString()}`);
        console.log('Agent Reports Response:', response.data); // Debug log
        if (response.data.success) {
          setAgentReports(response.data);
          console.log('Agent Reports State Updated:', response.data); // Debug log
        }
      }
    } catch (error) {
      console.error('Error applying filters:', error);
      alert('Error loading data: ' + (error.response?.data?.message || error.message));
    }
  };

  // Handle file uploads
  const handleMemberUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post('/upload/members', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert(`✅ Upload berhasil!\n${response.data.stats.inserted} member ditambahkan\n${response.data.stats.updated} member diupdate`);
      e.target.value = ''; // Clear input
      // Refresh members data if on members page
      if (activePage === 'members') {
        showPage('members');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('❌ Upload gagal: ' + (error.response?.data?.message || error.message));
      e.target.value = ''; // Clear input
    }
  };

  const handleTransactionUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post('/upload/transactions', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert(`✅ Upload berhasil!\n${response.data.stats.inserted} transaksi ditambahkan\n${response.data.stats.updated} transaksi diupdate`);
      e.target.value = ''; // Clear input
    } catch (error) {
      console.error('Upload error:', error);
      alert('❌ Upload gagal: ' + (error.response?.data?.message || error.message));
      e.target.value = ''; // Clear input
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* SIDEBAR */}
      <div className="w-64 bg-white shadow-lg fixed h-full">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center mb-3">
            <div className="bg-amber-100 w-12 h-12 rounded-full flex items-center justify-center">
              <i className="fas fa-user-shield text-amber-600 text-xl"></i>
            </div>
          </div>
          <h1 className="text-xl font-bold text-gray-800">Supervisor CRM</h1>
          <p className="text-xs text-gray-500 mt-1">Game Online</p>
        </div>

        <nav className="mt-4">
          {menuItems.map(item => (
            <div
              key={item.id}
              onClick={() => showPage(item.id)}
              className={`flex items-center px-6 py-3 cursor-pointer transition ${
                activePage === item.id
                  ? 'bg-emerald-50 text-emerald-700 border-l-4 border-emerald-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <i className={`${item.icon} mr-3 w-5`}></i>
              <span className="font-medium">{item.label}</span>
            </div>
          ))}
        </nav>

        <div className="absolute bottom-0 w-full p-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
          >
            <i className="fas fa-sign-out-alt mr-2"></i>
            Logout
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="ml-64 flex-1 p-8">
        {/* DASHBOARD */}
        {activePage === 'dashboard' && (
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-8">Dashboard Supervisor</h1>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Agent</p>
                    <h3 className="text-3xl font-bold text-gray-800 mt-2">{stats.system.totalAgents}</h3>
                  </div>
                  <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center">
                    <i className="fas fa-users text-blue-600 text-xl"></i>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Unique ID Valid</p>
                    <h3 className="text-3xl font-bold text-gray-800 mt-2">{stats.kpi.uniqueId}</h3>
                  </div>
                  <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center">
                    <i className="fas fa-check-circle text-green-600 text-xl"></i>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Value Valid</p>
                    <h3 className="text-2xl font-bold text-gray-800 mt-2">{formatRupiah(stats.kpi.totalValue)}</h3>
                  </div>
                  <div className="bg-amber-100 w-12 h-12 rounded-lg flex items-center justify-center">
                    <i className="fas fa-coins text-amber-600 text-xl"></i>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Agent Performance */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">👥 Performa Tim Agent</h2>
                <div className="space-y-3">
                  {agents.slice(0, 5).map((agent, index) => (
                    <div key={agent.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <div className="bg-emerald-100 w-8 h-8 rounded-full flex items-center justify-center mr-3">
                          <span className="text-emerald-700 font-bold text-sm">{index + 1}</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{agent.name}</p>
                          <p className="text-xs text-gray-500">{agent.accuracy_rate} akurasi</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-emerald-600">{agent.unique_ids_valid} ID</p>
                        <p className="text-xs text-gray-500">{formatRupiah(agent.total_value_valid)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Member Distribution */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-4">📊 Distribusi Member</h2>
                <div style={{ height: '250px' }}>
                  <canvas id="memberChart"></canvas>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="text-center p-2 bg-green-50 rounded">
                    <p className="text-xs text-gray-600">Active</p>
                    <p className="font-bold text-green-600">{stats.memberDistribution.active}</p>
                  </div>
                  <div className="text-center p-2 bg-amber-50 rounded">
                    <p className="text-xs text-gray-600">Churn Risk</p>
                    <p className="font-bold text-amber-600">{stats.memberDistribution.churn_risk}</p>
                  </div>
                  <div className="text-center p-2 bg-red-50 rounded">
                    <p className="text-xs text-gray-600">Inactive</p>
                    <p className="font-bold text-red-600">{stats.memberDistribution.inactive}</p>
                  </div>
                  <div className="text-center p-2 bg-blue-50 rounded">
                    <p className="text-xs text-gray-600">New</p>
                    <p className="font-bold text-blue-600">{stats.memberDistribution.new}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DATA MEMBER */}
        {activePage === 'members' && (
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-8">📋 Data Member</h1>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="Cari member ID atau phone..."
                    value={filters.search}
                    onChange={(e) => setFilters({...filters, search: e.target.value})}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({...filters, status: e.target.value})}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Semua Status</option>
                    <option value="active">Active</option>
                    <option value="churn_risk">Churn Risk</option>
                    <option value="inactive">Inactive</option>
                    <option value="new">New</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Deposit</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Badge</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {members.map(member => (
                      <tr key={member.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{member.id}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{member.phone}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(member.last_deposit_date)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatRupiah(member.last_deposit_amount)}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                            member.status === 'active' ? 'bg-green-100 text-green-800' :
                            member.status === 'churn_risk' ? 'bg-amber-100 text-amber-800' :
                            member.status === 'inactive' ? 'bg-red-100 text-red-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {member.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                            member.badge === 'vip' ? 'bg-yellow-100 text-yellow-800' :
                            member.badge === 'premium' ? 'bg-blue-100 text-blue-800' :
                            member.badge === 'reguler' ? 'bg-green-100 text-green-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {member.badge}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* UPLOAD DATA */}
        {activePage === 'upload' && (
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-8">📤 Upload Data</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl shadow-sm p-8 text-center">
                <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-users text-blue-600 text-2xl"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Database Member</h3>
                <p className="text-sm text-gray-600 mb-6">Format: id,nomor_hp</p>
                <input
                  type="file"
                  id="memberFile"
                  accept=".csv"
                  onChange={handleMemberUpload}
                  className="hidden"
                />
                <button
                  onClick={() => document.getElementById('memberFile').click()}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition"
                >
                  <i className="fas fa-upload mr-2"></i>
                  Pilih File CSV
                </button>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-8 text-center">
                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-coins text-green-600 text-2xl"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Transaksi Harian</h3>
                <p className="text-sm text-gray-600 mb-6">Format: id,nominal,tanggal</p>
                <input
                  type="file"
                  id="transactionFile"
                  accept=".csv"
                  onChange={handleTransactionUpload}
                  className="hidden"
                />
                <button
                  onClick={() => document.getElementById('transactionFile').click()}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition"
                >
                  <i className="fas fa-upload mr-2"></i>
                  Pilih File CSV
                </button>
              </div>
            </div>
          </div>
        )}

        {/* AGENT REPORT */}
        {activePage === 'agent-report' && (
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-8">📈 Laporan Agent</h1>

            <div className="bg-gray-50 rounded-xl p-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select
                  value={filters.agentId}
                  onChange={(e) => setFilters({...filters, agentId: e.target.value})}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Semua Agent</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters({...filters, startDate: e.target.value})}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters({...filters, endDate: e.target.value})}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                onClick={applyFilters}
                className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg font-medium transition"
              >
                Terapkan Filter
              </button>
            </div>

            {agentReports && agentReports.agentSummary && agentReports.agentSummary.length > 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-bold text-gray-800 mb-4">Ringkasan Agent</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Database</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Responded</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unique ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Value</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {agentReports.agentSummary.map((agent, index) => (
                        <tr key={agent.id || index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{agent.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.total_database}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.responded_count}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agent.unique_id_valid}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatRupiah(agent.total_value_valid)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm p-6 text-center">
                <p className="text-gray-500">
                  {agentReports ? 'Tidak ada data untuk ditampilkan' : 'Klik "Terapkan Filter" untuk melihat data'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* DATABASE ANALYSIS */}
        {activePage === 'database-analysis' && (
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-8">🔍 Analisis Database</h1>

            <div className="bg-gray-50 rounded-xl p-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select
                  value={filters.agentId}
                  onChange={(e) => setFilters({...filters, agentId: e.target.value})}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">Semua Agent</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
                <select
                  value={filters.period}
                  onChange={(e) => setFilters({...filters, period: e.target.value})}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="today">Hari Ini</option>
                  <option value="week">7 Hari Terakhir</option>
                  <option value="month">30 Hari Terakhir</option>
                </select>
              </div>
              <button
                onClick={applyFilters}
                className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg font-medium transition"
              >
                Terapkan Filter
              </button>
            </div>

            {databaseAnalysis && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">📊 Statistik Database</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="text-gray-600">Total Database</span>
                      <span className="font-bold text-gray-900">{databaseAnalysis.statistics.total_generated}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <span className="text-gray-600">Active</span>
                      <span className="font-bold text-green-600">{databaseAnalysis.statistics.active_count}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                      <span className="text-gray-600">Inactive</span>
                      <span className="font-bold text-red-600">{databaseAnalysis.statistics.inactive_count}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span className="text-gray-600">Responded</span>
                      <span className="font-bold text-blue-600">{databaseAnalysis.statistics.responded_count}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                      <span className="text-gray-600">Complaints</span>
                      <span className="font-bold text-amber-600">{databaseAnalysis.statistics.complaint_count}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">💬 Top Complaints</h3>
                  <div className="space-y-2">
                    {databaseAnalysis.complaints.slice(0, 5).map((complaint, index) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <span className="text-sm text-gray-700 truncate flex-1">{complaint.complaint_text}</span>
                        <span className="ml-2 px-2 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded">{complaint.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SupervisorDashboard;
