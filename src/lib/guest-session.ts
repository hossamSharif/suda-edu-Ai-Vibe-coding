/**
 * Guest Session Management
 * 
 * Manages guest user data in localStorage before conversion to registered user.
 * Tracks course enrollments, progress, notes, and bookmarks for anonymous users.
 */

interface GuestProgress {
  courseId: string;
  completedLessons: string[];
  lastAccessedLesson?: string;
  timeSpent: number; // in seconds
  progressPercentage: number;
}

interface GuestNote {
  id: string;
  courseId: string;
  lessonId: string;
  content: string;
  timestamp: number;
}

interface GuestSessionData {
  enrollments: string[]; // course IDs
  progress: Record<string, GuestProgress>;
  notes: GuestNote[];
  bookmarks: string[]; // lesson IDs
  preferences: {
    language: 'AR' | 'EN' | 'ES' | 'FR';
    theme: 'light' | 'dark';
  };
  sessionId: string;
  createdAt: number;
  lastActivity: number;
}

const GUEST_SESSION_KEY = 'suda_guest_session';
const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000; // 30 days

class GuestSessionManager {
  private sessionData: GuestSessionData | null = null;

  constructor() {
    this.loadSession();
  }

  /**
   * Initialize or load existing guest session
   */
  private loadSession(): void {
    if (typeof window === 'undefined') return;

    try {
      const stored = localStorage.getItem(GUEST_SESSION_KEY);
      if (stored) {
        const data = JSON.parse(stored) as GuestSessionData;
        
        // Check if session is expired
        if (Date.now() - data.lastActivity > SESSION_DURATION) {
          this.clearSession();
          this.createNewSession();
        } else {
          this.sessionData = data;
          this.updateLastActivity();
        }
      } else {
        this.createNewSession();
      }
    } catch (error) {
      console.error('Failed to load guest session:', error);
      this.createNewSession();
    }
  }

  /**
   * Create a new guest session
   */
  private createNewSession(): void {
    const now = Date.now();
    this.sessionData = {
      enrollments: [],
      progress: {},
      notes: [],
      bookmarks: [],
      preferences: {
        language: 'AR',
        theme: 'light',
      },
      sessionId: `guest_${now}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
      lastActivity: now,
    };
    this.saveSession();
  }

  /**
   * Save session to localStorage
   */
  private saveSession(): void {
    if (typeof window === 'undefined' || !this.sessionData) return;

    try {
      this.sessionData.lastActivity = Date.now();
      localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(this.sessionData));
    } catch (error) {
      console.error('Failed to save guest session:', error);
    }
  }

  /**
   * Update last activity timestamp
   */
  private updateLastActivity(): void {
    if (this.sessionData) {
      this.sessionData.lastActivity = Date.now();
      this.saveSession();
    }
  }

  /**
   * Check if user has a guest session
   */
  hasGuestSession(): boolean {
    return !!this.sessionData;
  }

  /**
   * Get guest session ID
   */
  getSessionId(): string | null {
    return this.sessionData?.sessionId || null;
  }

  /**
   * Get complete session data for conversion
   */
  getSessionData(): GuestSessionData | null {
    return this.sessionData;
  }

  /**
   * Get session summary for conversion preview
   */
  getSessionSummary() {
    if (!this.sessionData) {
      return {
        hasProgress: false,
        courseCount: 0,
        notesCount: 0,
        bookmarksCount: 0,
        enrollments: [],
        progressSummary: [],
      };
    }

    const progressSummary = Object.values(this.sessionData.progress).map(progress => ({
      courseId: progress.courseId,
      progressPercentage: progress.progressPercentage,
      completedLessons: progress.completedLessons.length,
      timeSpent: progress.timeSpent,
    }));

    return {
      hasProgress: progressSummary.length > 0 || this.sessionData.notes.length > 0,
      courseCount: this.sessionData.enrollments.length,
      notesCount: this.sessionData.notes.length,
      bookmarksCount: this.sessionData.bookmarks.length,
      enrollments: this.sessionData.enrollments,
      progressSummary,
    };
  }

  /**
   * Add course enrollment
   */
  addEnrollment(courseId: string): void {
    if (!this.sessionData) return;

    if (!this.sessionData.enrollments.includes(courseId)) {
      this.sessionData.enrollments.push(courseId);
      this.saveSession();
    }
  }

  /**
   * Remove course enrollment
   */
  removeEnrollment(courseId: string): void {
    if (!this.sessionData) return;

    this.sessionData.enrollments = this.sessionData.enrollments.filter(id => id !== courseId);
    delete this.sessionData.progress[courseId];
    this.sessionData.notes = this.sessionData.notes.filter(note => note.courseId !== courseId);
    this.saveSession();
  }

  /**
   * Update course progress
   */
  updateProgress(courseId: string, lessonId: string, completed: boolean): void {
    if (!this.sessionData) return;

    if (!this.sessionData.progress[courseId]) {
      this.sessionData.progress[courseId] = {
        courseId,
        completedLessons: [],
        timeSpent: 0,
        progressPercentage: 0,
      };
    }

    const progress = this.sessionData.progress[courseId];
    
    if (completed && !progress.completedLessons.includes(lessonId)) {
      progress.completedLessons.push(lessonId);
    } else if (!completed) {
      progress.completedLessons = progress.completedLessons.filter(id => id !== lessonId);
    }

    progress.lastAccessedLesson = lessonId;
    // Update progress percentage (this would need total lesson count)
    // progress.progressPercentage = (progress.completedLessons.length / totalLessons) * 100;
    
    this.saveSession();
  }

  /**
   * Add study time to course
   */
  addStudyTime(courseId: string, seconds: number): void {
    if (!this.sessionData) return;

    if (!this.sessionData.progress[courseId]) {
      this.sessionData.progress[courseId] = {
        courseId,
        completedLessons: [],
        timeSpent: 0,
        progressPercentage: 0,
      };
    }

    this.sessionData.progress[courseId].timeSpent += seconds;
    this.saveSession();
  }

  /**
   * Add note
   */
  addNote(courseId: string, lessonId: string, content: string): string {
    if (!this.sessionData) return '';

    const noteId = `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const note: GuestNote = {
      id: noteId,
      courseId,
      lessonId,
      content,
      timestamp: Date.now(),
    };

    this.sessionData.notes.push(note);
    this.saveSession();
    return noteId;
  }

  /**
   * Update note
   */
  updateNote(noteId: string, content: string): void {
    if (!this.sessionData) return;

    const note = this.sessionData.notes.find(n => n.id === noteId);
    if (note) {
      note.content = content;
      note.timestamp = Date.now();
      this.saveSession();
    }
  }

  /**
   * Delete note
   */
  deleteNote(noteId: string): void {
    if (!this.sessionData) return;

    this.sessionData.notes = this.sessionData.notes.filter(note => note.id !== noteId);
    this.saveSession();
  }

  /**
   * Get notes for a specific lesson
   */
  getNotesForLesson(lessonId: string): GuestNote[] {
    if (!this.sessionData) return [];
    return this.sessionData.notes.filter(note => note.lessonId === lessonId);
  }

  /**
   * Add bookmark
   */
  addBookmark(lessonId: string): void {
    if (!this.sessionData) return;

    if (!this.sessionData.bookmarks.includes(lessonId)) {
      this.sessionData.bookmarks.push(lessonId);
      this.saveSession();
    }
  }

  /**
   * Remove bookmark
   */
  removeBookmark(lessonId: string): void {
    if (!this.sessionData) return;

    this.sessionData.bookmarks = this.sessionData.bookmarks.filter(id => id !== lessonId);
    this.saveSession();
  }

  /**
   * Check if lesson is bookmarked
   */
  isBookmarked(lessonId: string): boolean {
    if (!this.sessionData) return false;
    return this.sessionData.bookmarks.includes(lessonId);
  }

  /**
   * Update user preferences
   */
  updatePreferences(preferences: Partial<GuestSessionData['preferences']>): void {
    if (!this.sessionData) return;

    this.sessionData.preferences = {
      ...this.sessionData.preferences,
      ...preferences,
    };
    this.saveSession();
  }

  /**
   * Get user preferences
   */
  getPreferences(): GuestSessionData['preferences'] | null {
    return this.sessionData?.preferences || null;
  }

  /**
   * Clear guest session (after conversion or logout)
   */
  clearSession(): void {
    this.sessionData = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem(GUEST_SESSION_KEY);
    }
  }

  /**
   * Export session data for server transfer
   */
  exportForConversion() {
    if (!this.sessionData) return null;

    return {
      enrollments: this.sessionData.enrollments,
      progress: this.sessionData.progress,
      notes: this.sessionData.notes,
      bookmarks: this.sessionData.bookmarks,
    };
  }
}

// Create singleton instance
const guestSession = new GuestSessionManager();

export default guestSession;
export type { GuestSessionData, GuestProgress, GuestNote };