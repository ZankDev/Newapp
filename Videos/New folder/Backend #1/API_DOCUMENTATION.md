# Close Circle - Full API Documentation

**Base URL:** `https://feisty-playfulness-production.up.railway.app`

**API Version:** 1.0

---

## Table of Contents

1. [Authentication](#authentication)
2. [User Endpoints](#user-endpoints)
3. [Messages](#messages)
4. [Folders](#folders)
5. [Subscription & Plans](#subscription--plans)
6. [Settings](#settings)
7. [Error Responses](#error-responses)

---

## Authentication

### POST /api/auth/login-or-register

Start login or registration flow. Creates OTP session and sends SMS code.

**Authentication:** None required

**Request Body:**
```json
{
  "phoneNumber": "+972501234567",
  "countryCode": "+972",
  "firstName": "Yossi",
  "lastName": "Cohen"
}
```

**cURL Example:**
```bash
curl -X POST https://feisty-playfulness-production.up.railway.app/api/auth/login-or-register \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+972501234567",
    "countryCode": "+972",
    "firstName": "Yossi",
    "lastName": "Cohen"
  }'
```

**Success Response (200):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "phoneNumber": "+972501234567",
    "registrationCompleted": false
  },
  "isNewUser": true,
  "sessionId": "otp_ab12cd34ef56gh78",
  "requiresOtp": true,
  "message": "OTP sent"
}
```

**Error Responses:**
- `400` - Invalid phone number format
- `429` - Too many requests (rate limited)

---

### POST /api/auth/verify-otp

Verify OTP code and receive authentication token.

**Authentication:** None required

**Request Body:**
```json
{
  "phoneNumber": "+972501234567",
  "otpCode": "1234",
  "sessionId": "otp_ab12cd34ef56gh78"
}
```

**cURL Example:**
```bash
curl -X POST https://feisty-playfulness-production.up.railway.app/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+972501234567",
    "otpCode": "1234",
    "sessionId": "otp_ab12cd34ef56gh78"
  }'
```

**Success Response (200):**
```json
{
  "success": true,
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "firstName": "Yossi",
    "lastName": "Cohen",
    "registrationCompleted": true
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiLCJwaG9uZUU2NCI6Iis5NzI1MDEyMzQ1NjciLCJyb2xlIjoiVVNFUiIsImlhdCI6MTcwNDA5NjAwMCwiZXhwIjoxNzA0NzAwODAwfQ.example",
  "subscriptionStatus": "basic",
  "message": "Verified"
}
```

**Error Responses:**
- `400` - Missing required fields
- `401` - Invalid OTP code or expired session
- `403` - Too many attempts (max 5 attempts per session)

---

## User Endpoints

All user endpoints require Bearer token authentication.

**Header:**
```
Authorization: Bearer <token>
```

---

### GET /api/user/me

Get authenticated user's profile (shortcut endpoint).

**Authentication:** Bearer token required

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/user/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "phoneNumber": "0501234567",
    "phoneE164": "+972501234567",
    "countryCode": "+972",
    "firstName": "Yossi",
    "lastName": "Cohen",
    "email": null,
    "isVerified": true,
    "registrationCompleted": true,
    "backupContactName": "Dinah",
    "backupContactPhone": "+972501112233",
    "backupContactCountry": "ישראל",
    "subscriptionPlan": "basic",
    "logoUrl": "https://cdn.example.com/users/uuid/avatar.png",
    "metadata": {}
  }
}
```

---

### GET /api/user/name

Quick endpoint returning only user's first and last name.

**Authentication:** Bearer token required

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/user/name \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "firstName": "Yossi",
  "lastName": "Cohen"
}
```

---

### GET /api/user/logo

Get user's logo/avatar URL.

**Authentication:** Bearer token required

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/user/logo \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "logoUrl": "https://cdn.example.com/users/uuid/avatar.png"
}
```

**Error Response (404):**
```json
{
  "message": "Logo not found"
}
```

---

### GET /api/users/:userId

Get user profile by user ID.

**Authentication:** Bearer token required (users can only access their own profile unless admin)

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/users/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "phoneNumber": "0501234567",
    "phoneE164": "+972501234567",
    "countryCode": "+972",
    "firstName": "Yossi",
    "lastName": "Cohen",
    "email": null,
    "isVerified": true,
    "registrationCompleted": true,
    "backupContactName": "Dinah",
    "backupContactPhone": "+972501112233",
    "backupContactCountry": "ישראל",
    "subscriptionPlan": "basic",
    "logoUrl": "https://cdn.example.com/users/uuid/avatar.png",
    "metadata": {}
  }
}
```

---

### PUT /api/users/:userId

Update user profile.

**Authentication:** Bearer token required

**Request Body:**
```json
{
  "firstName": "Yossi",
  "lastName": "Cohen",
  "backupContactName": "Dinah",
  "backupContactPhone": "+972501112233",
  "backupContactCountry": "ישראל",
  "registrationCompleted": true
}
```

**cURL Example:**
```bash
curl -X PUT https://feisty-playfulness-production.up.railway.app/api/users/550e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Yossi",
    "lastName": "Cohen",
    "backupContactName": "Dinah",
    "backupContactPhone": "+972501112233",
    "backupContactCountry": "ישראל",
    "registrationCompleted": true
  }'
```

**Success Response (200):**
```json
{
  "success": true,
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "phoneNumber": "0501234567",
    "phoneE164": "+972501234567",
    "countryCode": "+972",
    "firstName": "Yossi",
    "lastName": "Cohen",
    "email": null,
    "isVerified": true,
    "registrationCompleted": true,
    "backupContactName": "Dinah",
    "backupContactPhone": "+972501112233",
    "backupContactCountry": "ישראל",
    "subscriptionPlan": "basic",
    "metadata": {}
  }
}
```

---

## Messages

### GET /api/user/messages

Get all user's messages with pagination.

**Authentication:** Bearer token required

**Query Parameters:**
- `limit` (optional): Number of messages per page (default: 50)
- `offset` (optional): Number of messages to skip (default: 0)

**cURL Example:**
```bash
curl -X GET "https://feisty-playfulness-production.up.railway.app/api/user/messages?limit=50&offset=0" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "messages": [
    {
      "id": "660e8400-e29b-41d4-a716-446655440000",
      "title": "Message for mom",
      "type": "video",
      "status": "scheduled",
      "recipient": "Miriam",
      "scheduled_date": "2026-01-01T09:00:00.000Z",
      "folder": "Family",
      "attachments": [
        {
          "id": "770e8400-e29b-41d4-a716-446655440000",
          "url": "https://cdn.example.com/attachments/video.mp4",
          "filename": "video.mp4",
          "contentType": "video/mp4"
        }
      ],
      "created_at": "2025-12-25T10:00:00.000Z"
    }
  ],
  "total": 25
}
```

---

### GET /api/user/messages/:id

Get single message by ID.

**Authentication:** Bearer token required

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/user/messages/660e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "message": {
    "id": "660e8400-e29b-41d4-a716-446655440000",
    "title": "Message for mom",
    "type": "video",
    "status": "scheduled",
    "recipient": "Miriam",
    "scheduled_date": "2026-01-01T09:00:00.000Z",
    "folder": "Family",
    "attachments": [],
    "created_at": "2025-12-25T10:00:00.000Z"
  }
}
```

---

### POST /api/user/messages

Create a new message.

**Authentication:** Bearer token required

**Request Body:**
```json
{
  "type": "video",
  "title": "Message for mom",
  "content": {
    "videoUri": "https://cdn.example.com/videos/video.mp4",
    "duration": 60
  },
  "recipient": "Miriam",
  "scheduledAt": "2026-01-01T09:00:00.000Z",
  "folderName": "Family"
}
```

**cURL Example:**
```bash
curl -X POST https://feisty-playfulness-production.up.railway.app/api/user/messages \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "type": "video",
    "title": "Message for mom",
    "content": {
      "videoUri": "https://cdn.example.com/videos/video.mp4",
      "duration": 60
    },
    "recipient": "Miriam",
    "scheduledAt": "2026-01-01T09:00:00.000Z",
    "folderName": "Family"
  }'
```

**Success Response (200):**
```json
{
  "success": true,
  "message": {
    "id": "660e8400-e29b-41d4-a716-446655440000",
    "title": "Message for mom",
    "type": "video",
    "status": "draft",
    "recipient": "Miriam",
    "scheduled_date": "2026-01-01T09:00:00.000Z",
    "folder": "Family",
    "attachments": [],
    "created_at": "2025-12-25T10:00:00.000Z"
  }
}
```

**Error Response (403):**
```json
{
  "message": "Plan limit exceeded. Your plan allows 1 active messages. Please upgrade your plan or delete existing messages."
}
```

---

### PUT /api/user/messages/:id

Update an existing message.

**Authentication:** Bearer token required

**Request Body:**
```json
{
  "title": "Updated message title",
  "content": {
    "videoUri": "https://cdn.example.com/videos/new-video.mp4",
    "duration": 90
  },
  "recipient": "Miriam",
  "scheduledAt": "2026-01-02T10:00:00.000Z",
  "status": "scheduled"
}
```

**cURL Example:**
```bash
curl -X PUT https://feisty-playfulness-production.up.railway.app/api/user/messages/660e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated message title",
    "status": "scheduled"
  }'
```

**Success Response (200):**
```json
{
  "success": true,
  "message": {
    "id": "660e8400-e29b-41d4-a716-446655440000",
    "title": "Updated message title",
    "type": "video",
    "status": "scheduled",
    "recipient": "Miriam",
    "scheduled_date": "2026-01-02T10:00:00.000Z",
    "folder": "Family",
    "attachments": [],
    "created_at": "2025-12-25T10:00:00.000Z"
  }
}
```

---

### DELETE /api/user/messages/:id

Delete a message.

**Authentication:** Bearer token required

**cURL Example:**
```bash
curl -X DELETE https://feisty-playfulness-production.up.railway.app/api/user/messages/660e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "success": true
}
```

---

### PUT /api/user/messages/:id/move

Move a message to a different folder.

**Authentication:** Bearer token required

**Request Body:**
```json
{
  "folderName": "Work"
}
```

**cURL Example:**
```bash
curl -X PUT https://feisty-playfulness-production.up.railway.app/api/user/messages/660e8400-e29b-41d4-a716-446655440000/move \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "folderName": "Work"
  }'
```

**Success Response (200):**
```json
{
  "success": true
}
```

---

### POST /api/user/messages/:id/attachments

Add an attachment to a message.

**Authentication:** Bearer token required

**Request Body:**
```json
{
  "url": "https://cdn.example.com/attachments/file.pdf",
  "filename": "document.pdf",
  "contentType": "application/pdf",
  "sizeBytes": 1024000
}
```

**cURL Example:**
```bash
curl -X POST https://feisty-playfulness-production.up.railway.app/api/user/messages/660e8400-e29b-41d4-a716-446655440000/attachments \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://cdn.example.com/attachments/file.pdf",
    "filename": "document.pdf",
    "contentType": "application/pdf",
    "sizeBytes": 1024000
  }'
```

**Success Response (200):**
```json
{
  "success": true,
  "attachment": {
    "id": "770e8400-e29b-41d4-a716-446655440000",
    "url": "https://cdn.example.com/attachments/file.pdf",
    "filename": "document.pdf",
    "contentType": "application/pdf"
  }
}
```

---

## Folders

### GET /api/user/folders

Get all user folders.

**Authentication:** Bearer token required

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/user/folders \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "folders": [
    {
      "id": "880e8400-e29b-41d4-a716-446655440000",
      "name": "Family",
      "color": "#A099FF",
      "icon": "family",
      "count": 5,
      "is_default": false
    },
    {
      "id": "990e8400-e29b-41d4-a716-446655440000",
      "name": "Work",
      "color": "#FF6B6B",
      "icon": "briefcase",
      "count": 3,
      "is_default": false
    }
  ]
}
```

---

### POST /api/user/folders

Create a new folder.

**Authentication:** Bearer token required

**Request Body:**
```json
{
  "name": "Personal",
  "color": "#4ECDC4",
  "icon": "user"
}
```

**cURL Example:**
```bash
curl -X POST https://feisty-playfulness-production.up.railway.app/api/user/folders \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Personal",
    "color": "#4ECDC4",
    "icon": "user"
  }'
```

**Success Response (200):**
```json
{
  "folder": {
    "id": "aa0e8400-e29b-41d4-a716-446655440000",
    "name": "Personal",
    "color": "#4ECDC4",
    "icon": "user",
    "count": 0,
    "is_default": false
  }
}
```

**Error Response (400):**
```json
{
  "message": "Folder with this name already exists"
}
```

---

### PUT /api/user/folders/:id

Update a folder.

**Authentication:** Bearer token required

**Request Body:**
```json
{
  "name": "Updated Folder Name",
  "color": "#FF6B6B",
  "icon": "star"
}
```

**cURL Example:**
```bash
curl -X PUT https://feisty-playfulness-production.up.railway.app/api/user/folders/880e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Folder Name",
    "color": "#FF6B6B",
    "icon": "star"
  }'
```

**Success Response (200):**
```json
{
  "folder": {
    "id": "880e8400-e29b-41d4-a716-446655440000",
    "name": "Updated Folder Name",
    "color": "#FF6B6B",
    "icon": "star",
    "count": 5,
    "is_default": false
  }
}
```

---

### DELETE /api/user/folders/:id

Delete a folder. Messages in this folder will be moved to the default folder.

**Authentication:** Bearer token required

**cURL Example:**
```bash
curl -X DELETE https://feisty-playfulness-production.up.railway.app/api/user/folders/880e8400-e29b-41d4-a716-446655440000 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "success": true
}
```

**Error Response (400):**
```json
{
  "message": "Cannot delete default folder"
}
```

---

## Subscription & Plans

### GET /api/plans

Get all available subscription plans (public endpoint).

**Authentication:** None required

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/plans
```

**Success Response (200):**
```json
{
  "plans": [
    {
      "planId": "free",
      "messagesLimit": 0,
      "displayNameHe": "חבילת חינם",
      "priceDisplay": "₪0"
    },
    {
      "planId": "basic",
      "messagesLimit": 1,
      "displayNameHe": "חבילת בסיס",
      "priceDisplay": "₪99"
    },
    {
      "planId": "premium",
      "messagesLimit": 10,
      "displayNameHe": "חבילת פרימיום",
      "priceDisplay": "₪299"
    }
  ]
}
```

---

### GET /api/user/subscription

Get authenticated user's subscription details.

**Authentication:** Bearer token required

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/user/subscription \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "subscriptionPlan": "basic",
  "messagesLimit": 1,
  "expiresAt": null
}
```

---

### PUT /api/user/subscription

Update user subscription.

**Authentication:** Bearer token required

**Request Body:**
```json
{
  "subscriptionPlan": "premium",
  "messagesLimit": 10,
  "subscriptionExpiry": "2026-12-31T23:59:59.000Z"
}
```

**cURL Example:**
```bash
curl -X PUT https://feisty-playfulness-production.up.railway.app/api/user/subscription \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "subscriptionPlan": "premium",
    "messagesLimit": 10
  }'
```

**Success Response (200):**
```json
{
  "success": true,
  "subscription": {
    "subscriptionPlan": "premium",
    "messagesLimit": 10,
    "expiresAt": "2026-12-31T23:59:59.000Z"
  }
}
```

---

## Settings

### GET /api/settings

Get app-wide settings (public endpoint).

**Authentication:** None required

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/settings
```

**Success Response (200):**
```json
{
  "settings": {
    "appName": "Close Circle",
    "logoUrl": "https://cdn.example.com/app/logo.png",
    "defaultFolderColor": "#A099FF"
  }
}
```

---

### GET /api/folder-colors

Get available folder colors.

**Authentication:** Bearer token required

**cURL Example:**
```bash
curl -X GET https://feisty-playfulness-production.up.railway.app/api/folder-colors \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Success Response (200):**
```json
{
  "colors": [
    {
      "name": "Purple",
      "hex": "#A099FF"
    },
    {
      "name": "Red",
      "hex": "#FF6B6B"
    },
    {
      "name": "Blue",
      "hex": "#4ECDC4"
    },
    {
      "name": "Green",
      "hex": "#95E1D3"
    }
  ]
}
```

---

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "message": "Validation error message"
}
```

### 401 Unauthorized
```json
{
  "message": "Unauthorized: Missing token"
}
```
or
```json
{
  "message": "Unauthorized: Invalid or expired token"
}
```

### 403 Forbidden
```json
{
  "message": "Forbidden"
}
```
or
```json
{
  "message": "Plan limit exceeded. Your plan allows 1 active messages. Please upgrade your plan or delete existing messages."
}
```

### 404 Not Found
```json
{
  "message": "Resource not found"
}
```

### 429 Too Many Requests
```json
{
  "message": "Too many requests. Please try again later.",
  "retryAfter": 30
}
```

### 500 Internal Server Error
```json
{
  "message": "Internal server error"
}
```

---

## Complete Workflow Examples

### 1. User Registration & Login Flow

```bash
# Step 1: Request OTP
curl -X POST https://feisty-playfulness-production.up.railway.app/api/auth/login-or-register \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+972501234567",
    "countryCode": "+972",
    "firstName": "Yossi",
    "lastName": "Cohen"
  }'

# Response includes sessionId - use it in next step

# Step 2: Verify OTP (use sessionId from Step 1)
curl -X POST https://feisty-playfulness-production.up.railway.app/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+972501234567",
    "otpCode": "1234",
    "sessionId": "otp_ab12cd34ef56gh78"
  }'

# Response includes JWT token - save it for authenticated requests
```

### 2. Create Message Flow

```bash
# Step 1: Get user subscription to check limits
curl -X GET https://feisty-playfulness-production.up.railway.app/api/user/subscription \
  -H "Authorization: Bearer <your-token>"

# Step 2: Create a message
curl -X POST https://feisty-playfulness-production.up.railway.app/api/user/messages \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "video",
    "title": "Message for mom",
    "content": {
      "videoUri": "https://cdn.example.com/videos/video.mp4",
      "duration": 60
    },
    "recipient": "Miriam",
    "scheduledAt": "2026-01-01T09:00:00.000Z",
    "folderName": "Family"
  }'

# Step 3: Add attachment (optional)
curl -X POST https://feisty-playfulness-production.up.railway.app/api/user/messages/<message-id>/attachments \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://cdn.example.com/attachments/file.pdf",
    "filename": "document.pdf",
    "contentType": "application/pdf",
    "sizeBytes": 1024000
  }'
```

### 3. Folder Management Flow

```bash
# Step 1: Get all folders
curl -X GET https://feisty-playfulness-production.up.railway.app/api/user/folders \
  -H "Authorization: Bearer <your-token>"

# Step 2: Create a new folder
curl -X POST https://feisty-playfulness-production.up.railway.app/api/user/folders \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Work",
    "color": "#FF6B6B",
    "icon": "briefcase"
  }'

# Step 3: Move message to folder
curl -X PUT https://feisty-playfulness-production.up.railway.app/api/user/messages/<message-id>/move \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "folderName": "Work"
  }'
```

---

## Rate Limiting

- **OTP Request:** 1 request per 30 seconds per phone number
- **OTP Verify:** 5 attempts per session
- **Authenticated Endpoints:** 100 requests per minute per IP

---

## Message Types

Supported message types:
- `video` - Video message
- `audio` - Audio message
- `text` - Text message
- `image` - Image message

## Message Status

Possible message statuses:
- `draft` - Message is being created/edited
- `scheduled` - Message is scheduled for future delivery
- `sent` - Message has been sent
- `failed` - Message delivery failed

---

## Notes

- All timestamps are in ISO 8601 format (UTC)
- Phone numbers should be in E.164 format (e.g., +972501234567)
- JWT tokens expire after 7 days (configurable)
- OTP codes expire after 5 minutes
- OTP codes are 4-digit numbers
- File uploads should use presigned URLs (S3 or similar)
- Attachments are referenced by URL, not uploaded directly

---

**Last Updated:** December 2024
**API Version:** 1.0

