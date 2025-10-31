# API Implementation Checklist - Complete

## ✅ Authentication / Validate user

- [x] **POST /api/auth/login-or-register** - Creates OTP session and sends SMS
- [x] **POST /api/auth/verify-otp** - Verifies OTP and returns JWT token + user

## ✅ User endpoints

- [x] **GET /api/users/:userId** - Get user profile (with logoUrl from metadata)
- [x] **GET /api/user/me** - Get authenticated user's profile (shortcut) ✨ NEW
- [x] **GET /api/user/name** - Quick endpoint returning only user name ✨ NEW
- [x] **GET /api/user/logo** - Return user's logo/avatar URL (or 404) ✨ NEW
- [x] **PUT /api/users/:userId** - Update profile fields

## ✅ Subscription & Plans

- [x] **GET /api/plans** - Return plans catalog (public)
- [x] **GET /api/user/subscription** - Get authenticated user's subscription
- [x] **PUT /api/user/subscription** - Update user subscription
- [x] **POST /api/users/grant-subscription** - Grant subscription (admin)

## ✅ Messages

- [x] **GET /api/user/messages** - List messages with pagination (?limit=50&offset=0) ✨ UPDATED
- [x] **GET /api/user/messages/:id** - Get single message by id
- [x] **POST /api/user/messages** - Create message (validates plan limit)
- [x] **PUT /api/user/messages/:id** - Update message
- [x] **DELETE /api/user/messages/:id** - Delete message
- [x] **PUT /api/user/messages/:id/move** - Move message to folder
- [x] **POST /api/user/messages/:id/attachments** - Add attachment to message

## ✅ Folders

- [x] **GET /api/user/folders** - Get all user folders
- [x] **POST /api/user/folders** - Create folder (enforces unique names)
- [x] **PUT /api/user/folders/:id** - Update folder
- [x] **DELETE /api/user/folders/:id** - Delete folder (reassigns messages to default)

## ✅ Settings & App assets

- [x] **GET /api/settings** - App-wide settings (public)
- [x] **GET /api/folder-colors** - Get folder colors (auth required)

## Implementation Notes

### Rate Limiting
- OTP endpoints: 1 request per 30 seconds per phone
- OTP verify: 5 attempts per session
- Authenticated endpoints: 100 requests per minute per IP

### Security
- JWT authentication with Bearer tokens
- Timing-safe OTP verification
- Plan limit validation for messages
- User can only access their own resources (unless admin)

### Pagination
- Messages endpoint supports `?limit=50&offset=0`
- Returns `total` count for pagination UI

### Logo/Avatar
- Stored in `user.metadata.logoUrl` (JSON field)
- Available in all user profile endpoints
- Separate `/api/user/logo` endpoint for quick access

### Database Schema
- Users: id, phoneNumber, phoneE164, firstName, lastName, email, isVerified, registrationCompleted, backupContact*, subscriptionPlan, metadata (JSON)
- OTP Sessions: sessionId, phoneNumber, otpCodeHash, expiresAt, attempts, consumed
- Messages: id, userId, type, title, content (JSON), recipient, scheduledAt, status, folderId, attachmentsCount
- Attachments: id, messageId, url, filename, contentType, sizeBytes
- Folders: id, userId, name, color, icon, isDefault
- Subscriptions: id, userId, planId, active, startedAt, expiresAt

## All APIs Ready! 🎉

