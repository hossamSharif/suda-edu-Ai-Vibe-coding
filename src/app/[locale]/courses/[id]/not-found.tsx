import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';

export default function CourseNotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md mx-auto text-center px-4">
        <Icon name="search" className="w-24 h-24 text-gray-300 mx-auto mb-8" />
        
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          الدورة غير موجودة
        </h1>
        
        <p className="text-gray-600 mb-8">
          عذراً، لم نتمكن من العثور على الدورة التي تبحث عنها. ربما تم حذفها أو أن الرابط غير صحيح.
        </p>
        
        <div className="space-y-4">
          <Link
            href="/ar/courses"
            className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
          >
            تصفح جميع الدورات
          </Link>
          
          <Link
            href="/ar"
            className="block w-full border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium py-3 px-4 rounded-lg transition-colors duration-200"
          >
            العودة للرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}