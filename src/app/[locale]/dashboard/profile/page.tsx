'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { useAuth, withAuth } from '@/lib/auth';
import { api } from '@/lib/api';

// Import the icon type from the Icon component
type IconName = React.ComponentProps<typeof Icon>['name'];

// Mock user data
interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  bio?: string;
  language: 'ar' | 'en' | 'es' | 'fr';
  isRTL: boolean;
  joinedAt: Date;
  lastActiveAt: Date;
  notificationsEnabled: boolean;
  emailNotifications: boolean;
  learningPreferences: {
    preferredLanguage: string;
    studyReminders: boolean;
    difficultyLevel: 'beginner' | 'intermediate' | 'advanced';
    interests: string[];
  };
  stats: {
    coursesEnrolled: number;
    coursesCompleted: number;
    totalStudyHours: number;
    certificatesEarned: number;
    currentStreak: number;
    longestStreak: number;
  };
}

const mockUser: UserProfile = {
  id: 'user-1',
  name: 'أحمد محمد علي',
  email: 'ahmed@example.com',
  avatar: '',
  bio: 'مطور برمجيات مهتم بتعلم التقنيات الحديثة والذكاء الاصطناعي. أسعى لتطوير مهاراتي في مجال البرمجة وعلوم البيانات.',
  language: 'ar',
  isRTL: true,
  joinedAt: new Date('2024-01-15'),
  lastActiveAt: new Date(),
  notificationsEnabled: true,
  emailNotifications: true,
  learningPreferences: {
    preferredLanguage: 'ar',
    studyReminders: true,
    difficultyLevel: 'intermediate',
    interests: ['البرمجة', 'الذكاء الاصطناعي', 'تطوير الويب', 'علوم البيانات'],
  },
  stats: {
    coursesEnrolled: 8,
    coursesCompleted: 3,
    totalStudyHours: 127,
    certificatesEarned: 2,
    currentStreak: 5,
    longestStreak: 23,
  },
};

const interests = [
  'البرمجة', 'الذكاء الاصطناعي', 'تطوير الويب', 'علوم البيانات', 'الأمن السيبراني',
  'التطوير المحمول', 'قواعد البيانات', 'الشبكات', 'إدارة المشاريع', 'التصميم'
];

interface ProfilePageProps {}

function ProfilePageComponent({}: ProfilePageProps) {
  const params = useParams();
  const locale = (params?.locale as string) || 'ar';
  const t = useTranslations();
  const { user: authUser, isLoading: authLoading } = useAuth();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'privacy'>('profile');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    language: 'ar',
    notificationsEnabled: true,
    emailNotifications: true,
    studyReminders: true,
    difficultyLevel: 'intermediate',
    interests: [],
  });

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleInterestToggle = (interest: string) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest],
    }));
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    try {
      // Update profile using the real API
      const updatedProfile = await api.auth.updateProfile.mutate({
        name: formData.name,
        bio: formData.bio,
        language: formData.language.toUpperCase() as 'AR' | 'EN' | 'ES' | 'FR',
        notificationsEnabled: formData.notificationsEnabled,
        emailNotifications: formData.emailNotifications,
        ...(avatarPreview && { avatar: avatarPreview }),
      });

      // Update local state
      const updatedUser: UserProfile = {
        ...user,
        name: updatedProfile.name,
        bio: updatedProfile.bio || '',
        language: updatedProfile.language.toLowerCase() as 'ar' | 'en' | 'es' | 'fr',
        notificationsEnabled: updatedProfile.notifications_enabled ?? true,
        emailNotifications: updatedProfile.email_notifications ?? true,
        avatar: updatedProfile.avatar || user.avatar,
      };

      setUser(updatedUser);
      setIsEditing(false);
      setAvatarPreview(null);
      
      alert('تم حفظ الملف الشخصي بنجاح!');
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('حدث خطأ أثناء حفظ الملف الشخصي');
    }
  };

  const handleCancel = () => {
    if (!user) return;
    
    setFormData({
      name: user.name,
      bio: user.bio || '',
      language: user.language,
      notificationsEnabled: user.notificationsEnabled,
      emailNotifications: user.emailNotifications,
      studyReminders: user.learningPreferences.studyReminders,
      difficultyLevel: user.learningPreferences.difficultyLevel,
      interests: user.learningPreferences.interests,
    });
    setIsEditing(false);
    setAvatarPreview(null);
  };

  // Load user profile when authentication is ready
  useEffect(() => {
    if (authUser && !authLoading) {
      // Convert real auth user to UserProfile format for compatibility
      const userProfile: UserProfile = {
        id: authUser.id,
        name: authUser.name,
        email: authUser.email,
        avatar: authUser.avatar,
        bio: authUser.bio,
        language: authUser.language as 'ar' | 'en' | 'es' | 'fr',
        isRTL: authUser.language === 'AR',
        joinedAt: authUser.createdAt,
        lastActiveAt: new Date(),
        notificationsEnabled: authUser.notificationsEnabled,
        emailNotifications: authUser.emailNotifications,
        learningPreferences: {
          preferredLanguage: authUser.language,
          studyReminders: true, // Default value
          difficultyLevel: 'intermediate', // Default value
          interests: [], // Default value
        },
        stats: {
          coursesEnrolled: 0, // Would come from API
          coursesCompleted: 0, // Would come from API
          totalStudyHours: 0, // Would come from API
          certificatesEarned: 0, // Would come from API
          currentStreak: 0, // Would come from API
          longestStreak: 0, // Would come from API
        },
      };

      setUser(userProfile);
      setFormData({
        name: authUser.name,
        bio: authUser.bio || '',
        language: authUser.language.toLowerCase(),
        notificationsEnabled: authUser.notificationsEnabled,
        emailNotifications: authUser.emailNotifications,
        studyReminders: true,
        difficultyLevel: 'intermediate',
        interests: [],
      });
    }
  }, [authUser, authLoading]);

  const StatCard = ({ 
    icon, 
    value, 
    label, 
    color = 'blue' 
  }: { 
    icon: IconName; 
    value: string | number; 
    label: string; 
    color?: 'blue' | 'green' | 'purple' | 'orange' 
  }) => {
    const colorClasses = {
      blue: 'bg-blue-100 text-blue-800',
      green: 'bg-green-100 text-green-800',
      purple: 'bg-purple-100 text-purple-800',
      orange: 'bg-orange-100 text-orange-800',
    };

    return (
      <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
            <Icon name={icon} className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{value}</div>
            <div className="text-sm text-gray-600">{label}</div>
          </div>
        </div>
      </div>
    );
  };

  // Show loading state while authentication is loading or user data is not yet available
  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">جاري تحميل الملف الشخصي...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <Link
                href={`/${locale}/dashboard`}
                className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium mb-2"
              >
                <Icon name="arrow-right" className="w-4 h-4 ml-2" />
                العودة للوحة التحكم
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">الملف الشخصي</h1>
            </div>
            
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200"
              >
                <Icon name="edit" className="w-4 h-4" />
                تعديل الملف الشخصي
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Overview */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6">
              {/* Avatar */}
              <div className="text-center mb-6">
                <div className="relative inline-block">
                  {avatarPreview || user.avatar ? (
                    <Image
                      src={avatarPreview || user.avatar!}
                      alt={user.name}
                      width={120}
                      height={120}
                      className="w-30 h-30 rounded-full object-cover border-4 border-white shadow-lg"
                    />
                  ) : (
                    <div className="w-30 h-30 bg-gray-200 rounded-full flex items-center justify-center border-4 border-white shadow-lg">
                      <Icon name="user" className="w-12 h-12 text-gray-400" />
                    </div>
                  )}
                  
                  {isEditing && (
                    <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full cursor-pointer hover:bg-blue-700 transition-colors duration-200">
                      <Icon name="camera" className="w-4 h-4" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
                
                <h2 className="text-xl font-semibold text-gray-900 mt-4">
                  {isEditing ? formData.name : user.name}
                </h2>
                <p className="text-sm text-gray-600">{user.email}</p>
              </div>

              {/* Quick Stats */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">تاريخ الانضمام</span>
                  <span className="font-medium">{user.joinedAt.toLocaleDateString('ar-SA')}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">آخر نشاط</span>
                  <span className="font-medium">{user.lastActiveAt.toLocaleDateString('ar-SA')}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">المستوى</span>
                  <span className="font-medium capitalize">
                    {user.learningPreferences.difficultyLevel === 'beginner' && 'مبتدئ'}
                    {user.learningPreferences.difficultyLevel === 'intermediate' && 'متوسط'}
                    {user.learningPreferences.difficultyLevel === 'advanced' && 'متقدم'}
                  </span>
                </div>
              </div>
            </div>

            {/* Learning Stats */}
            <div className="mt-6 space-y-4">
              <StatCard
                icon="book-open"
                value={user.stats.coursesEnrolled}
                label="الدورات المسجلة"
                color="blue"
              />
              <StatCard
                icon="check-circle"
                value={user.stats.coursesCompleted}
                label="الدورات المكتملة"
                color="green"
              />
              <StatCard
                icon="award"
                value={user.stats.certificatesEarned}
                label="الشهادات المكتسبة"
                color="purple"
              />
              <StatCard
                icon="flame"
                value={user.stats.currentStreak}
                label="أيام التعلم المستمرة"
                color="orange"
              />
            </div>
          </div>

          {/* Profile Details */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm">
              {/* Tabs */}
              <div className="border-b border-gray-200">
                <nav className="flex space-x-8 px-6">
                  {([
                    { key: 'profile', label: 'الملف الشخصي', icon: 'user' as IconName },
                    { key: 'preferences', label: 'التفضيلات', icon: 'settings' as IconName },
                    { key: 'privacy', label: 'الخصوصية', icon: 'shield' as IconName },
                  ] as const).map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key as any)}
                      className={`flex items-center gap-2 py-4 border-b-2 font-medium text-sm transition-colors duration-200 ${
                        activeTab === tab.key
                          ? 'border-blue-600 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <Icon name={tab.icon} className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-6">
                {/* Profile Tab */}
                {activeTab === 'profile' && (
                  <div className="space-y-6">
                    {/* Basic Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">المعلومات الأساسية</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            الاسم الكامل
                          </label>
                          {isEditing ? (
                            <input
                              type="text"
                              value={formData.name}
                              onChange={(e) => handleInputChange('name', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          ) : (
                            <p className="text-gray-900">{user.name}</p>
                          )}
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            البريد الإلكتروني
                          </label>
                          <p className="text-gray-900">{user.email}</p>
                          <p className="text-xs text-gray-500 mt-1">لا يمكن تغيير البريد الإلكتروني</p>
                        </div>
                      </div>
                    </div>

                    {/* Bio */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        نبذة شخصية
                      </label>
                      {isEditing ? (
                        <textarea
                          value={formData.bio}
                          onChange={(e) => handleInputChange('bio', e.target.value)}
                          rows={4}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                          placeholder="اكتب نبذة مختصرة عن نفسك..."
                        />
                      ) : (
                        <p className="text-gray-900 whitespace-pre-wrap">
                          {user.bio || 'لم يتم إضافة نبذة شخصية بعد'}
                        </p>
                      )}
                    </div>

                    {/* Interests */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        الاهتمامات
                      </label>
                      {isEditing ? (
                        <div className="flex flex-wrap gap-2">
                          {interests.map((interest) => (
                            <button
                              key={interest}
                              onClick={() => handleInterestToggle(interest)}
                              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors duration-200 ${
                                formData.interests.includes(interest)
                                  ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                  : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
                              }`}
                            >
                              {interest}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {user.learningPreferences.interests.map((interest) => (
                            <span
                              key={interest}
                              className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
                            >
                              {interest}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Preferences Tab */}
                {activeTab === 'preferences' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">تفضيلات التعلم</h3>
                      
                      <div className="space-y-6">
                        {/* Language Preference */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            لغة الواجهة
                          </label>
                          {isEditing ? (
                            <select
                              value={formData.language}
                              onChange={(e) => handleInputChange('language', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            >
                              <option value="ar">العربية</option>
                              <option value="en">English</option>
                              <option value="es">Español</option>
                              <option value="fr">Français</option>
                            </select>
                          ) : (
                            <p className="text-gray-900">
                              {user.language === 'ar' && 'العربية'}
                              {user.language === 'en' && 'English'}
                              {user.language === 'es' && 'Español'}
                              {user.language === 'fr' && 'Français'}
                            </p>
                          )}
                        </div>

                        {/* Difficulty Level */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            مستوى الصعوبة المفضل
                          </label>
                          {isEditing ? (
                            <div className="space-y-2">
                              {[
                                { key: 'beginner', label: 'مبتدئ' },
                                { key: 'intermediate', label: 'متوسط' },
                                { key: 'advanced', label: 'متقدم' },
                              ].map((level) => (
                                <label key={level.key} className="flex items-center">
                                  <input
                                    type="radio"
                                    name="difficultyLevel"
                                    value={level.key}
                                    checked={formData.difficultyLevel === level.key}
                                    onChange={(e) => handleInputChange('difficultyLevel', e.target.value)}
                                    className="text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="ml-2 text-sm text-gray-700">{level.label}</span>
                                </label>
                              ))}
                            </div>
                          ) : (
                            <p className="text-gray-900">
                              {user.learningPreferences.difficultyLevel === 'beginner' && 'مبتدئ'}
                              {user.learningPreferences.difficultyLevel === 'intermediate' && 'متوسط'}
                              {user.learningPreferences.difficultyLevel === 'advanced' && 'متقدم'}
                            </p>
                          )}
                        </div>

                        {/* Study Reminders */}
                        <div>
                          <label className="flex items-center">
                            {isEditing ? (
                              <input
                                type="checkbox"
                                checked={formData.studyReminders}
                                onChange={(e) => handleInputChange('studyReminders', e.target.checked)}
                                className="text-blue-600 focus:ring-blue-500 rounded"
                              />
                            ) : (
                              <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                user.learningPreferences.studyReminders 
                                  ? 'bg-blue-600 border-blue-600' 
                                  : 'border-gray-300'
                              }`}>
                                {user.learningPreferences.studyReminders && (
                                  <Icon name="check" className="w-3 h-3 text-white" />
                                )}
                              </div>
                            )}
                            <span className="ml-3 text-sm text-gray-700">
                              تلقي تذكيرات الدراسة اليومية
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Privacy Tab */}
                {activeTab === 'privacy' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">إعدادات الخصوصية</h3>
                      
                      <div className="space-y-6">
                        {/* Notifications */}
                        <div>
                          <label className="flex items-center">
                            {isEditing ? (
                              <input
                                type="checkbox"
                                checked={formData.notificationsEnabled}
                                onChange={(e) => handleInputChange('notificationsEnabled', e.target.checked)}
                                className="text-blue-600 focus:ring-blue-500 rounded"
                              />
                            ) : (
                              <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                user.notificationsEnabled 
                                  ? 'bg-blue-600 border-blue-600' 
                                  : 'border-gray-300'
                              }`}>
                                {user.notificationsEnabled && (
                                  <Icon name="check" className="w-3 h-3 text-white" />
                                )}
                              </div>
                            )}
                            <span className="ml-3 text-sm text-gray-700">
                              تفعيل الإشعارات العامة
                            </span>
                          </label>
                        </div>

                        {/* Email Notifications */}
                        <div>
                          <label className="flex items-center">
                            {isEditing ? (
                              <input
                                type="checkbox"
                                checked={formData.emailNotifications}
                                onChange={(e) => handleInputChange('emailNotifications', e.target.checked)}
                                className="text-blue-600 focus:ring-blue-500 rounded"
                              />
                            ) : (
                              <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                user.emailNotifications 
                                  ? 'bg-blue-600 border-blue-600' 
                                  : 'border-gray-300'
                              }`}>
                                {user.emailNotifications && (
                                  <Icon name="check" className="w-3 h-3 text-white" />
                                )}
                              </div>
                            )}
                            <span className="ml-3 text-sm text-gray-700">
                              استقبال الإشعارات عبر البريد الإلكتروني
                            </span>
                          </label>
                        </div>

                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                          <div className="flex items-start gap-3">
                            <Icon name="info" className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                            <div>
                              <h4 className="text-sm font-medium text-yellow-800 mb-1">
                                ملاحظة حول الخصوصية
                              </h4>
                              <p className="text-sm text-yellow-700">
                                نحن نحترم خصوصيتك ولا نشارك بياناتك الشخصية مع أطراف ثالثة. 
                                جميع المعلومات المحفوظة تستخدم فقط لتحسين تجربة التعلم الخاصة بك.
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                {isEditing && (
                  <div className="flex items-center justify-end gap-4 mt-8 pt-6 border-t border-gray-200">
                    <button
                      onClick={handleCancel}
                      className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors duration-200"
                    >
                      إلغاء
                    </button>
                    <button
                      onClick={handleSaveProfile}
                      className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200"
                    >
                      حفظ التغييرات
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default withAuth(ProfilePageComponent);