'use client';
import { useState, useEffect } from 'react';
import axios from 'axios';

interface PrivacySettingsProps {
  currentPrivacy: string;
  currentVisibleFields: string[];
  onUpdate: () => void;
}

const AVAILABLE_FIELDS = [
  { key: 'phoneNumber', label: 'Phone Number' },
  { key: 'profilePictureUrl', label: 'Profile Picture' },
  { key: 'dateOfBirth', label: 'Date of Birth' },
  { key: 'currentStatus', label: 'Current Status' },
  { key: 'degree', label: 'Degree' },
  { key: 'graduationYear', label: 'Graduation Year' },
  { key: 'organizationName', label: 'Organization' },
  { key: 'jobRole', label: 'Job Role' },
  { key: 'experienceYears', label: 'Experience' },
  { key: 'mainExam', label: 'Main Exam' },
  { key: 'subjects', label: 'Subjects' },
  { key: 'categories', label: 'Categories' },
  { key: 'location', label: 'Location' },
  { key: 'languagesKnown', label: 'Languages' },
  { key: 'studyHours', label: 'Study Hours' },
  { key: 'currentGoal', label: 'Current Goal' },
  { key: 'longTermGoal', label: 'Long Term Goal' },
  { key: 'skillFocus', label: 'Skill Focus' },
  { key: 'progressLevel', label: 'Progress Level' },
  { key: 'coachingName', label: 'Coaching Name' },
  { key: 'certificateUrl', label: 'Certificate' },
  { key: 'mentorName', label: 'Mentor Name' },
  { key: 'telegramLink', label: 'Telegram' },
  { key: 'linkedinUrl', label: 'LinkedIn' },
  { key: 'githubUrl', label: 'GitHub' },
  { key: 'notificationsEnabled', label: 'Notifications' },
];

export default function PrivacySettings({ currentPrivacy, currentVisibleFields, onUpdate }: PrivacySettingsProps) {
  const [privacy, setPrivacy] = useState(currentPrivacy);
  const [visibleFields, setVisibleFields] = useState<string[]>(currentVisibleFields || []);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setPrivacy(currentPrivacy);
    setVisibleFields(currentVisibleFields || []);
  }, [currentPrivacy, currentVisibleFields]);

  const handleFieldToggle = (fieldKey: string) => {
    setVisibleFields(prev => {
      if (prev.includes(fieldKey)) {
        return prev.filter(f => f !== fieldKey);
      } else {
        return [...prev, fieldKey];
      }
    });
  };

  const handleSave = async () => {
    const token = localStorage.getItem('token');
    setSaving(true);
    setMessage('');

    try {
      const response = await axios.post(
        'http://localhost:8080/api/profile/privacy',
        {
          privacy,
          visibleFields: privacy === 'Custom' ? visibleFields : []
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        setMessage('✅ Privacy settings saved successfully!');
        setTimeout(() => {
          setShowModal(false);
          onUpdate();
        }, 1500);
      }
    } catch (error: any) {
      setMessage('❌ Failed to save privacy settings');
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Privacy Settings Button */}
      <div className="mb-6">
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          Privacy Settings
        </button>
        <p className="text-sm text-gray-600 mt-2">
          Current: <span className="font-semibold">{currentPrivacy}</span>
          {currentPrivacy === 'Custom' && ` (${currentVisibleFields?.length || 0} fields visible)`}
        </p>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">Privacy Settings</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Privacy Level Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Who can see your profile?
                </label>
                <div className="space-y-3">
                  {/* Public */}
                  <label className="flex items-start p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition
                    ${privacy === 'Public' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}">
                    <input
                      type="radio"
                      name="privacy"
                      value="Public"
                      checked={privacy === 'Public'}
                      onChange={(e) => setPrivacy(e.target.value)}
                      className="mt-1 mr-3"
                    />
                    <div>
                      <div className="font-semibold text-gray-800">🌍 Public</div>
                      <div className="text-sm text-gray-600">Anyone can see all your profile information</div>
                    </div>
                  </label>

                  {/* Private */}
                  <label className={`flex items-start p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition
                    ${privacy === 'Private' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                    <input
                      type="radio"
                      name="privacy"
                      value="Private"
                      checked={privacy === 'Private'}
                      onChange={(e) => setPrivacy(e.target.value)}
                      className="mt-1 mr-3"
                    />
                    <div>
                      <div className="font-semibold text-gray-800">🔒 Private</div>
                      <div className="text-sm text-gray-600">Only you can see your profile (name & email visible)</div>
                    </div>
                  </label>

                  {/* Custom */}
                  <label className={`flex items-start p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition
                    ${privacy === 'Custom' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                    <input
                      type="radio"
                      name="privacy"
                      value="Custom"
                      checked={privacy === 'Custom'}
                      onChange={(e) => setPrivacy(e.target.value)}
                      className="mt-1 mr-3"
                    />
                    <div>
                      <div className="font-semibold text-gray-800">⚙️ Custom</div>
                      <div className="text-sm text-gray-600">Choose which fields are visible to others</div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Custom Field Selection */}
              {privacy === 'Custom' && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Select fields to make visible ({visibleFields.length} selected):
                  </label>
                  <div className="grid grid-cols-2 gap-3 max-h-96 overflow-y-auto p-4 bg-gray-50 rounded-lg">
                    {AVAILABLE_FIELDS.map(field => (
                      <label
                        key={field.key}
                        className="flex items-center p-2 hover:bg-white rounded cursor-pointer transition"
                      >
                        <input
                          type="checkbox"
                          checked={visibleFields.includes(field.key)}
                          onChange={() => handleFieldToggle(field.key)}
                          className="mr-2"
                        />
                        <span className="text-sm text-gray-700">{field.label}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Note: Name and Email are always visible for identification
                  </p>
                </div>
              )}

              {/* Message */}
              {message && (
                <div className={`p-3 rounded mb-4 ${message.includes('✅') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {message}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition font-medium"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  onClick={() => setShowModal(false)}
                  className="px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
