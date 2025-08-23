/**
 * Service Worker for Push Notifications
 * Educational Platform - SUDA EDU AI
 */

const CACHE_NAME = 'suda-edu-v1';
const STATIC_CACHE = [
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/badge-72x72.png',
  '/icons/exam-submitted.png',
  '/icons/exam-evaluating.png',
  '/icons/exam-passed.png',
  '/icons/exam-failed.png',
  '/icons/certificate-ready.png',
  '/icons/subscription-approved.png',
  '/icons/new-course.png',
  '/icons/announcement.png'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('📦 Service worker installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('📦 Caching static assets');
        return cache.addAll(STATIC_CACHE);
      })
      .then(() => {
        console.log('✅ Service worker installed successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('❌ Service worker installation failed:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('🔄 Service worker activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((cacheName) => cacheName !== CACHE_NAME)
            .map((cacheName) => {
              console.log('🗑️ Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      })
      .then(() => {
        console.log('✅ Service worker activated successfully');
        return self.clients.claim();
      })
  );
});

// Push event - handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('📨 Push notification received:', event);

  if (!event.data) {
    console.log('❌ Push event has no data');
    return;
  }

  let notificationData;
  try {
    notificationData = event.data.json();
  } catch (error) {
    console.error('❌ Failed to parse push notification data:', error);
    return;
  }

  const {
    title,
    body,
    icon = '/icons/icon-192x192.png',
    badge = '/icons/badge-72x72.png',
    image,
    tag,
    data = {},
    requireInteraction = false,
    actions = []
  } = notificationData;

  const notificationOptions = {
    body,
    icon,
    badge,
    image,
    tag,
    data,
    requireInteraction,
    actions,
    vibrate: [200, 100, 200],
    timestamp: Date.now(),
    renotify: true
  };

  event.waitUntil(
    self.registration.showNotification(title, notificationOptions)
      .then(() => {
        console.log('✅ Push notification displayed successfully');
        
        // Track notification display (optional analytics)
        return trackNotificationEvent('displayed', {
          type: data.type,
          id: data.id,
          tag: tag
        });
      })
      .catch((error) => {
        console.error('❌ Failed to display push notification:', error);
      })
  );
});

// Notification click event - handle user interactions
self.addEventListener('notificationclick', (event) => {
  console.log('👆 Notification clicked:', event);

  const notification = event.notification;
  const action = event.action;
  const data = notification.data || {};

  // Close the notification
  notification.close();

  // Track click event
  event.waitUntil(
    trackNotificationEvent('clicked', {
      type: data.type,
      id: data.id,
      tag: notification.tag,
      action: action
    })
  );

  // Handle different actions
  const handleAction = () => {
    switch (action) {
      case 'view-status':
        return openUrl('/dashboard/examinations');
      
      case 'view-results':
        return openUrl(`/dashboard/examinations/${data.id}/results`);
      
      case 'view-certificate':
        return openUrl(`/dashboard/certificates/${data.id}`);
      
      case 'download':
        return openUrl(`/api/certificates/${data.id}/download`);
      
      case 'share':
        return shareContent(notification.title, data.url);
      
      case 'start-course':
        return openUrl('/dashboard/courses');
      
      case 'explore-course':
        return openUrl('/courses');
      
      default:
        // Default action - open the specified URL or dashboard
        return openUrl(data.url || '/dashboard');
    }
  };

  event.waitUntil(handleAction());
});

// Notification close event - handle notification dismissal
self.addEventListener('notificationclose', (event) => {
  console.log('❌ Notification closed:', event);

  const notification = event.notification;
  const data = notification.data || {};

  // Track close event
  event.waitUntil(
    trackNotificationEvent('closed', {
      type: data.type,
      id: data.id,
      tag: notification.tag
    })
  );
});

// Background sync for offline actions (future enhancement)
self.addEventListener('sync', (event) => {
  console.log('🔄 Background sync triggered:', event.tag);
  
  if (event.tag === 'notification-actions') {
    event.waitUntil(syncPendingActions());
  }
});

/**
 * Helper function to open URL in client
 */
async function openUrl(url) {
  const clients = await self.clients.matchAll({
    type: 'window',
    includeUncontrolled: true
  });

  // Try to focus existing tab with same origin
  for (const client of clients) {
    if (client.url.includes(self.location.origin)) {
      await client.focus();
      return client.navigate(url);
    }
  }

  // Open new tab if no existing tab found
  return self.clients.openWindow(url);
}

/**
 * Helper function to share content
 */
async function shareContent(title, url) {
  const clients = await self.clients.matchAll({
    type: 'window',
    includeUncontrolled: true
  });

  if (clients.length > 0) {
    // Send message to client to handle sharing
    clients[0].postMessage({
      type: 'SHARE_CONTENT',
      title: title,
      url: url
    });
    return clients[0].focus();
  }

  // Fallback: open share URL
  return self.clients.openWindow(`/share?title=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`);
}

/**
 * Track notification events for analytics
 */
async function trackNotificationEvent(action, data) {
  try {
    // This would send analytics data to your backend
    // For now, just log to console
    console.log('📊 Notification event:', action, data);
    
    // In a real implementation, you might:
    // 1. Send to analytics service
    // 2. Store in IndexedDB for later sync
    // 3. Send to backend API
    
    /* Example implementation:
    await fetch('/api/analytics/notification-event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action,
        data,
        timestamp: Date.now()
      })
    });
    */
  } catch (error) {
    console.error('❌ Failed to track notification event:', error);
  }
}

/**
 * Sync pending actions when online
 */
async function syncPendingActions() {
  try {
    // This would handle offline actions that need to be synced
    console.log('🔄 Syncing pending notification actions...');
    
    // Example: retry failed API calls, update user preferences, etc.
    
  } catch (error) {
    console.error('❌ Failed to sync pending actions:', error);
  }
}

/**
 * Handle messages from main thread
 */
self.addEventListener('message', (event) => {
  console.log('💬 Message received in service worker:', event.data);

  const { type, payload } = event.data;

  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;
    
    case 'CLAIM_CLIENTS':
      self.clients.claim();
      break;
    
    case 'CACHE_BUST':
      // Force update cache
      caches.delete(CACHE_NAME);
      break;
    
    case 'SHOW_LOCAL_NOTIFICATION':
      // Show notification from main thread
      self.registration.showNotification(payload.title, payload.options);
      break;
    
    default:
      console.log('Unknown message type:', type);
  }
});

// Error handling
self.addEventListener('error', (event) => {
  console.error('❌ Service worker error:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('❌ Service worker unhandled rejection:', event.reason);
});

console.log('🚀 Service worker loaded successfully');