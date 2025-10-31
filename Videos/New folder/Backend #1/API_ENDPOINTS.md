# API Endpoints Documentation

## Base URL
- Development: `http://localhost:3000`
- Production: `https://your-domain.com`

---

## Authentication APIs

### 1. Request OTP Code
**POST** `/api/auth/otp/request`

Request a 4-digit OTP code via WhatsApp.

**Request Body:**
```json
{
  "phoneNumber": "0501234567",
  "countryCode": "+972" // Optional, defaults to "+972"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP code sent successfully",
  "sessionId": "otp_abc123...",
  "expiresAt": "2024-01-01T12:05:00.000Z"
}
```

---

### 2. Verify OTP Code
**PUT** `/api/auth/otp/verify`

Verify OTP code and login/register user.

**Request Body:**
```json
{
  "phoneNumber": "0501234567",
  "otpCode": "1234",
  "sessionId": "otp_abc123..."
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP verified successfully",
  "user": {
    "id": "uuid",
    "phoneNumber": "0501234567",
    "phoneE164": "+972501234567",
    "isVerified": true,
    "registrationCompleted": false,
    "role": "USER"
  },
  "isNewUser": false
}
```

---

### 3. Register User (Legacy)
**POST** `/api/auth/register`

Register a new user with email/phone and password.

**Request Body:**
```json
{
  "email": "user@example.com", // Optional
  "phone": "0501234567", // Optional
  "password": "password123",
  "firstName": "John", // Optional
  "lastName": "Doe" // Optional
}
```

**Note:** Either email or phone must be provided.

**Response:**
```json
{
  "message": "User registered successfully",
  "user": { ... }
}
```

---

### 4. Login (Legacy)
**POST** `/api/auth/login`

Login with email/phone and password.

**Request Body:**
```json
{
  "email": "user@example.com", // Optional
  "phone": "0501234567", // Optional
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": { ... }
}
```

---

### 5. Logout
**POST** `/api/auth/logout`

**Authentication:** Required

**Response:**
```json
{
  "message": "Logout successful"
}
```

---

### 6. Get Current User
**GET** `/api/auth/me`

**Authentication:** Required

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "phoneNumber": "0501234567",
    "phoneE164": "+972501234567",
    "firstName": "John",
    "lastName": "Doe",
    "role": "USER",
    "isVerified": true,
    "registrationCompleted": false
  }
}
```

---

## User Management APIs (Admin Only)

### 7. Get All Users
**GET** `/api/users?page=1&limit=10`

**Authentication:** Required (Admin)

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)

**Response:**
```json
{
  "users": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

---

### 8. Get User by ID
**GET** `/api/users/:id`

**Authentication:** Required (Admin)

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "phoneNumber": "0501234567",
    ...
  }
}
```

---

### 9. Update User
**PUT** `/api/users/:id`

**Authentication:** Required (Admin)

**Request Body:**
```json
{
  "email": "newemail@example.com",
  "firstName": "Jane",
  "lastName": "Smith",
  "role": "ADMIN",
  "isVerified": true
}
```

**Response:**
```json
{
  "message": "User updated successfully",
  "user": { ... }
}
```

---

### 10. Delete User
**DELETE** `/api/users/:id`

**Authentication:** Required (Admin)

**Response:**
```json
{
  "message": "User deleted successfully"
}
```

---

## Dashboard Routes (Admin Only)

### 11. Main Dashboard
**GET** `/dashboard`

**Authentication:** Required (Admin)

Renders the main admin dashboard with statistics.

---

### 12. Users Page
**GET** `/dashboard/users?page=1`

**Authentication:** Required (Admin)

Renders the users management page.

---

### 13. API Logs Page
**GET** `/dashboard/api-logs?page=1`

**Authentication:** Required (Admin)

Renders the API logs page.

---

### 14. Payments Page
**GET** `/dashboard/payments?page=1`

**Authentication:** Required (Admin)

Renders the payments page.

---

### 15. API Reference Page
**GET** `/dashboard/api-reference`

**Authentication:** Required (Admin)

Renders the API reference documentation page.

---

## Error Responses

### Validation Error (400)
```json
{
  "error": "Validation error",
  "details": [
    {
      "path": ["phoneNumber"],
      "message": "Phone number must be at least 10 digits"
    }
  ]
}
```

### Unauthorized (401)
```json
{
  "error": "Unauthorized"
}
```

### Forbidden (403)
```json
{
  "error": "Forbidden: Admin access required"
}
```

### Internal Server Error (500)
```json
{
  "error": "Internal server error",
  "message": "Error details (development only)"
}
```

---

## Features

✅ **OTP Authentication** - WhatsApp-based OTP verification
✅ **Session Management** - Express sessions with secure cookies
✅ **API Logging** - All API requests logged to database
✅ **Error Handling** - Comprehensive error handling with Zod validation
✅ **Database Connection** - MySQL via Prisma ORM
✅ **Type Safety** - Full TypeScript support
✅ **Admin Dashboard** - Server-rendered EJS views with RTL support

---

## Database Schema

All data is stored in MySQL database with the following main tables:
- `users` - User accounts
- `otp_sessions` - OTP verification sessions
- `api_logs` - API request logs
- `payments` - Payment transactions
- `messages` - Message records
- `folders` - User folders
- `attachments` - File attachments
- `plans` - Subscription plans
- `subscriptions` - User subscriptions
- `sessions` - Auth tokens
- `app_settings` - App configuration
- `folder_colors` - Folder color definitions

---

## Notes

- All timestamps are in UTC
- All IDs are UUIDs (CHAR(36))
- Phone numbers are normalized to E.164 format
- OTP codes expire after 5 minutes
- Maximum 5 OTP verification attempts per session
- API logging is non-blocking and doesn't affect API performance

