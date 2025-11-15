// client/src/pages/agent/Generate.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../../services/api';

const HAS_UNFINISHED_FORM = 'agent_has_unfinished_form';

const Generate = () => {
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generatedCount, setGeneratedCount] = useState(0);
  const [formData, setFormData] = useState({
    status: '',
    response: '',
    action: '',
    complaint_text: '',
    follow_up_scheduled: '',
    follow_up_scheduled_time: ''
  });
  const navigate = useNavigate();
  const DAILY_QUOTA = 5;

  // === LOAD KUOTA & STATE ===
  useEffect(() => {
    const count = parseInt(localStorage.getItem('agent_quota') || '0');
    setGeneratedCount(count);
    
    // Cek apakah ada form yang belum selesai
    const unfinished = localStorage.getItem(HAS_UNFINISHED_FORM);
    if (unfinished) {
      try {
        const data = JSON.parse(unfinished);
        setMember(data.member);
        setFormData(data.formData);
      } catch (e) {
        console.error('❌ Gagal load form unfinished');
      }
    }
  }, []);

  // === UPDATE KUOTA ===
  const updateQuota = (newCount) => {
    setGeneratedCount(newCount);
    localStorage.setItem('agent_quota', newCount.toString());
  };

  // === FORMAT RUPIAH ===
  const formatRupiah = (angka) => {
    if (!angka && angka !== 0) return '#N/A';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(angka);
  };

  // === MASK PHONE NUMBER ===
  const maskPhoneNumber = (phone) => {
    if (!phone) return '';
    return phone.replace(/(\d{4})\d+(\d{4})/, '$1-XXXX-$2');
  };

  // === HANDLE FORM CHANGE ===
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    
    setFormData({
      ...formData,
      [name]: newValue
    });
    
    // Reset child fields
    if (name === 'status' && value !== 'active') {
      setFormData(prev => ({
        ...prev,
        response: '',
        action: '',
        complaint_text: '',
        follow_up_scheduled: '',
        follow_up_scheduled_time: ''
      }));
    }
    
    if (name === 'response' && value !== 'yes') {
      setFormData(prev => ({
        ...prev,
        action: '',
        complaint_text: '',
        follow_up_scheduled: '',
        follow_up_scheduled_time: ''
      }));
    }
    
    if (name === 'action') {
      setFormData(prev => ({
        ...prev,
        complaint_text: value === 'complaint' ? prev.complaint_text : '',
        follow_up_scheduled: value === 'later' ? prev.follow_up_scheduled : '',
        follow_up_scheduled_time: value === 'later' ? prev.follow_up_scheduled_time : ''
      }));
    }
  };

  // === GENERATE NOMOR BARU (DENGAN PROTEKSI) ===
  const handleGenerate = async () => {
    // ✅ CEK APAKAH MASIH ADA FORM BELUM SELESAI
    const hasUnfinished = localStorage.getItem(HAS_UNFINISHED_FORM);
    if (hasUnfinished) {
      alert('⚠️ Harap selesaikan form sebelumnya terlebih dahulu!');
      return;
    }
    
    if (generatedCount >= DAILY_QUOTA) {
      alert('❌ Kuota harian habis!');
      return;
    }
    
    setLoading(true);
    try {
      // Call backend API to generate member
      const response = await axios.get('/agent/generate');
      
      if (response.data.success) {
        const memberData = response.data.member;
        const newMember = {
          id: memberData.id,
          phone: memberData.phone, // Already masked by backend
          phone_masked: memberData.phone,
          lastDepositDate: memberData.last_deposit_date,
          lastDepositAmount: memberData.last_deposit_amount,
          badge: memberData.badge,
          status: memberData.status
        };
        
        setMember(newMember);
        
        // ✅ SIMPAN STATE "SEDANG GENERATE" dengan data yang benar
        localStorage.setItem(HAS_UNFINISHED_FORM, JSON.stringify({
          member: newMember,
          formData: {
            status: '',
            response: '',
            action: '',
            complaint_text: '',
            follow_up_scheduled: '',
            follow_up_scheduled_time: ''
          }
        }));
      }
      
      // Reset form
      setFormData({
        status: '',
        response: '',
        action: '',
        complaint_text: '',
        follow_up_scheduled: '',
        follow_up_scheduled_time: ''
      });
    } catch (error) {
      console.error('Generate member error:', error);
      
      // Show detailed error message
      if (error.response) {
        // Server responded with error
        const errorMsg = error.response.data.message || error.response.data.error || 'Gagal generate nomor!';
        alert(`❌ ${errorMsg}\n\nStatus: ${error.response.status}\n\nSilakan:\n1. Pastikan database memiliki data member\n2. Cek apakah ada member dengan status 'churn_risk' atau 'inactive'\n3. Atau hubungi admin untuk menambahkan data`);
      } else if (error.request) {
        // Request made but no response
        alert('❌ Tidak ada respon dari server!\n\nPastikan backend berjalan di port 3000.');
      } else {
        // Something else happened
        alert('❌ Error: ' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // === SIMPAN FOLLOW-UP ===
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validasi form wajib diisi
    if (!formData.status) {
      alert('⚠️ Harap pilih status nomor!');
      return;
    }
    
    if (formData.status === 'active' && !formData.response) {
      alert('⚠️ Harap pilih respon!');
      return;
    }
    
    if (formData.response === 'yes' && !formData.action) {
      alert('⚠️ Harap pilih tindakan!');
      return;
    }
    
    if (formData.action === 'complaint' && !formData.complaint_text) {
      alert('⚠️ Harap isi keluhan!');
      return;
    }
    
    if (formData.action === 'later' && (!formData.follow_up_scheduled || !formData.follow_up_scheduled_time)) {
      alert('⚠️ Harap isi tanggal & jam follow-up!');
      return;
    }
    
    try {
      // Prepare follow-up data for backend
      const followUpData = {
        member_id: member.id,
        is_active: formData.status === 'active',
        responded: formData.response === 'yes' ? true : (formData.response === 'no' ? false : null),
        has_complaint: formData.action === 'complaint' ? true : (formData.action === 'later' ? false : null),
        complaint_text: formData.complaint_text || null,
        follow_up_scheduled: formData.follow_up_scheduled && formData.follow_up_scheduled_time 
          ? `${formData.follow_up_scheduled}T${formData.follow_up_scheduled_time}:00.000Z` 
          : null,
      };

      // Submit to backend
      const response = await axios.post('/agent/follow-up', followUpData);
      
      if (response.data.success) {
        // Increment quota
        updateQuota(generatedCount + 1);
        
        // ✅ HAPUS STATE "SEDANG GENERATE"
        localStorage.removeItem(HAS_UNFINISHED_FORM);
        
        // Reset form & kartu
        setMember(null);
        setFormData({ 
          status: '', 
          response: '', 
          action: '', 
          complaint_text: '', 
          follow_up_scheduled: '', 
          follow_up_scheduled_time: '' 
        });
        
        alert('✅ Follow-up berhasil disimpan!');
      }
    } catch (error) {
      console.error('❌ Error submitting follow-up:', error);
      alert('❌ Gagal menyimpan follow-up! ' + (error.response?.data?.message || error.message));
    }
  };

  // === LOGOUT ===
  const handleLogout = () => {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    localStorage.removeItem(HAS_UNFINISHED_FORM);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* HEADER MOBILE-FIRST */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <div className="bg-emerald-100 w-10 h-10 rounded-full flex items-center justify-center">
              <i className="fas fa-phone text-emerald-600 text-lg"></i>
            </div>
            <div className="ml-3">
              <h1 className="text-xl font-bold text-gray-800">Generate Nomor</h1>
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

      <div className="max-w-7xl mx-auto px-4 py-6 pb-24 space-y-6">
        {/* GENERATE NOMOR */}
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-4">📲 Generate Nomor</h2>
          
          <button 
            onClick={handleGenerate}
            disabled={loading || generatedCount >= DAILY_QUOTA}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-medium transition disabled:opacity-50"
          >
            {loading ? 'Memproses...' : <><i className="fas fa-plus mr-2"></i> Ambil Nomor Baru</>}
          </button>
          
          <p className="text-sm text-gray-500 mt-3 text-center">
            Kuota hari ini: <span id="quota">{DAILY_QUOTA - generatedCount}</span>/{DAILY_QUOTA} tersisa
          </p>
        </div>

        {/* KARTU MEMBER (JIKA ADA) */}
        {member && (
          <div className="bg-white rounded-xl shadow-sm p-5">
            <div className="mb-4 p-3 bg-gray-50 rounded-lg">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <div className="font-bold text-lg">{member.id}</div>
                  <span className={`badge-${member.badge} status-badge`}>
                    {member.badge.toUpperCase()}
                  </span>
                </div>
                <span className={`status-${member.status === 'churn_risk' ? 'churn' : member.status} status-badge`}>
                  {member.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <div className="mt-2 text-sm text-gray-600">
                <p>Last Deposit: {member.lastDepositDate || '#N/A'}</p>
                <p>Nominal: {member.lastDepositAmount ? formatRupiah(member.lastDepositAmount) : '#N/A'}</p>
              </div>
            </div>

            <p className="font-medium mb-2">Nomor HP:</p>
            <p className="font-mono mb-3">{member.phone_masked}</p>
            <a 
              href={`https://wa.me/${member.phone}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-medium mb-6"
            >
              <i className="fab fa-whatsapp mr-2"></i> Chat via WhatsApp
            </a>

            {/* FORM FOLLOW-UP */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <h3 className="font-bold text-gray-800 mb-3">📊 Status Nomor</h3>
              
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="status"
                    value="inactive"
                    checked={formData.status === 'inactive'}
                    onChange={handleChange}
                    className="h-4 w-4 text-red-600 mr-2"
                  />
                  Tidak Aktif
                </label>
                
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="status"
                    value="active"
                    checked={formData.status === 'active'}
                    onChange={handleChange}
                    className="h-4 w-4 text-green-600 mr-2"
                  />
                  Aktif
                </label>
              </div>

              {/* RESPONSE SECTION */}
              {formData.status === 'active' && (
                <div className="ml-6 space-y-3">
                  <h4 className="font-medium text-gray-800">💬 Respon?</h4>
                  
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="response"
                        value="no"
                        checked={formData.response === 'no'}
                        onChange={handleChange}
                        className="h-4 w-4 text-gray-600 mr-2"
                      />
                      Tidak Respon
                    </label>
                    
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="response"
                        value="yes"
                        checked={formData.response === 'yes'}
                        onChange={handleChange}
                        className="h-4 w-4 text-blue-600 mr-2"
                      />
                      Respon
                    </label>
                  </div>

                  {/* ACTION SECTION */}
                  {formData.response === 'yes' && (
                    <div className="ml-10 space-y-3">
                      <label className="flex items-start">
                        <input
                          type="radio"
                          name="action"
                          value="complaint"
                          checked={formData.action === 'complaint'}
                          onChange={handleChange}
                          className="mt-1 h-4 w-4 text-red-600 mr-2"
                        />
                        <span>Keluhan</span>
                      </label>
                      
                      {formData.action === 'complaint' && (
                        <textarea
                          name="complaint_text"
                          value={formData.complaint_text}
                          onChange={handleChange}
                          placeholder="Contoh: ID tidak bagus, kalah terus..."
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        />
                      )}
                      
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="action"
                          value="later"
                          checked={formData.action === 'later'}
                          onChange={handleChange}
                          className="h-4 w-4 text-amber-600 mr-2"
                        />
                        <span>Hubungi Nanti</span>
                      </label>
                      
                      {formData.action === 'later' && (
                        <div className="ml-6 space-y-2">
                          <input
                            type="date"
                            name="follow_up_scheduled"
                            value={formData.follow_up_scheduled}
                            onChange={handleChange}
                            className="w-full p-2 border border-gray-300 rounded text-sm"
                          />
                          <input
                            type="time"
                            name="follow_up_scheduled_time"
                            value={formData.follow_up_scheduled_time}
                            onChange={handleChange}
                            className="w-full p-2 border border-gray-300 rounded text-sm"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-medium mt-6"
              >
                Simpan & Selesai
              </button>
            </form>
          </div>
        )}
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
            className="flex flex-col items-center py-3 text-emerald-600 font-medium"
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

export default Generate;