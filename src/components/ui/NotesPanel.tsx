'use client';

import React, { useState, useEffect } from 'react';
import { Icon } from './Icon';

interface Note {
  id: string;
  lessonId: string;
  content: string;
  timestamp?: number; // For video notes - timestamp in seconds
  createdAt: Date;
  updatedAt: Date;
}

interface NotesPanelProps {
  lessonId: string;
  lessonTitle: string;
  isOpen: boolean;
  onToggle: () => void;
  onVideoSeek?: (timestamp: number) => void; // For video timestamp notes
  className?: string;
}

export function NotesPanel({
  lessonId,
  lessonTitle,
  isOpen,
  onToggle,
  onVideoSeek,
  className = '',
}: NotesPanelProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);

  // Load notes from localStorage on component mount
  useEffect(() => {
    const savedNotes = localStorage.getItem(`lesson-notes-${lessonId}`);
    if (savedNotes) {
      try {
        const parsedNotes = JSON.parse(savedNotes);
        setNotes(parsedNotes.map((note: any) => ({
          ...note,
          createdAt: new Date(note.createdAt),
          updatedAt: new Date(note.updatedAt),
        })));
      } catch (error) {
        console.error('Failed to parse saved notes:', error);
      }
    }
  }, [lessonId]);

  // Save notes to localStorage whenever notes change
  useEffect(() => {
    localStorage.setItem(`lesson-notes-${lessonId}`, JSON.stringify(notes));
  }, [lessonId, notes]);

  const addNote = (timestamp?: number) => {
    if (newNoteContent.trim() === '') return;

    const newNote: Note = {
      id: `note-${Date.now()}`,
      lessonId,
      content: newNoteContent.trim(),
      timestamp,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setNotes(prev => [newNote, ...prev]);
    setNewNoteContent('');
  };

  const updateNote = (noteId: string, content: string) => {
    setNotes(prev => prev.map(note => 
      note.id === noteId 
        ? { ...note, content: content.trim(), updatedAt: new Date() }
        : note
    ));
  };

  const deleteNote = (noteId: string) => {
    setNotes(prev => prev.filter(note => note.id !== noteId));
  };

  const startEditing = (note: Note) => {
    setEditingNoteId(note.id);
    setEditingContent(note.content);
  };

  const saveEdit = () => {
    if (editingNoteId && editingContent.trim() !== '') {
      updateNote(editingNoteId, editingContent);
    }
    setEditingNoteId(null);
    setEditingContent('');
  };

  const cancelEdit = () => {
    setEditingNoteId(null);
    setEditingContent('');
  };

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const filteredNotes = notes.filter(note =>
    note.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) {
    return (
      <div className={`fixed top-1/2 transform -translate-y-1/2 ltr:right-4 rtl:left-4 z-50 ${className}`}>
        <button
          onClick={onToggle}
          className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-lg transition-colors duration-200"
          title="فتح لوحة الملاحظات"
        >
          <Icon name="book-open" className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className={`fixed top-0 ltr:right-0 rtl:left-0 h-full bg-white shadow-xl border-l border-gray-200 z-50 flex flex-col ${
      isExpanded ? 'w-96' : 'w-80'
    } ${className}`}>
      {/* Header */}
      <div className="flex-shrink-0 bg-blue-600 text-white p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold">الملاحظات</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 hover:bg-blue-700 rounded transition-colors duration-200"
              title={isExpanded ? 'تصغير' : 'توسيع'}
            >
              <Icon name={isExpanded ? 'minimize' : 'maximize'} className="w-4 h-4" />
            </button>
            <button
              onClick={onToggle}
              className="p-1 hover:bg-blue-700 rounded transition-colors duration-200"
              title="إغلاق لوحة الملاحظات"
            >
              <Icon name="x" className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="text-sm opacity-90 truncate">{lessonTitle}</div>
        <div className="text-xs opacity-75 mt-1">
          {notes.length} {notes.length === 1 ? 'ملاحظة' : 'ملاحظات'}
        </div>
      </div>

      {/* Search */}
      <div className="flex-shrink-0 p-4 border-b border-gray-200">
        <div className="relative">
          <Icon name="search" className="absolute ltr:left-3 rtl:right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث في الملاحظات..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          />
        </div>
      </div>

      {/* New Note Form */}
      <div className="flex-shrink-0 p-4 border-b border-gray-200">
        <div className="space-y-3">
          <textarea
            value={newNoteContent}
            onChange={(e) => setNewNoteContent(e.target.value)}
            placeholder="اكتب ملاحظة جديدة..."
            className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            rows={3}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.ctrlKey) {
                addNote();
              }
            }}
          />
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-500">
              Ctrl + Enter للحفظ
            </div>
            <div className="flex gap-2">
              {onVideoSeek && (
                <button
                  onClick={() => addNote(0)} // You'd get actual video timestamp here
                  className="px-3 py-1 text-xs bg-purple-100 text-purple-700 rounded-full hover:bg-purple-200 transition-colors duration-200"
                  title="إضافة ملاحظة مع الوقت الحالي"
                >
                  + وقت الفيديو
                </button>
              )}
              <button
                onClick={() => addNote()}
                disabled={newNoteContent.trim() === ''}
                className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              >
                إضافة
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredNotes.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Icon name="book-open" className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">
              {searchQuery ? 'لم يتم العثور على ملاحظات' : 'لا توجد ملاحظات بعد'}
            </p>
            <p className="text-xs mt-1">
              {!searchQuery && 'اكتب ملاحظتك الأولى في الأعلى'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredNotes.map((note) => (
              <div
                key={note.id}
                className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg shadow-sm"
              >
                {editingNoteId === note.id ? (
                  <div className="space-y-3">
                    <textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      rows={3}
                      autoFocus
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={cancelEdit}
                        className="px-3 py-1 text-xs text-gray-600 hover:text-gray-800 transition-colors duration-200"
                      >
                        إلغاء
                      </button>
                      <button
                        onClick={saveEdit}
                        className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors duration-200"
                      >
                        حفظ
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2 text-xs text-gray-600">
                        <Icon name="clock" className="w-3 h-3" />
                        <span>{note.createdAt.toLocaleString('ar-SA')}</span>
                        {note.timestamp !== undefined && (
                          <>
                            <span>•</span>
                            <button
                              onClick={() => onVideoSeek?.(note.timestamp!)}
                              className="text-blue-600 hover:text-blue-800 font-medium"
                              title="الانتقال إلى هذا الوقت في الفيديو"
                            >
                              {formatTime(note.timestamp)}
                            </button>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditing(note)}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors duration-200"
                          title="تعديل الملاحظة"
                        >
                          <Icon name="edit" className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => deleteNote(note.id)}
                          className="p-1 text-gray-400 hover:text-red-600 transition-colors duration-200"
                          title="حذف الملاحظة"
                        >
                          <Icon name="trash-2" className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                      {note.content}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex-shrink-0 p-3 border-t border-gray-200 bg-gray-50">
        <div className="text-xs text-gray-600 text-center">
          يتم حفظ الملاحظات تلقائياً في متصفحك
        </div>
      </div>
    </div>
  );
}