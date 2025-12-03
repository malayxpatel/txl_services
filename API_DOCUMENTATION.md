# API Documentation

Complete API documentation for the Ride-Hailing Admin Panel Backend.

## Base Information

- **Base URL**: `http://localhost:3000/api/v1`
- **API Version**: v1
- **Content-Type**: `application/json`

## Authentication

Most endpoints require authentication using JWT Bearer tokens.

**Header Format:**
```
Authorization: Bearer {accessToken}
```

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Success message",
  "data": { /* response data */ },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "errors": [ /* validation errors if any */ ],
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Paginated Response
```json
{
  "success": true,
  "message": "Success message",
  "data": [ /* array of items */ ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10,
    "hasNext": true,
    "hasPrev": false
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Common Query Parameters

### Pagination
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10, max: 100)

### Sorting
- `sortBy` (string): Field to sort by (default: createdAt)
- `sortOrder` (string): Sort order - `asc` or `desc` (default: desc)

### Filtering
- `status` (string): Filter by status
- `startDate` (ISO date): Filter from date
- `endDate` (ISO date): Filter to date
- `search` (string): Search term (searches across configured fields)

## Authentication Endpoints

### Register User

**Endpoint:** `POST /auth/register`

**Description:** Register a new user account

**Auth Required:** No

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890",
  "role": "USER"
}
```

**Validation Rules:**
- Email must be valid email format
- Password must be at least 8 characters
- Password must contain uppercase, lowercase, number, and special character
- First name and last name are required (max 100 chars)

**Response:** 201 Created
```json
{
  "success": true,
  "message": "User registered successfully. Please verify your email.",
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "USER",
    "status": "PENDING_VERIFICATION",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Login

**Endpoint:** `POST /auth/login`

**Description:** Authenticate user and receive access/refresh tokens

**Auth Required:** No

**Rate Limit:** 5 requests per 15 minutes

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response:** 200 OK
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "USER"
    },
    "tokens": {
      "accessToken": "jwt-access-token",
      "refreshToken": "jwt-refresh-token"
    }
  }
}
```

---

### Get Profile

**Endpoint:** `GET /auth/profile`

**Description:** Get current authenticated user's profile

**Auth Required:** Yes

**Response:** 200 OK
```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "USER",
    "status": "ACTIVE"
  }
}
```

---

### Refresh Access Token

**Endpoint:** `POST /auth/refresh-token`

**Description:** Get a new access token using refresh token

**Auth Required:** No (but requires valid refresh token)

**Request Body:**
```json
{
  "refreshToken": "jwt-refresh-token"
}
```

**Response:** 200 OK
```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "new-jwt-access-token"
  }
}
```

---

### Change Password

**Endpoint:** `POST /auth/change-password`

**Description:** Change user password

**Auth Required:** Yes

**Request Body:**
```json
{
  "currentPassword": "CurrentPass123!",
  "newPassword": "NewSecurePass123!"
}
```

**Validation Rules:**
- Current password must be correct
- New password must follow same rules as registration

**Response:** 200 OK
```json
{
  "success": true,
  "message": "Password changed successfully",
  "data": null
}
```

---

### Logout

**Endpoint:** `POST /auth/logout`

**Description:** Logout user and invalidate refresh token

**Auth Required:** Yes

**Response:** 200 OK
```json
{
  "success": true,
  "message": "Logged out successfully",
  "data": null
}
```

## User Management

### List Users

- **Method:** GET  
- **URL:** `/users`  
- **Description:** Paginated list of riders/admins with filtering & search  
- **Auth:** Yes — Roles `SUPER_ADMIN|ADMIN|MANAGER` + `users.read` permission  
- **Query Params:** `page`, `limit`, `sortBy`, `sortOrder`, `role`, `status`, `search`, `startDate`, `endDate`, `includeDeleted`  
- **Response:** Paginated list with profile & addresses

### Get User By ID

- **Method:** GET  
- **URL:** `/users/:id`  
- **Description:** Detailed user profile (includes addresses, preferences)  
- **Auth:** Yes — `users.read`  
- **Response:** User object

### Create User

- **Method:** POST  
- **URL:** `/users`  
- **Description:** Admin creates a new rider/admin  
- **Auth:** Yes — `users.create`  
- **Body DTO:**  
  ```json
  {
    "email": "jane@example.com",
    "password": "SecurePass123!",
    "firstName": "Jane",
    "lastName": "Doe",
    "phone": "+15555555555",
    "role": "USER",
    "status": "PENDING_VERIFICATION",
    "profile": {
      "preferredLanguage": "en",
      "marketingOptIn": true
    },
    "addresses": [
      {
        "label": "Home",
        "addressLine1": "1 Infinite Loop",
        "city": "Cupertino",
        "country": "USA",
        "postalCode": "95014",
        "isPrimary": true
      }
    ],
    "preference": {
      "preferredPayment": "CARD"
    }
  }
  ```  
- **Response:** 201 Created with user payload

### Update User

- **Method:** PUT  
- **URL:** `/users/:id`  
- **Description:** Update user core data, profile, addresses, preferences  
- **Auth:** Yes — `users.update`  
- **Body:** Same shape as create (all optional)

### Update User Status

- **Method:** PATCH  
- **URL:** `/users/:id/status`  
- **Description:** Activate/suspend user with optional reason  
- **Auth:** Yes — `users.update`  
- **Body:** `{ "status": "SUSPENDED", "reason": "Chargeback" }`

### Soft Delete User

- **Method:** DELETE  
- **URL:** `/users/:id`  
- **Description:** Soft delete rider/admin (retains audit log)  
- **Auth:** Yes — `users.delete`

### Restore User

- **Method:** POST  
- **URL:** `/users/:id/restore`  
- **Description:** Restore a soft-deleted user  
- **Auth:** Yes — `users.update`

### User Trip History

- **Method:** GET  
- **URL:** `/users/:id/trips`  
- **Description:** Paginated trip history for a user (admin insight)  
- **Auth:** Yes — `trips.read`

## Admin Dashboard KPIs

### Get Realtime KPIs

- **Method:** GET  
- **URL:** `/dashboard/kpis`  
- **Query:** `range=24h|7d|30d|90d|custom`, `startDate`, `endDate`  
- **Description:** Returns aggregate metrics (trips, revenue, cancellation rate, surge %, ratings, support tickets) and status breakdown for the specified range  
- **Auth:** `SUPER_ADMIN|ADMIN|MANAGER` + `dashboard.read`

### List KPI Snapshots

- **Method:** GET  
- **URL:** `/dashboard/kpis/snapshots`  
- **Query:** `page`, `limit`  
- **Description:** Paginated list from `admin_kpi_snapshots` table  
- **Auth:** `dashboard.read`

### Create KPI Snapshot

- **Method:** POST  
- **URL:** `/dashboard/kpis/snapshots`  
- **Description:** Captures the current KPI values and persists them with a label  
- **Auth:** `dashboard.create`  
- **Body:**  
  ```json
  {
    "label": "Week 42 Review",
    "range": "7d",
    "metadata": {
      "notes": "Pre-launch surge campaign"
    }
  }
  ```

## Driver Management

### List Drivers

- **Method:** GET  
- **URL:** `/drivers`  
- **Description:** Paginated & filterable list of drivers with documents + vehicle snapshot  
- **Auth:** `SUPER_ADMIN|ADMIN|MANAGER` + `drivers.read`

### Create Driver

- **Method:** POST  
- **URL:** `/drivers`  
- **Description:** Onboard a driver using an existing `userId` or a nested `user` payload  
- **Auth:** `drivers.create`  
- **Body:**
  ```json
  {
    "userId": null,
    "user": {
      "email": "driver@example.com",
      "password": "Driver@123",
      "firstName": "Jane",
      "lastName": "Smith",
      "phone": "+15555551234"
    },
    "licenseNumber": "DL-12345",
    "licenseExpiry": "2025-12-31T00:00:00.000Z",
    "vehicleType": "SUV",
    "vehicleNumber": "XYZ987",
    "vehicle": {
      "make": "Tesla",
      "model": "Model Y",
      "year": 2023,
      "licensePlate": "XYZ987"
    },
    "documents": [
      {
        "documentType": "Insurance",
        "documentUrl": "https://cdn.example.com/docs/insurance.pdf",
        "expiryDate": "2024-12-31T00:00:00.000Z"
      }
    ]
  }
  ```

### Update Driver

- **Method:** PUT `/drivers/:id`  
- **Auth:** `drivers.update`  
- **Description:** Update license meta, vehicle assignment (`vehicleId` or new `vehicle` payload)

### Update Driver Status

- **Method:** PATCH `/drivers/:id/status`  
- **Body:** `{ "status": "SUSPENDED", "reason": "Compliance hold" }`

### Update Driver Location

- **Method:** PATCH `/drivers/:id/location`  
- **Body:** `{ "latitude": 37.78, "longitude": -122.41 }`

### Manage Documents

- **POST** `/drivers/:id/documents`  
- **PATCH** `/drivers/:id/documents/:documentId`  
- **DELETE** `/drivers/:id/documents/:documentId`

### Payouts

- **GET** `/drivers/:id/payouts` (paginated)  
- **POST** `/drivers/:id/payouts`
  ```json
  { "amount": 150.75, "currency": "USD", "payoutMethod": "BANK_TRANSFER", "reference": "PAY-123" }
  ```

### Shifts

- **GET** `/drivers/:id/shifts`  
- **POST** `/drivers/:id/shifts/start`  
- **POST** `/drivers/:id/shifts/:shiftId/end`

### Driver Trips

- **GET** `/drivers/:id/trips` (requires `trips.read`)

## Trip Management

### List Trips

- **Method:** GET `/trips`  
- **Description:** Paginated trips filtered by status, userId, driverId, tripType, date range  
- **Auth:** `trips.read`

### Create Trip

- **Method:** POST `/trips`  
- **Description:** Manually create a booking (support/concierge flows)  
- **Auth:** `trips.create`  
- **Body:**
  ```json
  {
    "userId": "uuid",
    "driverId": "uuid (optional)",
    "pickup": { "address": "123 Market St", "latitude": 37.78, "longitude": -122.41 },
    "dropoff": { "address": "1 Ferry Building", "latitude": 37.795, "longitude": -122.393 },
    "distance": 5.4,
    "duration": 900,
    "fare": 18.75,
    "tripType": "STANDARD",
    "surgeMultiplier": 1.2,
    "notes": "VIP guest"
  }
  ```

### Assign Driver

- **Method:** PATCH `/trips/:id/assign-driver`  
- **Body:** `{ "driverId": "uuid" }`

### Update Trip Status

- **Method:** PATCH `/trips/:id/status`  
- **Body:** `{ "status": "IN_PROGRESS", "note": "Passenger picked up" }`

### Cancel Trip

- **Method:** PATCH `/trips/:id/cancel`  
- **Body:** `{ "reason": "No show", "source": "DRIVER" }`

### Trip Events

- **POST** `/trips/:id/events` — append timeline event  
- **GET** `/trips/:id/events` — list chronological events

### Trip Waypoints

- **POST** `/trips/:id/waypoints` — add GPS breadcrumb (auto sequence)  
- **GET** `/trips/:id/waypoints` — ordered coordinates for audits

## Error Codes

| Status Code | Description |
|------------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation errors) |
| 401 | Unauthorized (authentication required) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not Found |
| 409 | Conflict (resource already exists) |
| 429 | Too Many Requests (rate limit exceeded) |
| 500 | Internal Server Error |

## Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- **Authentication**: 5 requests per 15 minutes per IP
- **Password Reset**: 3 requests per hour per IP

Rate limit headers are included in responses:
- `X-RateLimit-Limit`: Maximum number of requests
- `X-RateLimit-Remaining`: Remaining requests in current window
- `X-RateLimit-Reset`: Time when rate limit resets

## Permissions & Roles

### Roles
- `SUPER_ADMIN`: Full access to everything
- `ADMIN`: Administrative access
- `MANAGER`: Management-level access
- `SUPPORT`: Support team access
- `DRIVER`: Driver access
- `USER`: Regular user access

### Permission Format
Permissions are defined as: `{resource}.{action}`

Examples:
- `users.create` - Create users
- `users.read` - Read users
- `users.update` - Update users
- `users.delete` - Delete users
- `drivers.read` - Read drivers
- `trips.read` - Read trips

## Webhooks & Events

(To be implemented based on module requirements)

## Versioning

API version is included in the URL path: `/api/v1/`

When breaking changes are introduced, a new version will be created: `/api/v2/`

## Support

For API support, please refer to the main README.md or create an issue.

---

**Last Updated:** 2024-01-01

