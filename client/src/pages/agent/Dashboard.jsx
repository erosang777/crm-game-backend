// client/src/pages/agent/Dashboard.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../../services/api';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    system: { 
      totalMembers: 0, 
      totalAgents: 0, 
      totalSupervisors: 0, 
      totalDatabase: 0 
    },
    kpi: { 
      uniqueId: 0, 
      totalValue: 0, 
      churnRate: 0, 
      retention: 0 
    },
    alerts: []
  });
  const navigate = useNavigate();

  // === CEK LOGIN ===
  useEffect(() => {
    const userData = localStorage.getItem('crm_user');
    if (!userData) {
      navigate('/login');
      return;
    }
    
    try {
      const parsed = JSON.parse(userData);
      if (parsed.role !== 'agent') {
        navigate('/login');
        return;
      }
      setUser(parsed);
    } catch (e) {
      navigate('/login');
    }
  }, [navigate]);

  // === AMBIL STATISTIK ===
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get('/agent/dashboard/stats');
        if (response.data.success) {
          const apiStats = response.data.stats;
          setStats({
            today: apiStats.today,
            monthly: apiStats.monthly,
            target: apiStats.target,
            system: { 
              totalMembers: 0, 
              totalAgents: 0, 
              totalSupervisors: 0, 
              totalDatabase: apiStats.monthly.total_database 
            },
            kpi: { 
              uniqueId: apiStats.monthly.unique_id_valid, 
              totalValue: apiStats.monthly.total_value_valid, 
              churnRate: 0, 
              retention: 0 
            },
            alerts: []
          });
        }
      } catch (error) {
        console.error('❌ Gagal ambil statistik:', error.message);
        // Fallback to dummy data if API fails
        setStats({
          today: { unique_id: 2, value_valid: 1500000, whatsapp: 5, follow_up: 3 },
          monthly: { unique_id_valid: 42, total_value_valid: 21000000, id_error: 3, value_error: 1200000, active_rate: "59.8", active_count: 52, total_database: 87 },
          target: { unique_id: { current: 42, target: 50, percentage: "84.0" }, value: { current: 21000000, target: 25000000, percentage: "84.0" } },
          system: { totalMembers: 0, totalAgents: 0, totalSupervisors: 0, totalDatabase: 87 },
          kpi: { uniqueId: 42, totalValue: 21000000, churnRate: 0, retention: 0 },
          alerts: []
        });
      }
    };

    if (user) {
      fetchStats();
    }
  }, [user]);

  // === FORMAT RUPIAH ===
  const formatRupiah = (angka) => {
    if (!angka && angka !== 0) return '#N/A';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(angka);
  };

  // === LOGOUT ===
  const handleLogout = () => {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    navigate('/login');
  };

  if (!user) return <div className="min-h-screen flex items-center justify-center bg-gray-50">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* HEADER MOBILE-FIRST */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <div className="bg-emerald-100 w-10 h-10 rounded-full flex items-center justify-center">
              <i className="fas fa-crown text-emerald-600 text-lg"></i>
            </div>
            <div className="ml-3">
              <h1 className="text-xl font-bold text-gray-800">Halo, {user.name || user.email.split('@')[0]}!</h1>
              <p className="text-sm text-gray-500">Agent CRM</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="text-sm text-gray-600 hover:text-gray-900 flex items-center"
          >
            <i className="fas fa-sign-out-alt mr-1"></i> Logout
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="max-w-7xl mx-auto px-4 py-6 pb-24 space-y-6">
        {/* STATISTIK HARI INI */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center">
            <i className="fas fa-calendar-day mr-2 text-emerald-600"></i> Hari Ini
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-sm text-gray-600">Unique ID</div>
              <div className="text-xl font-bold" id="todayUniqueId">{stats.today?.unique_id || 0}</div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-sm text-gray-600">Value Valid</div>
              <div className="text-xl font-bold" id="todayValue">{formatRupiah(stats.today?.value_valid || 0)}</div>
            </div>
            <div className="text-center p-3 bg-amber-50 rounded-lg">
              <div className="text-sm text-gray-600">WhatsApp</div>
              <div className="text-xl font-bold" id="todayWhatsApp">{stats.today?.whatsapp || 0}</div>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <div className="text-sm text-gray-600">Follow-up</div>
              <div className="text-xl font-bold" id="todayFollowup">{stats.today?.follow_up || 0}</div>
            </div>
          </div>
        </div>

        {/* BULAN INI */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center">
            <i className="fas fa-chart-bar mr-2 text-blue-600"></i> Bulan Ini
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span>Unique ID Valid</span>
              <span className="font-semibold" id="monthlyUniqueId">{stats.monthly?.unique_id_valid || 0}</span>
            </div>
            <div className="flex justify-between">
              <span>Total Value Valid</span>
              <span className="font-semibold" id="monthlyValue">{formatRupiah(stats.monthly?.total_value_valid || 0)}</span>
            </div>
            <div className="flex justify-between text-red-600">
              <span>ID Error</span>
              <span className="font-semibold" id="monthlyErrors">{stats.monthly?.id_error || 0}</span>
            </div>
            <div className="flex justify-between text-red-600">
              <span>Value Error</span>
              <span className="font-semibold" id="monthlyErrorValue">{formatRupiah(stats.monthly?.value_error || 0)}</span>
            </div>
            <div>
              <p className="text-sm text-gray-600">Aktif Database</p>
              <p className="font-semibold" id="activeRate">{stats.monthly?.active_rate || 0}% ({stats.monthly?.active_count || 0}/{stats.monthly?.total_database || 0})</p>
            </div>
          </div>
        </div>

        {/* TARGET */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-3 flex items-center">
            <i className="fas fa-bullseye mr-2 text-amber-600"></i> Target Bulanan
          </h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Unique ID</span>
                <span id="targetUniqueId">{stats.target?.unique_id?.current || 0}/{stats.target?.unique_id?.target || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  id="progressUniqueId" 
                  className="bg-emerald-500 h-2 rounded-full" 
                  style={{ width: `${stats.target?.unique_id?.percentage || 0}%` }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Value</span>
                <span id="targetValue">{formatRupiah(stats.target?.value?.current || 0)} / {formatRupiah(stats.target?.value?.target || 0)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  id="progressValue" 
                  className="bg-blue-500 h-2 rounded-full" 
                  style={{ width: `${stats.target?.value?.percentage || 0}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* PERINGATAN */}
        <div id="warningSection" className="bg-amber-50 border border-amber-200 rounded-xl p-5">
          <h2 className="font-bold text-amber-800 mb-3 flex items-center">
            <i className="fas fa-bell mr-2"></i> Perlu Perhatian
          </h2>
          <ul className="text-amber-700 text-sm space-y-2">
            <li className="flex items-start">
              <i className="fas fa-star text-amber-500 mt-0.5 mr-2"></i>
              <span><strong>2 member VIP</strong> berisiko churn</span>
            </li>
            <li className="flex items-start">
              <i className="fas fa-user text-red-500 mt-0.5 mr-2"></i>
              <span>Agent Budi: error rate <strong>22%</strong></span>
            </li>
          </ul>
        </div>

        {/* AKSI CEPAT */}
        <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={() => navigate('/agent/generate')} 
            className="bg-emerald-600 hover:bg-emerald-700 text-white py-3 px-4 rounded-xl flex items-center justify-center transition"
          >
            <i className="fas fa-phone mr-2"></i> Generate
          </button>
          <button 
            onClick={() => navigate('/agent/reports')} 
            className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-xl flex items-center justify-center transition"
          >
            <i className="fas fa-file-alt mr-2"></i> Laporan
          </button>
        </div>

        {/* BULAN LALU */}
        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
          <h3 className="font-medium text-gray-800 mb-2 flex items-center">
            <i className="fas fa-history mr-2 text-gray-600"></i> Bulan Lalu vs Sekarang
          </h3>
          <p className="text-sm text-gray-600 mt-2">
            Unique ID: <span className="text-green-600">38 → 42 ↑10.5%</span><br/>
            Value: <span className="text-green-600">{formatRupiah(19000000)} → {formatRupiah(21000000)} ↑11.8%</span>
          </p>
        </div>
      </div>

      {/* BOTTOM NAVIGATION */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="grid grid-cols-4">
          <button 
            onClick={() => navigate('/agent/dashboard')}
            className="flex flex-col items-center py-3 text-emerald-600 font-medium"
          >
            <i className="fas fa-home text-lg"></i>
            <span className="text-xs mt-1">Dashboard</span>
          </button>
          <button 
            onClick={() => navigate('/agent/generate')}
            className="flex flex-col items-center py-3 text-gray-600 hover:text-emerald-600"
          >
            <i className="fas fa-phone text-lg"></i>
            <span className="text-xs mt-1">Generate</span>
          </button>
          <button 
            onClick={() => navigate('/agent/reports')}
            className="flex flex-col items-center py-3 text-gray-600 hover:text-emerald-600"
          >
            <i className="fas fa-file-alt text-lg"></i>
            <span className="text-xs mt-1">Laporan</span>
          </button>
          <button 
            onClick={() => navigate('/agent/followup')}
            className="flex flex-col items-center py-3 text-gray-600 hover:text-emerald-600"
          >
            <i className="fas fa-clock text-lg"></i>
            <span className="text-xs mt-1">Hubungi Nanti</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;