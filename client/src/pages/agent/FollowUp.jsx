import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../../services/api';

const FollowUp = () => {
  const [followUps, setFollowUps] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    // Load follow-ups from API
    const fetchFollowUps = async () => {
      try {
        const response = await axios.get('/agent/follow-ups/scheduled');
        if (response.data.success) {
          setFollowUps(response.data.followUps);
        }
      } catch (error) {
        console.error('Error fetching follow-ups:', error);
      }
    };
    
    fetchFollowUps();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* HEADER */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <div className="bg-purple-100 w-10 h-10 rounded-full flex items-center justify-center">
              <i className="fas fa-clock text-purple-600 text-lg"></i>
            </div>
            <div className="ml-3">
              <h1 className="text-xl font-bold text-gray-800">Hubungi Nanti</h1>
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
      <div className="max-w-7xl mx-auto px-4 py-6 pb-24">
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center">
            <i className="fas fa-list mr-2 text-purple-600"></i> Daftar Follow-up
          </h2>
          
          {followUps.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-calendar-check text-gray-300 text-5xl mb-4"></i>
              <p className="text-gray-500">Belum ada follow-up yang dijadwalkan</p>
              <button 
                onClick={() => navigate('/agent/generate')}
                className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg"
              >
                Generate Member Baru
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {followUps.map(fu => (
                <div key={fu.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <p className="font-medium">{fu.member_id}</p>
                      <p className="text-sm text-gray-600">{fu.phone}</p>
                      {fu.complaint_text && (
                        <p className="text-sm text-red-600 mt-1">Keluhan: {fu.complaint_text}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Hubungi:</p>
                      <p className="font-medium">{fu.follow_up_scheduled}</p>
                      {fu.follow_up_scheduled_time && (
                        <p className="text-sm text-gray-600">{fu.follow_up_scheduled_time}</p>
                      )}
                    </div>
                  </div>
                  
                  {/* WhatsApp Action Buttons */}
                  <div className="flex gap-2">
                    <a
                      href={`https://wa.me/${fu.phone.replace(/^0/, '62').replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center justify-center transition text-sm font-medium"
                    >
                      <i className="fab fa-whatsapp text-lg mr-2"></i>
                      Chat WhatsApp
                    </a>
                    <a
                      href={`https://wa.me/${fu.phone.replace(/^0/, '62').replace(/\D/g, '')}?text=Halo%20Kak,%20saya%20dari%20tim%20investasi.%20Bagaimana%20kabar%20investasinya?`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center justify-center transition text-sm font-medium"
                    >
                      <i className="fas fa-comment-dots mr-2"></i>
                      Kirim Pesan
                    </a>
                  </div>
                </div>
              ))}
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
            className="flex flex-col items-center py-3 text-gray-600 hover:text-emerald-600"
          >
            <i className="fas fa-file-alt text-lg"></i>
            <span className="text-xs mt-1">Laporan</span>
          </button>
          <button 
            onClick={() => navigate('/agent/followup')}
            className="flex flex-col items-center py-3 text-emerald-600 font-medium"
          >
            <i className="fas fa-clock text-lg"></i>
            <span className="text-xs mt-1">Hubungi Nanti</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default FollowUp;
