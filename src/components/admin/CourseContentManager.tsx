'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { FileUpload } from '@/components/ui/FileUpload';
import { 
  Plus, 
  Edit, 
  Trash, 
  Save, 
  X, 
  FileText,
  Video,
  Paperclip,
  Eye,
  GripVertical,
  Upload
} from 'lucide-react';

interface CourseContentManagerProps {
  courseId: string;
  onClose?: () => void;
}

interface Module {
  id: string;
  title: string;
  titleTranslations?: Record<string, string>;
  description?: string;
  displayOrder: number;
  isPublished: boolean;
  lessons: Lesson[];
}

interface Lesson {
  id: string;
  title: string;
  titleTranslations?: Record<string, string>;
  content?: string;
  videoUrl?: string;
  videoDuration?: number;
  attachments: string[];
  displayOrder: number;
  isPreview: boolean;
  isPublished: boolean;
  estimatedDuration?: number;
}

interface CreateModuleData {
  title: string;
  titleTranslations?: Record<string, string>;
  description?: string;
  displayOrder: number;
}

interface CreateLessonData {
  title: string;
  titleTranslations?: Record<string, string>;
  content?: string;
  videoUrl?: string;
  videoDuration?: number;
  attachments?: string[];
  displayOrder: number;
  isPreview?: boolean;
  estimatedDuration?: number;
}

export function CourseContentManager({ courseId, onClose }: CourseContentManagerProps) {
  const t = useTranslations('admin.courseContent');
  const [course, setCourse] = useState<{ title: string; modules: Module[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModule, setShowCreateModule] = useState(false);
  const [showCreateLesson, setShowCreateLesson] = useState<string | null>(null);
  const [editingModule, setEditingModule] = useState<string | null>(null);
  const [editingLesson, setEditingLesson] = useState<string | null>(null);
  const [showLessonContent, setShowLessonContent] = useState<string | null>(null);
  const [uploadingFiles, setUploadingFiles] = useState<Record<string, string[]>>({});

  // Fetch course content
  const { data: courseData, refetch } = api.course.getCourseContent.useQuery(
    { courseId },
    { enabled: !!courseId }
  );

  // Mutations
  const createModuleMutation = api.course.createModule.useMutation({
    onSuccess: () => {
      refetch();
      setShowCreateModule(false);
    },
  });

  const updateModuleMutation = api.course.updateModule.useMutation({
    onSuccess: () => {
      refetch();
      setEditingModule(null);
    },
  });

  const deleteModuleMutation = api.course.deleteModule.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  const createLessonMutation = api.course.createLesson.useMutation({
    onSuccess: () => {
      refetch();
      setShowCreateLesson(null);
    },
  });

  const updateLessonMutation = api.course.updateLesson.useMutation({
    onSuccess: () => {
      refetch();
      setEditingLesson(null);
    },
  });

  const deleteLessonMutation = api.course.deleteLesson.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  const addAttachmentMutation = api.course.addLessonAttachment.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  const removeAttachmentMutation = api.course.removeLessonAttachment.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  useEffect(() => {
    if (courseData) {
      setCourse(courseData.course);
      setLoading(false);
    }
  }, [courseData]);

  const handleCreateModule = (data: CreateModuleData) => {
    createModuleMutation.mutate({
      courseId,
      ...data,
    });
  };

  const handleUpdateModule = (moduleId: string, data: Partial<CreateModuleData>) => {
    updateModuleMutation.mutate({
      id: moduleId,
      data,
    });
  };

  const handleDeleteModule = (moduleId: string) => {
    if (confirm(t('confirmDeleteModule'))) {
      deleteModuleMutation.mutate({ id: moduleId });
    }
  };

  const handleCreateLesson = (moduleId: string, data: CreateLessonData) => {
    createLessonMutation.mutate({
      moduleId,
      ...data,
    });
  };

  const handleUpdateLesson = (lessonId: string, data: Partial<CreateLessonData>) => {
    updateLessonMutation.mutate({
      id: lessonId,
      data,
    });
  };

  const handleDeleteLesson = (lessonId: string) => {
    if (confirm(t('confirmDeleteLesson'))) {
      deleteLessonMutation.mutate({ id: lessonId });
    }
  };

  const handleFileUpload = (lessonId: string, urls: string[]) => {
    urls.forEach(url => {
      addAttachmentMutation.mutate({
        lessonId,
        fileUrl: url,
      });
    });
  };

  const handleRemoveAttachment = (lessonId: string, fileUrl: string) => {
    removeAttachmentMutation.mutate({
      lessonId,
      fileUrl,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center text-gray-500 py-8">
        {t('courseNotFound')}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {t('courseContentManager')}
          </h2>
          <p className="text-gray-600">{course.title}</p>
        </div>
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <button
            onClick={() => setShowCreateModule(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center space-x-2 rtl:space-x-reverse"
          >
            <Plus className="w-4 h-4" />
            <span>{t('addModule')}</span>
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-600 hover:text-gray-800"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Modules List */}
      <div className="space-y-4">
        {course.modules.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t('noModules')}
            </h3>
            <p className="text-gray-600 mb-4">
              {t('addFirstModule')}
            </p>
            <button
              onClick={() => setShowCreateModule(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              {t('addModule')}
            </button>
          </div>
        ) : (
          course.modules.map((module, moduleIndex) => (
            <ModuleItem
              key={module.id}
              module={module}
              moduleIndex={moduleIndex}
              onEdit={() => setEditingModule(module.id)}
              onDelete={() => handleDeleteModule(module.id)}
              onCreateLesson={() => setShowCreateLesson(module.id)}
              onEditLesson={setEditingLesson}
              onDeleteLesson={handleDeleteLesson}
              onViewLessonContent={setShowLessonContent}
              onFileUpload={handleFileUpload}
              onRemoveAttachment={handleRemoveAttachment}
              editingModule={editingModule}
              editingLesson={editingLesson}
              showLessonContent={showLessonContent}
              onUpdateModule={handleUpdateModule}
              onUpdateLesson={handleUpdateLesson}
              t={t}
            />
          ))
        )}
      </div>

      {/* Create Module Modal */}
      {showCreateModule && (
        <CreateModuleModal
          onSubmit={handleCreateModule}
          onCancel={() => setShowCreateModule(false)}
          nextDisplayOrder={course.modules.length}
          t={t}
        />
      )}

      {/* Create Lesson Modal */}
      {showCreateLesson && (
        <CreateLessonModal
          moduleId={showCreateLesson}
          onSubmit={(data) => handleCreateLesson(showCreateLesson, data)}
          onCancel={() => setShowCreateLesson(null)}
          nextDisplayOrder={
            course.modules.find(m => m.id === showCreateLesson)?.lessons.length || 0
          }
          t={t}
        />
      )}
    </div>
  );
}

// Module Item Component
function ModuleItem({
  module,
  moduleIndex,
  onEdit,
  onDelete,
  onCreateLesson,
  onEditLesson,
  onDeleteLesson,
  onViewLessonContent,
  onFileUpload,
  onRemoveAttachment,
  editingModule,
  editingLesson,
  showLessonContent,
  onUpdateModule,
  onUpdateLesson,
  t,
}: {
  module: Module;
  moduleIndex: number;
  onEdit: () => void;
  onDelete: () => void;
  onCreateLesson: () => void;
  onEditLesson: (lessonId: string) => void;
  onDeleteLesson: (lessonId: string) => void;
  onViewLessonContent: (lessonId: string) => void;
  onFileUpload: (lessonId: string, urls: string[]) => void;
  onRemoveAttachment: (lessonId: string, fileUrl: string) => void;
  editingModule: string | null;
  editingLesson: string | null;
  showLessonContent: string | null;
  onUpdateModule: (moduleId: string, data: any) => void;
  onUpdateLesson: (lessonId: string, data: any) => void;
  t: any;
}) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="border border-gray-200 rounded-lg bg-white">
      {/* Module Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <GripVertical className="w-4 h-4 text-gray-400" />
            <div>
              <h3 className="font-medium text-gray-900">
                {t('moduleNumber', { number: moduleIndex + 1 })}: {module.title}
              </h3>
              <p className="text-sm text-gray-600">
                {module.lessons.length} {t('lessons')}
                {!module.isPublished && (
                  <span className="ml-2 px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded">
                    {t('draft')}
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-gray-600 hover:text-gray-800"
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              onClick={onEdit}
              className="text-blue-600 hover:text-blue-800"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={onCreateLesson}
              className="text-green-600 hover:text-green-800"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={onDelete}
              className="text-red-600 hover:text-red-800"
            >
              <Trash className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Module Content */}
      {isExpanded && (
        <div className="p-4 space-y-3">
          {module.lessons.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>{t('noLessonsInModule')}</p>
              <button
                onClick={onCreateLesson}
                className="mt-2 text-blue-600 hover:text-blue-800 underline"
              >
                {t('addFirstLesson')}
              </button>
            </div>
          ) : (
            module.lessons.map((lesson, lessonIndex) => (
              <LessonItem
                key={lesson.id}
                lesson={lesson}
                lessonIndex={lessonIndex}
                onEdit={() => onEditLesson(lesson.id)}
                onDelete={() => onDeleteLesson(lesson.id)}
                onViewContent={() => onViewLessonContent(lesson.id)}
                onFileUpload={(urls) => onFileUpload(lesson.id, urls)}
                onRemoveAttachment={(fileUrl) => onRemoveAttachment(lesson.id, fileUrl)}
                editingLesson={editingLesson}
                showLessonContent={showLessonContent}
                onUpdateLesson={onUpdateLesson}
                t={t}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

// Lesson Item Component
function LessonItem({
  lesson,
  lessonIndex,
  onEdit,
  onDelete,
  onViewContent,
  onFileUpload,
  onRemoveAttachment,
  editingLesson,
  showLessonContent,
  onUpdateLesson,
  t,
}: {
  lesson: Lesson;
  lessonIndex: number;
  onEdit: () => void;
  onDelete: () => void;
  onViewContent: () => void;
  onFileUpload: (urls: string[]) => void;
  onRemoveAttachment: (fileUrl: string) => void;
  editingLesson: string | null;
  showLessonContent: string | null;
  onUpdateLesson: (lessonId: string, data: any) => void;
  t: any;
}) {
  const [showFileUpload, setShowFileUpload] = useState(false);

  return (
    <div className="border border-gray-100 rounded-md bg-gray-50">
      <div className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <span className="text-sm text-gray-500">
              {lessonIndex + 1}.
            </span>
            <div>
              <h4 className="text-sm font-medium text-gray-900">
                {lesson.title}
              </h4>
              <div className="flex items-center space-x-2 rtl:space-x-reverse text-xs text-gray-500">
                {lesson.videoUrl && (
                  <span className="flex items-center space-x-1 rtl:space-x-reverse">
                    <Video className="w-3 h-3" />
                    <span>{t('hasVideo')}</span>
                  </span>
                )}
                {lesson.attachments.length > 0 && (
                  <span className="flex items-center space-x-1 rtl:space-x-reverse">
                    <Paperclip className="w-3 h-3" />
                    <span>{lesson.attachments.length} {t('files')}</span>
                  </span>
                )}
                {lesson.isPreview && (
                  <span className="px-1 py-0.5 bg-blue-100 text-blue-800 rounded text-xs">
                    {t('preview')}
                  </span>
                )}
                {!lesson.isPublished && (
                  <span className="px-1 py-0.5 bg-yellow-100 text-yellow-800 rounded text-xs">
                    {t('draft')}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={onViewContent}
              className="text-gray-600 hover:text-gray-800"
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowFileUpload(!showFileUpload)}
              className="text-green-600 hover:text-green-800"
            >
              <Upload className="w-4 h-4" />
            </button>
            <button
              onClick={onEdit}
              className="text-blue-600 hover:text-blue-800"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={onDelete}
              className="text-red-600 hover:text-red-800"
            >
              <Trash className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* File Upload Section */}
        {showFileUpload && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <h5 className="text-sm font-medium text-gray-900 mb-3">
              {t('uploadMaterials')}
            </h5>
            <FileUpload
              bucket="course-content"
              maxFiles={5}
              value={[]}
              onChange={onFileUpload}
              showPreview={true}
              uploadText={t('uploadCourseMaterials')}
              helperText={t('uploadMaterialsHelper')}
            />
            
            {/* Current Attachments */}
            {lesson.attachments.length > 0 && (
              <div className="mt-4">
                <h6 className="text-xs font-medium text-gray-700 mb-2">
                  {t('currentAttachments')}
                </h6>
                <div className="space-y-2">
                  {lesson.attachments.map((fileUrl, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-white border rounded"
                    >
                      <span className="text-sm text-gray-700 truncate">
                        {fileUrl.split('/').pop()}
                      </span>
                      <button
                        onClick={() => onRemoveAttachment(fileUrl)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Create Module Modal
function CreateModuleModal({
  onSubmit,
  onCancel,
  nextDisplayOrder,
  t,
}: {
  onSubmit: (data: CreateModuleData) => void;
  onCancel: () => void;
  nextDisplayOrder: number;
  t: any;
}) {
  const [formData, setFormData] = useState<CreateModuleData>({
    title: '',
    description: '',
    displayOrder: nextDisplayOrder,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.title.trim()) {
      onSubmit(formData);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {t('createModule')}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('moduleTitle')}
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('moduleDescription')}
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
            />
          </div>
          <div className="flex justify-end space-x-3 rtl:space-x-reverse">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              {t('create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Create Lesson Modal
function CreateLessonModal({
  moduleId,
  onSubmit,
  onCancel,
  nextDisplayOrder,
  t,
}: {
  moduleId: string;
  onSubmit: (data: CreateLessonData) => void;
  onCancel: () => void;
  nextDisplayOrder: number;
  t: any;
}) {
  const [formData, setFormData] = useState<CreateLessonData>({
    title: '',
    content: '',
    videoUrl: '',
    displayOrder: nextDisplayOrder,
    isPreview: false,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.title.trim()) {
      onSubmit(formData);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {t('createLesson')}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('lessonTitle')}
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('lessonContent')}
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={4}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('videoUrl')}
            </label>
            <input
              type="url"
              value={formData.videoUrl}
              onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="https://..."
            />
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isPreview"
              checked={formData.isPreview}
              onChange={(e) => setFormData({ ...formData, isPreview: e.target.checked })}
              className="mr-2 rtl:ml-2 rtl:mr-0"
            />
            <label htmlFor="isPreview" className="text-sm text-gray-700">
              {t('makePreviewLesson')}
            </label>
          </div>
          <div className="flex justify-end space-x-3 rtl:space-x-reverse">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              {t('create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}