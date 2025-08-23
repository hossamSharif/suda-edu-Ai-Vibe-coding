'use client';

import { useState, useEffect } from 'react';
import { useAdmin, withAdminAuth } from '@/lib/admin-auth';
import { api } from '@/lib/api';
import { useTranslations } from 'next-intl';
import { 
  Plus, 
  Search, 
  Filter,
  Eye,
  Edit,
  Trash,
  Check,
  X,
  Clock,
  FileText
} from 'lucide-react';
import { CourseContentManager } from '@/components/admin/CourseContentManager';

interface Course {
  id: string;
  title: string;
  description: string;
  organization: {
    name: string;
  };
  category?: {
    name: string;
  };
  subscription_type: 'FREE' | 'PAID' | 'OFFLINE_PAYMENT';
  price?: number;
  currency?: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  is_public: boolean;
  is_featured: boolean;
  is_approved: boolean;
  enrollment_count: number;
  created_at: string;
  updated_at: string;
}

function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending' | 'rejected'>('all');
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [managingContentCourse, setManagingContentCourse] = useState<string | null>(null);
  
  const { adminUser } = useAdmin();
  const t = useTranslations('admin');

  // Mock data for development
  const mockCourses: Course[] = [
    {
      id: '1',
      title: 'أساسيات البرمجة بلغة JavaScript',
      description: 'تعلم أساسيات البرمجة بلغة JavaScript من الصفر حتى الاحتراف',
      organization: { name: 'جامعة الملك سعود' },
      category: { name: 'تقنية المعلومات' },
      subscription_type: 'FREE',
      level: 'BEGINNER',
      is_public: true,
      is_featured: true,
      is_approved: true,
      enrollment_count: 245,
      created_at: '2024-01-15T10:00:00Z',
      updated_at: '2024-01-20T15:30:00Z'
    },
    {
      id: '2',
      title: 'إدارة المشاريع الحديثة',
      description: 'دورة شاملة في إدارة المشاريع باستخدام الأساليب الحديثة',
      organization: { name: 'معهد الإدارة العامة' },
      category: { name: 'إدارة الأعمال' },
      subscription_type: 'PAID',
      price: 299.00,
      currency: 'SAR',
      level: 'INTERMEDIATE',
      is_public: true,
      is_featured: false,
      is_approved: false,
      enrollment_count: 67,
      created_at: '2024-01-10T08:00:00Z',
      updated_at: '2024-01-18T12:00:00Z'
    },
    {
      id: '3',
      title: 'اللغة الإنجليزية للأعمال',
      description: 'تطوير مهارات اللغة الإنجليزية في بيئة العمل والأعمال',
      organization: { name: 'أكاديمية التعلم الرقمي' },
      category: { name: 'اللغات' },
      subscription_type: 'PAID',
      price: 199.00,
      currency: 'SAR',
      level: 'INTERMEDIATE',
      is_public: false,
      is_featured: false,
      is_approved: false,
      enrollment_count: 32,
      created_at: '2024-01-05T14:00:00Z',
      updated_at: '2024-01-12T09:30:00Z'
    }
  ];

  useEffect(() => {
    // Simulate API call
    const loadCourses = async () => {
      setLoading(true);
      // In real implementation, use: const result = await api.course.getAdminCourses.query();
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
      setCourses(mockCourses);
      setLoading(false);
    };

    loadCourses();
  }, []);

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.organization.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'approved' && course.is_approved) ||
                         (statusFilter === 'pending' && !course.is_approved && course.is_public) ||
                         (statusFilter === 'rejected' && !course.is_approved && !course.is_public);
                         
    return matchesSearch && matchesStatus;
  });

  const handleApprove = async (courseId: string) => {
    // In real implementation: await api.course.approveCourse.mutate({ id: courseId, approved: true });
    setCourses(courses.map(course => 
      course.id === courseId ? { ...course, is_approved: true } : course
    ));
  };

  const handleReject = async (courseId: string) => {
    // In real implementation: await api.course.approveCourse.mutate({ id: courseId, approved: false });
    setCourses(courses.map(course => 
      course.id === courseId ? { ...course, is_approved: false, is_public: false } : course
    ));
  };

  const handleBulkAction = async (action: 'approve' | 'reject' | 'delete') => {
    if (selectedCourses.length === 0) return;

    switch (action) {
      case 'approve':
        setCourses(courses.map(course => 
          selectedCourses.includes(course.id) ? { ...course, is_approved: true } : course
        ));
        break;
      case 'reject':
        setCourses(courses.map(course => 
          selectedCourses.includes(course.id) ? { ...course, is_approved: false, is_public: false } : course
        ));
        break;
      case 'delete':
        setCourses(courses.filter(course => !selectedCourses.includes(course.id)));
        break;
    }
    
    setSelectedCourses([]);
  };

  const getStatusBadge = (course: Course) => {
    if (course.is_approved) {
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">معتمد</span>;
    } else if (course.is_public) {
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">قيد المراجعة</span>;
    } else {
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">مرفوض</span>;
    }
  };

  const getPriceDisplay = (course: Course) => {
    if (course.subscription_type === 'FREE') {
      return <span className="text-green-600 font-medium">مجاني</span>;
    } else {
      return <span className="text-blue-600 font-medium">{course.price} {course.currency}</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">جاري تحميل الدورات...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">إدارة الدورات</h1>
              <p className="text-gray-600 mt-1">إدارة وموافقة الدورات التدريبية</p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5 ml-2" />
              إضافة دورة جديدة
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-blue-600">
                  <Clock className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">إجمالي الدورات</p>
                  <p className="text-2xl font-bold text-gray-900">{courses.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-green-600">
                  <Check className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">دورات معتمدة</p>
                  <p className="text-2xl font-bold text-gray-900">{courses.filter(c => c.is_approved).length}</p>
                </div>
              </div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-yellow-600">
                  <Clock className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">قيد المراجعة</p>
                  <p className="text-2xl font-bold text-gray-900">{courses.filter(c => !c.is_approved && c.is_public).length}</p>
                </div>
              </div>
            </div>
            <div className="bg-red-50 p-4 rounded-lg">
              <div className="flex items-center">
                <div className="text-red-600">
                  <X className="w-6 h-6" />
                </div>
                <div className="mr-3">
                  <p className="text-sm text-gray-600">دورات مرفوضة</p>
                  <p className="text-2xl font-bold text-gray-900">{courses.filter(c => !c.is_approved && !c.is_public).length}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="البحث في الدورات..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">جميع الدورات</option>
                <option value="approved">دورات معتمدة</option>
                <option value="pending">قيد المراجعة</option>
                <option value="rejected">دورات مرفوضة</option>
              </select>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedCourses.length > 0 && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm text-blue-800">
                  تم تحديد {selectedCourses.length} دورة
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleBulkAction('approve')}
                    className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                  >
                    اعتماد الكل
                  </button>
                  <button
                    onClick={() => handleBulkAction('reject')}
                    className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                  >
                    رفض الكل
                  </button>
                  <button
                    onClick={() => handleBulkAction('delete')}
                    className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
                  >
                    حذف الكل
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Courses Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={selectedCourses.length === filteredCourses.length && filteredCourses.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedCourses(filteredCourses.map(c => c.id));
                        } else {
                          setSelectedCourses([]);
                        }
                      }}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الدورة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    المؤسسة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    السعر
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    المستوى
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الحالة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    المشتركون
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedCourses.includes(course.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCourses([...selectedCourses, course.id]);
                          } else {
                            setSelectedCourses(selectedCourses.filter(id => id !== course.id));
                          }
                        }}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {course.title}
                          </div>
                          <div className="text-sm text-gray-500 max-w-xs truncate">
                            {course.description}
                          </div>
                          {course.category && (
                            <div className="text-xs text-blue-600 mt-1">
                              {course.category.name}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {course.organization.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {getPriceDisplay(course)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        course.level === 'BEGINNER' ? 'bg-green-100 text-green-800' :
                        course.level === 'INTERMEDIATE' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {course.level === 'BEGINNER' ? 'مبتدئ' : 
                         course.level === 'INTERMEDIATE' ? 'متوسط' : 'متقدم'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(course)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {course.enrollment_count}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button className="text-blue-600 hover:text-blue-900" title="عرض">
                          <Eye className="w-5 h-5" />
                        </button>
                        <button className="text-gray-600 hover:text-gray-900" title="تعديل">
                          <Edit className="w-5 h-5" />
                        </button>
                        <button 
                          onClick={() => setManagingContentCourse(course.id)}
                          className="text-purple-600 hover:text-purple-900" 
                          title="إدارة المحتوى"
                        >
                          <FileText className="w-5 h-5" />
                        </button>
                        {!course.is_approved && (
                          <button
                            onClick={() => handleApprove(course.id)}
                            className="text-green-600 hover:text-green-900"
                            title="اعتماد"
                          >
                            <Check className="w-5 h-5" />
                          </button>
                        )}
                        {course.is_approved && (
                          <button
                            onClick={() => handleReject(course.id)}
                            className="text-red-600 hover:text-red-900"
                            title="رفض"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        )}
                        <button className="text-red-600 hover:text-red-900" title="حذف">
                          <Trash className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredCourses.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-500">
                <p className="text-lg font-medium">لا توجد دورات</p>
                <p className="text-sm mt-1">لم يتم العثور على أي دورات تطابق المعايير المحددة</p>
              </div>
            </div>
          )}
        </div>

        {/* Pagination */}
        {filteredCourses.length > 0 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6 mt-6 rounded-lg">
            <div className="flex-1 flex justify-between sm:hidden">
              <button className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
                السابق
              </button>
              <button className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
                التالي
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  عرض <span className="font-medium">1</span> إلى <span className="font-medium">{filteredCourses.length}</span> من{' '}
                  <span className="font-medium">{filteredCourses.length}</span> نتيجة
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
                    السابق
                  </button>
                  <button className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50">
                    1
                  </button>
                  <button className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
                    التالي
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}

        {/* Course Content Manager Modal */}
        {managingContentCourse && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl h-[90vh] overflow-hidden">
              <CourseContentManager
                courseId={managingContentCourse}
                onClose={() => setManagingContentCourse(null)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default withAdminAuth(AdminCoursesPage);