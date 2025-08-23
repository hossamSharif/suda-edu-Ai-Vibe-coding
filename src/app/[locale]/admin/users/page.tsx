'use client';

import { useState, useEffect } from 'react';
import { useAdmin, withAdminAuth } from '@/lib/admin-auth';
import { useTranslations } from 'next-intl';
import { 
  MagnifyingGlassIcon, 
  FunnelIcon,
  UserIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  ClockIcon,
  ChatBubbleLeftIcon
} from '@heroicons/react/24/outline';

type UserRole = 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN';

interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: UserRole;
  isVerified: boolean;
  language: 'AR' | 'EN' | 'ES' | 'FR';
  isRTL: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  
  // User activity stats
  enrollmentCount: number;
  completedCourses: number;
  reviewCount: number;
  certificateCount: number;
  
  // Account status
  isActive: boolean;
  isSuspended: boolean;
  suspendedReason?: string;
  suspendedUntil?: string;
}

interface Review {
  id: string;
  rating: number;
  title?: string;
  comment?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'FLAGGED';
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  course: {
    id: string;
    title: string;
    titleTranslations?: Record<string, string>;
  };
  moderatedBy?: string;
  moderatedAt?: string;
  moderationReason?: string;
}

function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'reviews'>('users');
  
  // User filtering states
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'unverified'>('all');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  
  // Review filtering states
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewStatusFilter, setReviewStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'flagged'>('all');
  const [selectedReviews, setSelectedReviews] = useState<string[]>([]);
  
  const { adminUser } = useAdmin();
  const t = useTranslations('admin');

  // Mock data for development
  const mockUsers: User[] = [
    {
      id: '1',
      name: 'أحمد محمد علي',
      email: 'ahmed.mohammed@example.com',
      avatar: undefined,
      role: 'USER',
      isVerified: true,
      language: 'AR',
      isRTL: true,
      createdAt: '2024-01-15T10:00:00Z',
      updatedAt: '2024-01-20T15:30:00Z',
      lastLoginAt: '2024-01-25T09:15:00Z',
      enrollmentCount: 5,
      completedCourses: 3,
      reviewCount: 2,
      certificateCount: 3,
      isActive: true,
      isSuspended: false,
    },
    {
      id: '2',
      name: 'Sarah Johnson',
      email: 'sarah.johnson@example.com',
      avatar: undefined,
      role: 'ORGANIZATION_ADMIN',
      isVerified: true,
      language: 'EN',
      isRTL: false,
      createdAt: '2024-01-10T08:00:00Z',
      updatedAt: '2024-01-24T12:00:00Z',
      lastLoginAt: '2024-01-26T14:30:00Z',
      enrollmentCount: 2,
      completedCourses: 1,
      reviewCount: 1,
      certificateCount: 1,
      isActive: true,
      isSuspended: false,
    },
    {
      id: '3',
      name: 'فاطمة الزهراء',
      email: 'fatima.zahra@example.com',
      avatar: undefined,
      role: 'USER',
      isVerified: false,
      language: 'AR',
      isRTL: true,
      createdAt: '2024-01-20T16:00:00Z',
      updatedAt: '2024-01-22T10:00:00Z',
      enrollmentCount: 1,
      completedCourses: 0,
      reviewCount: 0,
      certificateCount: 0,
      isActive: true,
      isSuspended: false,
    },
    {
      id: '4',
      name: 'محمد السعودي',
      email: 'mohammed.saudi@example.com',
      avatar: undefined,
      role: 'USER',
      isVerified: true,
      language: 'AR',
      isRTL: true,
      createdAt: '2024-01-05T14:00:00Z',
      updatedAt: '2024-01-18T11:30:00Z',
      lastLoginAt: '2024-01-20T08:45:00Z',
      enrollmentCount: 8,
      completedCourses: 6,
      reviewCount: 4,
      certificateCount: 6,
      isActive: false,
      isSuspended: true,
      suspendedReason: 'انتهاك سياسة المحتوى',
      suspendedUntil: '2024-02-15T00:00:00Z',
    },
  ];

  const mockReviews: Review[] = [
    {
      id: '1',
      rating: 5,
      title: 'دورة ممتازة ومفيدة جداً',
      comment: 'استفدت كثيراً من هذه الدورة، المحتوى واضح والشرح ممتاز. أنصح الجميع بالتسجيل.',
      status: 'PENDING',
      createdAt: '2024-01-25T10:30:00Z',
      user: {
        id: '1',
        name: 'أحمد محمد علي',
        email: 'ahmed.mohammed@example.com',
      },
      course: {
        id: 'course1',
        title: 'مقدمة في البرمجة بـ JavaScript',
        titleTranslations: {
          ar: 'مقدمة في البرمجة بـ JavaScript',
          en: 'Introduction to JavaScript Programming',
        },
      },
    },
    {
      id: '2',
      rating: 4,
      title: 'Great course with practical examples',
      comment: 'The course content is well-structured and includes practical examples. Would recommend!',
      status: 'APPROVED',
      createdAt: '2024-01-20T14:15:00Z',
      user: {
        id: '2',
        name: 'Sarah Johnson',
        email: 'sarah.johnson@example.com',
      },
      course: {
        id: 'course2',
        title: 'إدارة المشاريع الرشيقة',
        titleTranslations: {
          ar: 'إدارة المشاريع الرشيقة',
          en: 'Agile Project Management',
        },
      },
      moderatedBy: 'admin@suda-edu.com',
      moderatedAt: '2024-01-21T09:00:00Z',
    },
    {
      id: '3',
      rating: 1,
      title: undefined,
      comment: 'هذه الدورة سيئة جداً ولا تستحق المال المدفوع. محتوى ضعيف وتنظيم سيء.',
      status: 'FLAGGED',
      createdAt: '2024-01-22T16:45:00Z',
      user: {
        id: '4',
        name: 'محمد السعودي',
        email: 'mohammed.saudi@example.com',
      },
      course: {
        id: 'course3',
        title: 'اللغة الإنجليزية للأعمال',
        titleTranslations: {
          ar: 'اللغة الإنجليزية للأعمال',
          en: 'Business English',
        },
      },
      moderationReason: 'لغة غير مهذبة ومحتوى مسيء',
    },
  ];

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      // In real implementation: await api.user.getAllUsers.query() and api.review.getPendingReviews.query()
      await new Promise(resolve => setTimeout(resolve, 1000));
      setUsers(mockUsers);
      setReviews(mockReviews);
      setLoading(false);
    };

    loadData();
  }, []);

  // Filter functions
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                         user.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && user.isActive && !user.isSuspended) ||
                         (statusFilter === 'suspended' && user.isSuspended) ||
                         (statusFilter === 'unverified' && !user.isVerified);
    
    return matchesSearch && matchesRole && matchesStatus;
  });

  const filteredReviews = reviews.filter(review => {
    const matchesSearch = review.comment?.toLowerCase().includes(reviewSearch.toLowerCase()) ||
                         review.title?.toLowerCase().includes(reviewSearch.toLowerCase()) ||
                         review.course.title.toLowerCase().includes(reviewSearch.toLowerCase()) ||
                         review.user.name.toLowerCase().includes(reviewSearch.toLowerCase());
    const matchesStatus = reviewStatusFilter === 'all' || 
                         review.status.toLowerCase() === reviewStatusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Action handlers
  const handleUserAction = async (action: 'verify' | 'suspend' | 'activate' | 'changeRole' | 'delete', userId: string, data?: any) => {
    // In real implementation: call appropriate API endpoints
    switch (action) {
      case 'verify':
        setUsers(users.map(u => u.id === userId ? { ...u, isVerified: true } : u));
        break;
      case 'suspend':
        setUsers(users.map(u => u.id === userId ? { ...u, isSuspended: true, suspendedReason: data?.reason } : u));
        break;
      case 'activate':
        setUsers(users.map(u => u.id === userId ? { ...u, isSuspended: false, isActive: true } : u));
        break;
      case 'changeRole':
        setUsers(users.map(u => u.id === userId ? { ...u, role: data?.role } : u));
        break;
      case 'delete':
        setUsers(users.filter(u => u.id !== userId));
        break;
    }
  };

  const handleReviewAction = async (action: 'approve' | 'reject' | 'flag' | 'delete', reviewId: string, reason?: string) => {
    const newStatus = action === 'approve' ? 'APPROVED' : action === 'reject' ? 'REJECTED' : 'FLAGGED';
    
    setReviews(reviews.map(r => r.id === reviewId ? {
      ...r,
      status: newStatus as any,
      moderatedBy: adminUser?.email || 'admin@suda-edu.com',
      moderatedAt: new Date().toISOString(),
      moderationReason: reason,
    } : r));
  };

  const handleBulkUserAction = async (action: 'verify' | 'suspend' | 'delete') => {
    if (selectedUsers.length === 0) return;
    
    switch (action) {
      case 'verify':
        setUsers(users.map(u => selectedUsers.includes(u.id) ? { ...u, isVerified: true } : u));
        break;
      case 'suspend':
        setUsers(users.map(u => selectedUsers.includes(u.id) ? { ...u, isSuspended: true } : u));
        break;
      case 'delete':
        setUsers(users.filter(u => !selectedUsers.includes(u.id)));
        break;
    }
    setSelectedUsers([]);
  };

  const handleBulkReviewAction = async (action: 'approve' | 'reject' | 'delete') => {
    if (selectedReviews.length === 0) return;
    
    const newStatus = action === 'approve' ? 'APPROVED' : 'REJECTED';
    
    if (action === 'delete') {
      setReviews(reviews.filter(r => !selectedReviews.includes(r.id)));
    } else {
      setReviews(reviews.map(r => selectedReviews.includes(r.id) ? {
        ...r,
        status: newStatus as any,
        moderatedBy: adminUser?.email || 'admin@suda-edu.com',
        moderatedAt: new Date().toISOString(),
      } : r));
    }
    setSelectedReviews([]);
  };

  // Utility functions
  const getRoleDisplay = (role: UserRole) => {
    const roleLabels = {
      USER: 'مستخدم',
      ADMIN: 'مدير',
      ORGANIZATION_ADMIN: 'مدير مؤسسة'
    };
    return roleLabels[role];
  };

  const getRoleColor = (role: UserRole) => {
    const colors = {
      USER: 'bg-blue-100 text-blue-800',
      ADMIN: 'bg-red-100 text-red-800',
      ORGANIZATION_ADMIN: 'bg-purple-100 text-purple-800'
    };
    return colors[role];
  };

  const getStatusColor = (user: User) => {
    if (user.isSuspended) return 'bg-red-100 text-red-800';
    if (!user.isVerified) return 'bg-yellow-100 text-yellow-800';
    if (!user.isActive) return 'bg-gray-100 text-gray-800';
    return 'bg-green-100 text-green-800';
  };

  const getStatusText = (user: User) => {
    if (user.isSuspended) return 'معلق';
    if (!user.isVerified) return 'غير موثق';
    if (!user.isActive) return 'غير نشط';
    return 'نشط';
  };

  const getReviewStatusColor = (status: string) => {
    const colors = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-green-100 text-green-800',
      REJECTED: 'bg-red-100 text-red-800',
      FLAGGED: 'bg-orange-100 text-orange-800'
    };
    return colors[status as keyof typeof colors];
  };

  const getReviewStatusText = (status: string) => {
    const statusLabels = {
      PENDING: 'في الانتظار',
      APPROVED: 'مُعتمد',
      REJECTED: 'مرفوض',
      FLAGGED: 'مُبلغ عنه'
    };
    return statusLabels[status as keyof typeof statusLabels];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">جاري تحميل بيانات المستخدمين...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 lg:pr-64" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">إدارة المستخدمين</h1>
              <p className="text-gray-600 mt-1">إدارة المستخدمين ومراجعة التقييمات</p>
            </div>
            
            {/* Tab switcher */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('users')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'users'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <UserIcon className="w-4 h-4 inline-block ml-2" />
                المستخدمين
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'reviews'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <ChatBubbleLeftIcon className="w-4 h-4 inline-block ml-2" />
                التقييمات
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-blue-600">
                  <UserGroupIcon className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">إجمالي المستخدمين</p>
                  <p className="text-2xl font-bold text-gray-900">{users.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-green-600">
                  <CheckCircleIcon className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">المستخدمين النشطين</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {users.filter(u => u.isActive && !u.isSuspended).length}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-yellow-600">
                  <ClockIcon className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">التقييمات المعلقة</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {reviews.filter(r => r.status === 'PENDING').length}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-red-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-red-600">
                  <ExclamationTriangleIcon className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">المبلغ عنها</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {reviews.filter(r => r.status === 'FLAGGED').length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Users Tab */}
        {activeTab === 'users' && (
          <>
            {/* User Filters */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                {/* Search */}
                <div className="lg:col-span-2">
                  <div className="relative">
                    <MagnifyingGlassIcon className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="البحث في المستخدمين..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Role Filter */}
                <div>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as any)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">جميع الأدوار</option>
                    <option value="USER">مستخدم</option>
                    <option value="ADMIN">مدير</option>
                    <option value="ORGANIZATION_ADMIN">مدير مؤسسة</option>
                  </select>
                </div>

                {/* Status Filter */}
                <div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">جميع الحالات</option>
                    <option value="active">نشط</option>
                    <option value="suspended">معلق</option>
                    <option value="unverified">غير موثق</option>
                  </select>
                </div>
              </div>

              {/* Bulk Actions */}
              {selectedUsers.length > 0 && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-blue-800">
                      تم تحديد {selectedUsers.length} مستخدم
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleBulkUserAction('verify')}
                        className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                      >
                        توثيق الكل
                      </button>
                      <button
                        onClick={() => handleBulkUserAction('suspend')}
                        className="px-3 py-1 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700"
                      >
                        تعليق الكل
                      </button>
                      <button
                        onClick={() => handleBulkUserAction('delete')}
                        className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                      >
                        حذف الكل
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <input
                          type="checkbox"
                          checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedUsers(filteredUsers.map(u => u.id));
                            } else {
                              setSelectedUsers([]);
                            }
                          }}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        المستخدم
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الدور
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الحالة
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        النشاط
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        آخر دخول
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        الإجراءات
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedUsers.includes(user.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedUsers([...selectedUsers, user.id]);
                              } else {
                                setSelectedUsers(selectedUsers.filter(id => id !== user.id));
                              }
                            }}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                              <UserIcon className="w-5 h-5 text-gray-500" />
                            </div>
                            <div className="mr-4">
                              <div className="text-sm font-medium text-gray-900">{user.name}</div>
                              <div className="text-sm text-gray-500">{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}>
                            {getRoleDisplay(user.role)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(user)}`}>
                            {getStatusText(user)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div>
                            <div>{user.enrollmentCount} دورة مسجلة</div>
                            <div>{user.completedCourses} مكتملة</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('ar') : 'لم يدخل بعد'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2">
                            {!user.isVerified && (
                              <button
                                onClick={() => handleUserAction('verify', user.id)}
                                className="text-green-600 hover:text-green-800"
                                title="توثيق الحساب"
                              >
                                <ShieldCheckIcon className="w-4 h-4" />
                              </button>
                            )}
                            {user.isSuspended ? (
                              <button
                                onClick={() => handleUserAction('activate', user.id)}
                                className="text-blue-600 hover:text-blue-800"
                                title="إلغاء التعليق"
                              >
                                <CheckCircleIcon className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleUserAction('suspend', user.id, { reason: 'تعليق من المدير' })}
                                className="text-yellow-600 hover:text-yellow-800"
                                title="تعليق الحساب"
                              >
                                <ExclamationTriangleIcon className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              className="text-gray-600 hover:text-gray-800"
                              title="عرض التفاصيل"
                            >
                              <EyeIcon className="w-4 h-4" />
                            </button>
                            <button
                              className="text-red-600 hover:text-red-800"
                              title="حذف المستخدم"
                              onClick={() => handleUserAction('delete', user.id)}
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Reviews Tab */}
        {activeTab === 'reviews' && (
          <>
            {/* Review Filters */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Search */}
                <div className="lg:col-span-2">
                  <div className="relative">
                    <MagnifyingGlassIcon className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="البحث في التقييمات والدورات..."
                      value={reviewSearch}
                      onChange={(e) => setReviewSearch(e.target.value)}
                      className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Status Filter */}
                <div>
                  <select
                    value={reviewStatusFilter}
                    onChange={(e) => setReviewStatusFilter(e.target.value as any)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">جميع الحالات</option>
                    <option value="pending">في الانتظار</option>
                    <option value="approved">مُعتمد</option>
                    <option value="rejected">مرفوض</option>
                    <option value="flagged">مُبلغ عنه</option>
                  </select>
                </div>
              </div>

              {/* Bulk Actions */}
              {selectedReviews.length > 0 && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-blue-800">
                      تم تحديد {selectedReviews.length} تقييم
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleBulkReviewAction('approve')}
                        className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                      >
                        اعتماد الكل
                      </button>
                      <button
                        onClick={() => handleBulkReviewAction('reject')}
                        className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                      >
                        رفض الكل
                      </button>
                      <button
                        onClick={() => handleBulkReviewAction('delete')}
                        className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
                      >
                        حذف الكل
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
              {filteredReviews.map((review) => (
                <div key={review.id} className="bg-white rounded-lg shadow-sm p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedReviews.includes(review.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedReviews([...selectedReviews, review.id]);
                          } else {
                            setSelectedReviews(selectedReviews.filter(id => id !== review.id));
                          }
                        }}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 ml-3"
                      />
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <div className="flex text-yellow-400">
                            {Array.from({ length: 5 }, (_, i) => (
                              <span key={i} className={i < review.rating ? 'text-yellow-400' : 'text-gray-300'}>
                                ★
                              </span>
                            ))}
                          </div>
                          <span className="text-sm text-gray-600">({review.rating}/5)</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          بواسطة: {review.user.name} • الدورة: {review.course.title}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getReviewStatusColor(review.status)}`}>
                        {getReviewStatusText(review.status)}
                      </span>
                      <div className="flex items-center gap-1">
                        {review.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => handleReviewAction('approve', review.id)}
                              className="text-green-600 hover:text-green-800 p-1"
                              title="اعتماد التقييم"
                            >
                              <CheckCircleIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleReviewAction('reject', review.id, 'تم الرفض من المدير')}
                              className="text-red-600 hover:text-red-800 p-1"
                              title="رفض التقييم"
                            >
                              <XCircleIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleReviewAction('flag', review.id, 'محتوى غير مناسب')}
                              className="text-orange-600 hover:text-orange-800 p-1"
                              title="إبلاغ عن التقييم"
                            >
                              <ExclamationTriangleIcon className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {review.title && (
                    <h4 className="font-medium text-gray-900 mb-2">{review.title}</h4>
                  )}
                  
                  {review.comment && (
                    <p className="text-gray-700 mb-3">{review.comment}</p>
                  )}

                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>{new Date(review.createdAt).toLocaleDateString('ar')}</span>
                    {review.moderatedBy && (
                      <span>تمت المراجعة بواسطة: {review.moderatedBy}</span>
                    )}
                  </div>

                  {review.moderationReason && (
                    <div className="mt-3 p-3 bg-red-50 rounded-lg">
                      <p className="text-sm text-red-700">
                        <strong>سبب المراجعة:</strong> {review.moderationReason}
                      </p>
                    </div>
                  )}
                </div>
              ))}

              {filteredReviews.length === 0 && (
                <div className="bg-white rounded-lg shadow-sm p-12">
                  <div className="text-center">
                    <ChatBubbleLeftIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-lg font-medium text-gray-900">لا توجد تقييمات</p>
                    <p className="text-sm text-gray-500 mt-1">لا توجد تقييمات تطابق المعايير المحددة</p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default withAdminAuth(AdminUsersPage);