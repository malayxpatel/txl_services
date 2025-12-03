# Ride-Hailing Admin Panel Backend

Enterprise-grade backend API for a ride-hailing platform admin panel built with Node.js, Express, PostgreSQL, and Prisma ORM.

## 🏗️ Architecture

This project follows a **layered architecture** pattern:

```
src/
├── config/          # Configuration files (database, env, logger)
├── controllers/     # Request handlers (thin layer)
├── services/        # Business logic layer
├── models/          # Prisma schema (database models)
├── routes/          # API route definitions
├── middlewares/     # Express middlewares (auth, RBAC, error handling)
├── validators/      # Request validation schemas (Zod)
├── utils/           # Utility functions (pagination, response formatter, etc.)
└── database/        # Migrations and seed scripts
```

## ✨ Features

- ✅ **JWT Authentication** with refresh tokens
- ✅ **Role-Based Access Control (RBAC)** with fine-grained permissions
- ✅ **Request Validation** using Zod
- ✅ **Input Sanitization** to prevent XSS attacks
- ✅ **Rate Limiting** to prevent abuse
- ✅ **Security Headers** (Helmet)
- ✅ **CORS** configuration
- ✅ **Audit Logging** for all CRUD operations
- ✅ **Error Handling** with centralized error handler
- ✅ **Logging** with Winston (console + file rotation)
- ✅ **Soft Delete** support
- ✅ **Pagination, Sorting, Filtering** utilities
- ✅ **Transaction Support** for complex operations
- ✅ **SQL Injection Protection** (Prisma ORM)

## 📋 Prerequisites

- Node.js >= 18.x
- PostgreSQL >= 14.x
- npm or yarn

## 🚀 Installation

1. **Clone the repository** (or create from template)

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and configure:
   - Database connection string
   - JWT secrets
   - Email/SMS credentials
   - Other required settings

4. **Set up the database**:
   ```bash
   # Generate Prisma Client
   npm run prisma:generate
   
   # Run migrations
   npm run prisma:migrate
   
   # Seed initial data (creates super admin)
   npm run prisma:seed
   ```

5. **Start the development server**:
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3000`

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication Endpoints

#### Register
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890",
  "role": "USER"
}
```

#### Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

Response:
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
      "accessToken": "jwt-token",
      "refreshToken": "refresh-token"
    }
  }
}
```

#### Refresh Token
```http
POST /api/v1/auth/refresh-token
Content-Type: application/json

{
  "refreshToken": "refresh-token"
}
```

#### Get Profile
```http
GET /api/v1/auth/profile
Authorization: Bearer {accessToken}
```

#### Logout
```http
POST /api/v1/auth/logout
Authorization: Bearer {accessToken}
```

### User Management Module

Comprehensive CRUD for riders with pagination, filtering, soft delete, profile management, addresses, and trip history.

Key endpoints:

- `GET /api/v1/users` — list users with pagination, filtering, search
- `GET /api/v1/users/:id` — fetch detailed profile (includes addresses & preferences)
- `POST /api/v1/users` — admin-created users with optional profile/preferences
- `PUT /api/v1/users/:id` — update user core + nested resources
- `PATCH /api/v1/users/:id/status` — activate/suspend/verify
- `DELETE /api/v1/users/:id` — soft delete with audit trail
- `POST /api/v1/users/:id/restore` — restore soft-deleted accounts
- `GET /api/v1/users/:id/trips` — inspect user trip history

🔐 Protected by RBAC: requires `SUPER_ADMIN | ADMIN | MANAGER` plus granular `users.*` permissions (and `trips.read` for trip history).

### Roles & Permissions Module

Full RBAC control plane with hierarchical roles, role-permission matrices, and user-role assignments.

Key endpoints:

- `GET /api/v1/roles` — paginate/search roles with assigned users & permissions
- `POST /api/v1/roles` — create roles (priority, default flag, permission list)
- `GET /api/v1/roles/:id` — role details (users + permissions)
- `PUT /api/v1/roles/:id` — update metadata & permissions in one call
- `DELETE /api/v1/roles/:id` — soft delete role
- `POST /api/v1/roles/:id/assign` / `DELETE /api/v1/roles/:id/assign/:userId` — user-role mapping
- `GET /api/v1/roles/users/:userId` — inspect user’s role stack
- `GET|POST|PUT|DELETE /api/v1/roles/permissions` — manage permission catalog

🔐 Only `SUPER_ADMIN` with `roles.*` / `permissions.*` scopes can manage RBAC. Runtime checks now merge direct assignments + role-derived permissions.

### Admin Dashboard KPIs Module

Real-time executive dashboard metrics plus historical snapshots for reporting.

Key endpoints:

- `GET /api/v1/dashboard/kpis?range=7d` — live aggregation of trips, revenue, cancellations, surge %, ratings, support tickets, etc., with per-status trend data
- `GET /api/v1/dashboard/kpis/snapshots` — paginated list of cached KPI snapshots
- `POST /api/v1/dashboard/kpis/snapshots` — capture the current KPI state with a label/range (stores in `admin_kpi_snapshots`)

🔐 Requires `SUPER_ADMIN | ADMIN | MANAGER` roles with `dashboard.read` (and `dashboard.create` to persist snapshots).

### Driver Onboarding & Management Module

End-to-end tooling for recruiting, vetting, and operating drivers.

Key endpoints:

- `GET /api/v1/drivers` — list & filter drivers by status, availability, search
- `GET /api/v1/drivers/:id` — full driver profile with user record, documents, vehicle, payouts, shifts
- `POST /api/v1/drivers` — onboarding wizard (link existing `userId` or create new driver user + vehicle + docs)
- `PUT /api/v1/drivers/:id` — update license info, vehicle assignment, compliance metadata
- `PATCH /api/v1/drivers/:id/status` — toggle ACTIVE/SUSPENDED/AWAY, propagating audit logs
- `PATCH /api/v1/drivers/:id/location` — push live GPS coords for ops dashboards
- `POST|PATCH|DELETE /api/v1/drivers/:id/documents` — manage KYC / insurance / vehicle docs
- `GET|POST /api/v1/drivers/:id/payouts` — manual payout scheduling, references, and statuses
- `GET /api/v1/drivers/:id/shifts` + `/start` + `/:shiftId/end` — lightweight shift lifecycle
- `GET /api/v1/drivers/:id/trips` — driver trip history with payments data

🔐 Requires `SUPER_ADMIN | ADMIN | MANAGER` plus `drivers.create/read/update` and `trips.read` for history views.

### Trip Management Module

Dispatch and operations control plane for every ride lifecycle.

Key endpoints:

- `GET /api/v1/trips` — advanced filtering (status/user/driver/type/dates/search) with pagination/sorting
- `GET /api/v1/trips/:id` — full trip with user, driver, payments, events, live breadcrumbs
- `POST /api/v1/trips` — create manual bookings (support, concierge, corporate)
- `PATCH /api/v1/trips/:id/assign-driver` — force-assign a driver (auto status → ACCEPTED)
- `PATCH /api/v1/trips/:id/status` — transition through IN_PROGRESS/COMPLETED with automatic timestamps
- `PATCH /api/v1/trips/:id/cancel` — cancel with source + reason (+ event log)
- `POST|GET /api/v1/trips/:id/events` — append timeline events (ETA updates, contact attempts, issues)
- `POST|GET /api/v1/trips/:id/waypoints` — store GPS breadcrumbs for investigations/compliance

🔐 Requires `SUPER_ADMIN | ADMIN | MANAGER | SUPPORT` plus `trips.create/read/update` permissions.

## 🔐 Default Credentials

After running the seed script:
- **Email**: `admin@ridehailing.com`
- **Password**: `Admin@123`

⚠️ **Important**: Change the default password immediately after first login!

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm test -- --coverage
```

## 📦 Available Modules

The backend is designed to support the following modules (generate as needed):

1. ✅ Authentication
2. ✅ Roles & Permissions
3. ✅ Admin Dashboard KPIs
4. Reports & Analytics
5. Driver Live Status
6. ✅ Driver Onboarding & Management
7. Driver Document Management
8. Driver Verification Workflow
9. Business Account Verification
10. ✅ User Management
11. Pricing & Fare Management
12. Surge & Dynamic Pricing
13. Tour Package Management
14. ✅ Trip Management
15. Disputes & Evidence Review
16. Payments & Financials
17. Notifications (Email/SMS/Push)
18. API Keys & Webhook Management
19. Admin Audit Logs
20. User Data Export & Erasure (Compliance)
21. Backups & Restore
22. System Health & Alerts
23. Settings (Profile, Feature Toggles, Maintenance)
24. QR Code Scanner Tracking
25. Legal & Policies Management

## 🏭 Production Deployment

1. **Set environment variables** in your production environment
2. **Run migrations**:
   ```bash
   npm run prisma:migrate:prod
   ```
3. **Start the server**:
   ```bash
   npm start
   ```

### Recommended Production Setup

- Use PM2 or similar process manager
- Set up reverse proxy (Nginx)
- Enable SSL/TLS
- Configure proper CORS origins
- Set up log rotation
- Configure database connection pooling
- Enable Redis for caching and rate limiting
- Set up monitoring and alerting

## 📝 Scripts

- `npm run dev` - Start development server with hot reload
- `npm start` - Start production server
- `npm run prisma:generate` - Generate Prisma Client
- `npm run prisma:migrate` - Run database migrations (development)
- `npm run prisma:migrate:prod` - Run database migrations (production)
- `npm run prisma:studio` - Open Prisma Studio (database GUI)
- `npm run prisma:seed` - Seed database with initial data
- `npm test` - Run tests
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors

## 🔧 Configuration

### Environment Variables

See `.env.example` for all available environment variables.

Key variables:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT access tokens
- `JWT_REFRESH_SECRET` - Secret for JWT refresh tokens
- `NODE_ENV` - Environment (development/production)

## 📖 Code Structure Guidelines

### Creating a New Module

1. **Database Schema**: Add models to `prisma/schema.prisma`
2. **Run Migration**: `npm run prisma:migrate`
3. **Create Validator**: `src/validators/{module}.validator.js`
4. **Create Service**: `src/services/{module}.service.js`
5. **Create Controller**: `src/controllers/{module}.controller.js`
6. **Create Routes**: `src/routes/{module}.routes.js`
7. **Wire Routes**: Add to `src/server.js`

### Example Module Structure

```javascript
// routes/user.routes.js
router.get('/', authenticate, requireRole('ADMIN'), userController.getAll);
router.get('/:id', authenticate, requirePermission('users', 'read'), userController.getById);

// controllers/user.controller.js
getAll = asyncHandler(async (req, res) => {
  const users = await userService.getAll(req.query);
  return responseFormatter.paginated(res, users.data, users.pagination);
});

// services/user.service.js
async getAll(query) {
  const { page, limit, skip } = parsePaginationParams(query);
  const where = buildWhereClause(query, { searchableFields: ['email', 'firstName', 'lastName'] });
  // ... implementation
}
```

## 🛡️ Security Best Practices

- ✅ All passwords are hashed using bcrypt
- ✅ JWT tokens with short expiration times
- ✅ Refresh token rotation
- ✅ Rate limiting on all endpoints
- ✅ Input validation and sanitization
- ✅ SQL injection protection (Prisma)
- ✅ XSS protection
- ✅ CORS configuration
- ✅ Security headers (Helmet)
- ✅ Audit logging for all operations

## 📄 License

ISC

## 🤝 Contributing

1. Follow the existing code structure
2. Write tests for new features
3. Update documentation
4. Follow ESLint rules

## 📞 Support

For questions or issues, please create an issue in the repository.

---

**Built with ❤️ for enterprise ride-hailing platforms**

