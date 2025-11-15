// client/src/pages/agent/Reports.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../../services/api';

const Reports = () => {
  const [formData, setFormData] = useState({
    member_id: '',
    transaction_date: new Date().toISOString().split('T')[0],
    amount: '',
    proof_file: null
  });
  const [reports, setReports] = useState([]);
  const navigate = useNavigate();

  // === LOAD REPORTS DARI API ===
  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await axios.get('/agent/my-reports');
        if (response.data.success) {
          setReports(response.data.reports);
        }
      } catch (error) {
        console.error('Error fetching reports:', error);
      }
    };
    
    fetchReports();
  }, []);

  // === FORMAT RUPIAH ===
  const formatRupiah = (angka) => {
    if (!angka && angka !== 0) return '#N/A';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(angka);
  };

  // === HANDLE INPUT CHANGE ===
  const handleChange = (e) => {
    const { name, value, files } = e.target;
    
    if (name === 'proof_file') {
      setFormData({
        ...formData,
        proof_file: files[0] || null
      });
    } else {
      setFormData({
        ...formData,
        [name]: value
      });
    }
  };

  // === RESUBMIT LAPORAN (UPDATE EXISTING) ===
  const handleResubmit = async (reportId) => {
    if (!formData.member_id || !formData.transaction_date || !formData.amount) {
      alert('⚠️ Harap isi semua kolom!');
      return;
    }
    
    try {
      const submitData = new FormData();
      submitData.append('member_id', formData.member_id);
      submitData.append('transaction_date', formData.transaction_date);
      submitData.append('amount', formData.amount);
      
      if (formData.proof_file) {
        submitData.append('proof_file', formData.proof_file);
      }
      
      const response = await axios.put(`/agent/reports/${reportId}`, submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success) {
        alert('✅ Laporan berhasil diperbarui!');
        
        // Refresh reports list
        const reportsResponse = await axios.get('/agent/my-reports');
        if (reportsResponse.data.success) {
          setReports(reportsResponse.data.reports);
        }
        
        // Reset form
        setFormData({ 
          member_id: '', 
          transaction_date: new Date().toISOString().split('T')[0], 
          amount: '',
          proof_file: null
        });
        
        const fileInput = document.querySelector('input[name="proof_file"]');
        if (fileInput) fileInput.value = '';
      }
    } catch (error) {
      console.error('❌ Error resubmitting report:', error);
      alert('❌ Gagal memperbarui laporan! ' + (error.response?.data?.message || error.message));
    }
  };

  // === SUBMIT LAPORAN ===
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.member_id || !formData.transaction_date || !formData.amount) {
      alert('⚠️ Harap isi semua kolom!');
      return;
    }
    
    try {
      // Create FormData for multipart upload
      const submitData = new FormData();
      submitData.append('member_id', formData.member_id);
      submitData.append('transaction_date', formData.transaction_date);
      submitData.append('amount', formData.amount);
      
      if (formData.proof_file) {
        submitData.append('proof_file', formData.proof_file);
      }
      
      // Submit to backend with multipart/form-data
      const response = await axios.post('/agent/reports', submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success) {
        // Add to local state
        const newReport = {
          id: response.data.report_id,
          member_id: formData.member_id,
          transaction_date: formData.transaction_date,
          amount: formData.amount,
          proof_file: response.data.proof_file || null,
          reported_date: new Date().toISOString().split('T')[0],
          status: response.data.status
        };
        
        setReports([...reports, newReport]);
        
        setFormData({ 
          member_id: '', 
          transaction_date: new Date().toISOString().split('T')[0], 
          amount: '',
          proof_file: null
        });
        
        // Reset file input
        const fileInput = document.querySelector('input[name="proof_file"]');
        if (fileInput) fileInput.value = '';
        
        alert('✅ Laporan berhasil dikirim!');
      }
    } catch (error) {
      console.error('❌ Error submitting report:', error);
      alert('❌ Gagal mengirim laporan! ' + (error.response?.data?.message || error.message));
    }
  };

  // Status updates are now handled by backend automatically

  // === VIEW PROOF FILE ===
  const handleViewProof = async (filename) => {
    try {
      const response = await axios.get(`/reports/proof/${filename}`);
      
      if (response.data.success) {
        const { data, mimeType } = response.data;
        
        // Convert base64 to blob and open in new tab
        const byteCharacters = atob(data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });
        
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        
        // Clean up URL after opening
        setTimeout(() => URL.revokeObjectURL(url), 100);
      }
    } catch (error) {
      console.error('Error viewing proof file:', error);
      alert('❌ Gagal membuka file bukti!');
    }
  };

  // === LOGOUT ===
  const handleLogout = () => {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* HEADER MOBILE-FIRST */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <div className="bg-blue-100 w-10 h-10 rounded-full flex items-center justify-center">
              <i className="fas fa-file-alt text-blue-600 text-lg"></i>
            </div>
            <div className="ml-3">
              <h1 className="text-xl font-bold text-gray-800">Laporan Transaksi</h1>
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
        {/* FORM LAPORAN */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center">
            <i className="fas fa-file-alt mr-2 text-blue-600"></i> Laporkan Transaksi
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">ID Member</label>
              <input
                type="text"
                name="member_id"
                value={formData.member_id}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg"
                placeholder="Contoh: GAME12345"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Tanggal Transaksi</label>
              <input
                type="date"
                name="transaction_date"
                value={formData.transaction_date}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Nominal (Rp)</label>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg"
                placeholder="500000"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">
                Bukti Transaksi (Optional)
                <span className="text-xs text-gray-500 ml-2">Foto/PDF max 5MB</span>
              </label>
              <input
                type="file"
                name="proof_file"
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg"
                accept="image/jpeg,image/jpg,image/png,application/pdf"
              />
              {formData.proof_file && (
                <p className="text-xs text-gray-600 mt-1">
                  📎 {formData.proof_file.name}
                </p>
              )}
            </div>
            
            <button
              type="submit"
              className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-xl font-medium"
            >
              Kirim Laporan
            </button>
          </form>
        </div>

        {/* RIWAYAT LAPORAN */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center">
            <i className="fas fa-history mr-2 text-gray-600"></i> Riwayat Laporan
          </h2>
          
          {reports.length === 0 ? (
            <p className="text-gray-500 text-center py-6">Belum ada laporan.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nominal</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bukti</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {[...reports].reverse().map(report => {
                    let statusText, statusClass;
                    
                    if (report.status === 'today') {
                      statusText = '📅 Hari Ini';
                      statusClass = 'bg-blue-100 text-blue-800';
                    } else if (report.status === 'pending') {
                      statusText = '⏳ Menunggu Validasi';
                      statusClass = 'bg-yellow-100 text-yellow-800';
                    } else if (report.status === 'valid') {
                      statusText = '✅ Valid';
                      statusClass = 'bg-green-100 text-green-800';
                    } else {
                      statusText = `❌ Error: ${report.error_reason || 'Transaksi tidak terdaftar'}`;
                      statusClass = 'bg-red-100 text-red-800';
                    }
                    
                    return (
                      <tr key={report.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {report.member_id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {report.transaction_date}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatRupiah(report.amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {report.proof_file ? (
                            <button
                              onClick={() => handleViewProof(report.proof_file)}
                              className="text-blue-600 hover:text-blue-800 underline"
                            >
                              📎 Lihat
                            </button>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusClass}`}>
                            {statusText}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          {report.status === 'error' && (
                            <button 
                              onClick={() => {
                                setFormData({
                                  member_id: report.member_id,
                                  transaction_date: report.transaction_date,
                                  amount: report.amount,
                                  proof_file: null
                                });
                                // Scroll to form
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                                // Store report ID for resubmission
                                const submitBtn = document.querySelector('button[type="submit"]');
                                if (submitBtn) {
                                  submitBtn.onclick = (e) => {
                                    e.preventDefault();
                                    handleResubmit(report.report_id || report.id);
                                  };
                                  submitBtn.textContent = 'Update Laporan';
                                  submitBtn.classList.add('bg-orange-600', 'hover:bg-orange-700');
                                  submitBtn.classList.remove('bg-purple-600', 'hover:bg-purple-700');
                                }
                              }}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              ✏️ Edit & Kirim Ulang
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM NAVIGATION */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
        <div className="grid grid-cols-4">
          <button 
            onClick={() => navigate('/agent/dashboard')}
            className="flex flex-col items-center py-3 text-gray-600 hover:text-emerald-600"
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
            className="flex flex-col items-center py-3 text-emerald-600 font-medium"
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

export default Reports;