'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { VideoPlayer } from '@/components/ui/VideoPlayer';
import { NotesPanel } from '@/components/ui/NotesPanel';

// Mock lesson data
interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  content: string;
  videoUrl?: string;
  videoDuration?: number;
  attachments?: Array<{
    name: string;
    url: string;
    size: number;
  }>;
  isCompleted: boolean;
  isLocked: boolean;
  order: number;
}

interface Module {
  id: string;
  title: string;
  description?: string;
  order: number;
  lessons: Lesson[];
}

const mockModules: Module[] = [
  {
    id: 'module-1',
    title: 'مقدمة في البرمجة',
    description: 'تعرف على أساسيات البرمجة ولغة Python',
    order: 1,
    lessons: [
      {
        id: 'lesson-1-1',
        moduleId: 'module-1',
        title: 'ما هي البرمجة؟',
        content: `
# ما هي البرمجة؟

البرمجة هي عملية كتابة تعليمات للكمبيوتر لتنفيذ مهام معينة. تتضمن البرمجة:

## 1. حل المشاكل
البرمجة في الأساس هي حل المشاكل باستخدام التفكير المنطقي والخوارزميات.

## 2. كتابة الكود
استخدام لغات البرمجة المختلفة لكتابة التعليمات التي يفهمها الكمبيوتر.

## 3. اختبار وتطوير
التأكد من أن البرنامج يعمل كما هو متوقع وإجراء التحسينات اللازمة.

## لماذا تتعلم البرمجة؟
- فرص عمل متنوعة
- حل مشاكل حقيقية
- بناء تطبيقات مفيدة
- تطوير التفكير المنطقي

## الخطوات القادمة
في الدرس التالي، سنتعرف على لغة Python ولماذا هي الخيار الأمثل للمبتدئين.
        `,
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        videoDuration: 900, // 15 minutes
        attachments: [
          {
            name: 'مقدمة البرمجة - ملخص.pdf',
            url: '/attachments/intro-summary.pdf',
            size: 1024000 // 1MB
          }
        ],
        isCompleted: true,
        isLocked: false,
        order: 1,
      },
      {
        id: 'lesson-1-2',
        moduleId: 'module-1',
        title: 'لماذا Python؟',
        content: `
# لماذا نختار لغة Python؟

Python هي واحدة من أشهر لغات البرمجة في العالم، وهناك أسباب وجيهة لذلك:

## 1. سهولة التعلم
- صيغة بسيطة وسهلة الفهم
- مشابهة للغة الإنجليزية
- قواعد واضحة ومنطقية

## 2. تعدد الاستخدامات
- تطوير المواقع الإلكترونية
- الذكاء الاصطناعي وتعلم الآلة
- تحليل البيانات
- التطبيقات المكتبية

## 3. مجتمع كبير
- دعم واسع من المطورين حول العالم
- مكتبات كثيرة ومتنوعة
- مصادر تعلم متعددة

## 4. فرص العمل
Python من أكثر اللغات طلباً في سوق العمل حالياً.

## ما يجعل Python مثالي للمبتدئين؟
- لا تحتاج لكتابة كود معقد
- رسائل خطأ واضحة ومفيدة
- يمكن رؤية النتائج بسرعة
        `,
        isCompleted: false,
        isLocked: false,
        order: 2,
      },
      {
        id: 'lesson-1-3',
        moduleId: 'module-1',
        title: 'إعداد بيئة التطوير',
        content: `
# إعداد بيئة التطوير

قبل أن نبدأ البرمجة، نحتاج لإعداد الأدوات اللازمة:

## 1. تثبيت Python
- قم بزيارة python.org
- حمل أحدث إصدار (3.11 أو أحدث)
- اتبع تعليمات التثبيت

## 2. اختيار محرر النصوص
### محررات بسيطة:
- VS Code (مُوصى به للمبتدئين)
- PyCharm Community Edition
- Sublime Text

### محررات متقدمة:
- PyCharm Professional
- IntelliJ IDEA

## 3. إعداد VS Code
- تثبيت امتداد Python
- إعداد المفسر (Interpreter)
- تخصيص الإعدادات

## 4. اختبار التثبيت
\`\`\`python
print("مرحباً بك في عالم Python!")
\`\`\`

إذا ظهرت هذه الرسالة، فأنت جاهز لبدء رحلتك في البرمجة!
        `,
        isCompleted: false,
        isLocked: true,
        order: 3,
      }
    ]
  },
  {
    id: 'module-2',
    title: 'الأساسيات',
    description: 'تعلم أساسيات لغة Python',
    order: 2,
    lessons: [
      {
        id: 'lesson-2-1',
        moduleId: 'module-2',
        title: 'المتغيرات وأنواع البيانات',
        content: '# المتغيرات وأنواع البيانات\n\nسنتعلم في هذا الدرس...',
        isCompleted: false,
        isLocked: true,
        order: 1,
      },
      {
        id: 'lesson-2-2',
        moduleId: 'module-2',
        title: 'العمليات الحسابية',
        content: '# العمليات الحسابية\n\nسنتعلم في هذا الدرس...',
        isCompleted: false,
        isLocked: true,
        order: 2,
      }
    ]
  }
];

interface CourseLearnPageProps {}

export default function CourseLearnPage({}: CourseLearnPageProps) {
  const params = useParams();
  const courseId = params?.id as string;
  const locale = (params?.locale as string) || 'ar';
  const t = useTranslations();

  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [notesOpen, setNotesOpen] = useState(false);
  const [videoRef, setVideoRef] = useState<HTMLVideoElement | null>(null);

  // Find the current lesson or default to first lesson
  useEffect(() => {
    const firstModule = mockModules[0];
    if (firstModule && firstModule.lessons.length > 0) {
      setCurrentLesson(firstModule.lessons[0]);
    }
  }, []);

  // Calculate overall progress
  useEffect(() => {
    const allLessons = mockModules.flatMap(module => module.lessons);
    const completedLessons = allLessons.filter(lesson => lesson.isCompleted);
    const progressPercentage = (completedLessons.length / allLessons.length) * 100;
    setProgress(progressPercentage);
  }, []);

  const markLessonComplete = (lessonId: string) => {
    // In real app, this would update the backend
    const lesson = mockModules
      .flatMap(module => module.lessons)
      .find(l => l.id === lessonId);
    
    if (lesson) {
      lesson.isCompleted = true;
      // Unlock next lesson
      const nextLesson = getNextLesson(lessonId);
      if (nextLesson) {
        nextLesson.isLocked = false;
      }
      // Recalculate progress
      const allLessons = mockModules.flatMap(module => module.lessons);
      const completedLessons = allLessons.filter(lesson => lesson.isCompleted);
      setProgress((completedLessons.length / allLessons.length) * 100);
    }
  };

  const getNextLesson = (currentLessonId: string): Lesson | null => {
    const allLessons = mockModules.flatMap(module => module.lessons)
      .sort((a, b) => {
        if (a.moduleId !== b.moduleId) {
          return a.moduleId.localeCompare(b.moduleId);
        }
        return a.order - b.order;
      });
    
    const currentIndex = allLessons.findIndex(l => l.id === currentLessonId);
    return currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;
  };

  const getPreviousLesson = (currentLessonId: string): Lesson | null => {
    const allLessons = mockModules.flatMap(module => module.lessons)
      .sort((a, b) => {
        if (a.moduleId !== b.moduleId) {
          return a.moduleId.localeCompare(b.moduleId);
        }
        return a.order - b.order;
      });
    
    const currentIndex = allLessons.findIndex(l => l.id === currentLessonId);
    return currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number): string => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const handleVideoSeek = (timestamp: number) => {
    if (videoRef) {
      videoRef.currentTime = timestamp;
    }
  };

  if (!currentLesson) {
    return <div>Loading...</div>;
  }

  const nextLesson = getNextLesson(currentLesson.id);
  const previousLesson = getPreviousLesson(currentLesson.id);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className={`${sidebarCollapsed ? 'w-16' : 'w-80'} bg-white shadow-lg transition-all duration-300 flex-shrink-0`}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {!sidebarCollapsed && (
              <div>
                <Link
                  href={`/${locale}/courses/${courseId}`}
                  className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  العودة للدورة
                </Link>
                <div className="text-lg font-semibold text-gray-900 mt-1">
                  أساسيات البرمجة بلغة Python
                </div>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <Icon name={sidebarCollapsed ? 'chevron-right' : 'chevron-left'} className="w-5 h-5" />
            </button>
          </div>
          
          {!sidebarCollapsed && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">التقدم الإجمالي</span>
                <span className="text-sm font-medium text-gray-900">{Math.round(progress)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Course Content */}
        <div className="overflow-y-auto h-[calc(100vh-120px)]">
          {mockModules.map((module) => (
            <div key={module.id} className="border-b border-gray-200">
              <div className="p-4 bg-gray-50">
                <h3 className={`font-semibold text-gray-900 ${sidebarCollapsed ? 'sr-only' : ''}`}>
                  {module.title}
                </h3>
                {!sidebarCollapsed && module.description && (
                  <p className="text-sm text-gray-600 mt-1">{module.description}</p>
                )}
              </div>
              
              {!sidebarCollapsed && (
                <div className="py-2">
                  {module.lessons.map((lesson) => (
                    <button
                      key={lesson.id}
                      onClick={() => !lesson.isLocked && setCurrentLesson(lesson)}
                      className={`w-full text-right px-4 py-3 hover:bg-gray-50 transition-colors duration-200 ${
                        currentLesson?.id === lesson.id ? 'bg-blue-50 border-l-4 border-blue-600' : ''
                      } ${lesson.isLocked ? 'opacity-60 cursor-not-allowed' : ''}`}
                      disabled={lesson.isLocked}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          lesson.isCompleted ? 'bg-green-500 text-white' : 
                          lesson.isLocked ? 'bg-gray-300 text-gray-500' :
                          currentLesson?.id === lesson.id ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                        }`}>
                          {lesson.isCompleted ? (
                            <Icon name="check" className="w-4 h-4" />
                          ) : lesson.isLocked ? (
                            <Icon name="x" className="w-4 h-4" />
                          ) : (
                            <Icon name="play" className="w-4 h-4" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-900">{lesson.title}</div>
                          {lesson.videoDuration && (
                            <div className="text-xs text-gray-600">
                              {formatDuration(lesson.videoDuration)}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <div className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">{currentLesson.title}</h1>
              <div className="flex items-center gap-4 mt-1">
                {currentLesson.videoDuration && (
                  <span className="text-sm text-gray-600 flex items-center gap-1">
                    <Icon name="clock" className="w-4 h-4" />
                    {formatDuration(currentLesson.videoDuration)}
                  </span>
                )}
                <span className={`text-sm px-2 py-1 rounded-full ${
                  currentLesson.isCompleted ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                }`}>
                  {currentLesson.isCompleted ? 'مكتمل' : 'قيد المشاهدة'}
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setNotesOpen(!notesOpen)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                  notesOpen 
                    ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Icon name="book-open" className="w-4 h-4" />
                الملاحظات
              </button>
              
              {!currentLesson.isCompleted && (
                <button
                  onClick={() => markLessonComplete(currentLesson.id)}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200"
                >
                  وضع علامة كمكتمل
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Lesson Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto">
            {/* Video Player (if available) */}
            {currentLesson.videoUrl && (
              <div className="mb-8">
                <VideoPlayer
                  src={currentLesson.videoUrl}
                  title={currentLesson.title}
                  className="aspect-video"
                  onComplete={() => {
                    if (!currentLesson.isCompleted) {
                      markLessonComplete(currentLesson.id);
                    }
                  }}
                  onProgress={(progress) => {
                    // Auto-mark as complete when 90% watched
                    if (progress >= 90 && !currentLesson.isCompleted) {
                      markLessonComplete(currentLesson.id);
                    }
                  }}
                />
              </div>
            )}

            {/* Lesson Content */}
            <div className="bg-white rounded-lg shadow-sm p-8 mb-8">
              <div className="prose prose-lg max-w-none">
                <div dangerouslySetInnerHTML={{ 
                  __html: currentLesson.content.replace(/\n/g, '<br>').replace(/## (.*)/g, '<h2>$1</h2>').replace(/# (.*)/g, '<h1>$1</h1>')
                }} />
              </div>
            </div>

            {/* Attachments */}
            {currentLesson.attachments && currentLesson.attachments.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">المرفقات</h3>
                <div className="space-y-3">
                  {currentLesson.attachments.map((attachment, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Icon name="download" className="w-5 h-5 text-gray-500" />
                        <div>
                          <div className="font-medium text-gray-900">{attachment.name}</div>
                          <div className="text-sm text-gray-600">{formatFileSize(attachment.size)}</div>
                        </div>
                      </div>
                      <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200">
                        تحميل
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between bg-white rounded-lg shadow-sm p-6">
              <div>
                {previousLesson && (
                  <button
                    onClick={() => setCurrentLesson(previousLesson)}
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition-colors duration-200"
                  >
                    <Icon name="chevron-right" className="w-4 h-4" />
                    الدرس السابق: {previousLesson.title}
                  </button>
                )}
              </div>
              
              <div>
                {nextLesson && !nextLesson.isLocked && (
                  <button
                    onClick={() => setCurrentLesson(nextLesson)}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200"
                  >
                    الدرس التالي: {nextLesson.title}
                    <Icon name="chevron-left" className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Notes Panel */}
      {currentLesson && (
        <NotesPanel
          lessonId={currentLesson.id}
          lessonTitle={currentLesson.title}
          isOpen={notesOpen}
          onToggle={() => setNotesOpen(!notesOpen)}
          onVideoSeek={handleVideoSeek}
        />
      )}
    </div>
  );
}