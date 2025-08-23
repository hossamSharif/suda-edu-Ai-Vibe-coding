# Notification Icons

This directory contains icons used for push notifications and PWA functionality.

## Required Icons for Push Notifications

### Core PWA Icons
- `icon-192x192.png` - Main app icon (192x192)
- `icon-512x512.png` - High-res app icon (512x512)
- `badge-72x72.png` - Notification badge icon (72x72, monochrome)

### Push Notification Icons
- `exam-submitted.png` - Examination submitted successfully
- `exam-evaluating.png` - Examination under evaluation
- `exam-passed.png` - Examination passed
- `exam-failed.png` - Examination failed
- `certificate-ready.png` - Certificate generated and ready
- `subscription-approved.png` - Subscription approved
- `new-course.png` - New course announcement
- `announcement.png` - General platform announcements
- `reminder.png` - Reminder notifications

### Shortcut Icons
- `courses-shortcut.png` - Courses page shortcut
- `dashboard-shortcut.png` - Dashboard shortcut
- `exam-shortcut.png` - Examinations shortcut

## Icon Guidelines

- **Format**: PNG with transparency
- **Color scheme**: Use platform brand colors (primary blue #3b82f6)
- **Style**: Modern, clean, easily recognizable at small sizes
- **Accessibility**: High contrast for visibility on different backgrounds
- **Consistency**: All icons should follow the same design language

## Creating Icons

You can use tools like:
- Adobe Illustrator/Photoshop
- Figma
- Canva
- Online icon generators
- PWA icon generators

## Implementation Notes

These icons are referenced in:
- `public/manifest.json` - PWA manifest
- `public/sw.js` - Service worker
- `src/lib/push-notifications.ts` - Notification templates
- Push notification payloads

Make sure all icons are optimized for web delivery and properly sized for their intended use case.