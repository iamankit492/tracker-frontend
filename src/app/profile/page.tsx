'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import PrivacySettings from '@/components/PrivacySettings';

interface ProfileData {
  // NO id field - backend doesn't send it
  name: string;
  email: string;
  phoneNumber?: string;
  profilePictureUrl?: string;
  dateOfBirth?: string;
  currentStatus: string;
  degree?: string;
  graduationYear?: number;
  organizationName?: string;
  jobRole?: string;
  experienceYears?: number;
  mainExam?: string;
  subjects?: string;
  categories?: string[];
  location?: string;
  languagesKnown?: string;
  studyHours: number;
  currentGoal: string;
  longTermGoal?: string;
  skillFocus?: string;
  progressLevel?: string;
  coachingName?: string;
  certificateUrl?: string;
  mentorName?: string;
  telegramLink?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  notificationsEnabled: boolean;
  privacy: string;
  visibleFields?: string[];
}

interface ChatRequest {
  id: number;
  senderId: number;
  receiverId: number;
  isAllowed: boolean;
  requestedAt: string;
  senderName?: string;
  senderEmail?: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [chatRequests, setChatRequests] = useState<ChatRequest[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchProfile = async () => {
      try {
        // Decode JWT to get user ID
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userId = payload.userId;
        
        const response = await axios.get(`http://localhost:8080/api/profile/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.data.success) {
          setProfile(response.data.data);
          // Fetch chat requests after profile loads
          fetchChatRequests(userId);
        } else {
          setError(response.data.message);
        }
      } catch (err: any) {
        console.error('Profile fetch error:', err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          localStorage.removeItem('token');
          router.push('/login');
        } else {
          setError(err.response?.data?.message || 'Failed to fetch profile');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [router]);

  const fetchChatRequests = async (userId: number) => {
    const token = localStorage.getItem('token');
    try {
      console.log('Fetching chat requests for user:', userId);
      const response = await axios.get(`http://localhost:8080/api/chat/requests/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('Chat requests response:', response.data);
      
      if (response.data.success) {
        const requests = response.data.data;
        console.log('Parsed requests:', requests);
        setChatRequests(requests);
        setUnreadCount(requests.length);
      }
    } catch (err: any) {
      console.error('Failed to fetch chat requests:', err);
      console.error('Error response:', err.response?.data);
    }
  };

  const handleApproveChat = async (requestId: number, senderId: number) => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.post(
        'http://localhost:8080/api/chat/approve',
        { senderId, allowed: true },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setSuccess('Chat request approved!');
        // Remove from list
        setChatRequests(prev => prev.filter(req => req.id !== requestId));
        setUnreadCount(prev => Math.max(0, prev - 1));
        // Redirect to chat with this user
        setTimeout(() => {
          router.push(`/chat?userId=${senderId}`);
        }, 1000);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to approve chat');
    }
  };

  const handleRejectChat = async (requestId: number, senderId: number) => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.post(
        'http://localhost:8080/api/chat/approve',
        { senderId, allowed: false },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setSuccess('Chat request rejected');
        setChatRequests(prev => prev.filter(req => req.id !== requestId));
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reject chat');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    try {
      const response = await axios.post('http://localhost:8080/api/profile', profile, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setSuccess('Profile updated successfully!');
        setError('');
      } else {
        setError(response.data.message);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setProfile(prev => prev ? {
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    } : null);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!profile) return <div className="min-h-screen flex items-center justify-center">No profile found</div>;

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-lg p-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Your Profile</h1>
            <div className="flex items-center gap-4">
              {/* Notification Bell Icon */}
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative"
              >
                <svg 
                  className="w-8 h-8 text-gray-700 hover:text-blue-600 transition" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" 
                  />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button 
                onClick={handleLogout} 
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>

          {/* Notification Section */}
          {showNotifications && (
            <div className="mb-6 border border-gray-300 rounded-lg bg-gray-50 p-4 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-800">
                  Chat Requests ({chatRequests.length})
                </h2>
                <button 
                  onClick={() => setShowNotifications(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              {chatRequests.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No pending chat requests</p>
              ) : (
                <div className="space-y-3">
                  {chatRequests.map((request) => (
                    <div 
                      key={request.id} 
                      className="bg-white p-4 rounded-lg shadow border border-gray-200 hover:shadow-md transition"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-800">
                            Chat Request from User ID: {request.senderId}
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            Requested: {new Date(request.requestedAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => handleApproveChat(request.id, request.senderId)}
                            className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 transition text-sm font-medium"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleRejectChat(request.id, request.senderId)}
                            className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition text-sm font-medium"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          
          {error && <p className="text-red-600 mb-4">{error}</p>}
          {success && <p className="text-green-600 mb-4">{success}</p>}
          
          {/* Privacy Settings Component */}
          <PrivacySettings
            currentPrivacy={profile.privacy || 'Public'}
            currentVisibleFields={profile.visibleFields || []}
            onUpdate={() => {
              // Refresh profile after privacy settings change
              const token = localStorage.getItem('token');
              if (token) {
                const payload = JSON.parse(atob(token.split('.')[1]));
                const userId = payload.userId;
                axios.get(`http://localhost:8080/api/profile/${userId}`, {
                  headers: { Authorization: `Bearer ${token}` }
                }).then(response => {
                  if (response.data.success) {
                    setProfile(response.data.data);
                  }
                });
              }
            }}
          />
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Name *</label>
                <input
                  name="name"
                  value={profile.name}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Email *</label>
                <input
                  name="email"
                  value={profile.email}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Phone Number</label>
                <input
                  name="phoneNumber"
                  value={profile.phoneNumber || ''}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Location</label>
                <input
                  name="location"
                  value={profile.location || ''}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Current Status *</label>
                <select
                  name="currentStatus"
                  value={profile.currentStatus}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Student">Student</option>
                  <option value="Working Professional">Working Professional</option>
                  <option value="Both">Both</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Study Hours (per day) *</label>
                <input
                  name="studyHours"
                  type="number"
                  value={profile.studyHours}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="0"
                  step="0.5"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Current Goal *</label>
              <input
                name="currentGoal"
                value={profile.currentGoal}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Long Term Goal</label>
              <textarea
                name="longTermGoal"
                value={profile.longTermGoal || ''}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Degree</label>
                <input
                  name="degree"
                  value={profile.degree || ''}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Main Exam</label>
                <input
                  name="mainExam"
                  value={profile.mainExam || ''}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Subjects</label>
              <input
                name="subjects"
                value={profile.subjects || ''}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Math, Physics, Chemistry"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Privacy *</label>
              <select
                name="privacy"
                value={profile.privacy}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Public">Public</option>
                <option value="Private">Private</option>
                <option value="Custom">Custom</option>
              </select>
            </div>

            <div className="flex items-center">
              <input
                name="notificationsEnabled"
                type="checkbox"
                checked={profile.notificationsEnabled}
                onChange={handleChange}
                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <label className="ml-2 text-sm font-medium">Enable Notifications</label>
            </div>

            <div className="flex gap-4">
              <button type="submit" className="flex-1 bg-blue-600 text-white p-3 rounded hover:bg-blue-700 transition">
                Save Profile
              </button>
              <button 
                type="button" 
                onClick={() => router.push('/chat')}
                className="flex-1 bg-green-600 text-white p-3 rounded hover:bg-green-700 transition"
              >
                Go to Chat
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
