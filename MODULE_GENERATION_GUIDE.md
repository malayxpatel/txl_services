# Module Generation Guide

This guide explains how to generate complete backend modules for the ride-hailing admin panel.

## 📋 When You Request a Module

Simply provide the module name from the list, and I will generate:

1. ✅ **Database Schema** - Prisma models with relations, indexes, constraints
2. ✅ **REST API Specification** - Complete endpoint documentation
3. ✅ **Complete Backend Code** - All layers (routes, controllers, services, validators)
4. ✅ **Environment & Setup** - Migration scripts, seed examples
5. ✅ **Test Artifacts** - Postman collection or Jest test examples

## 🔄 Example Module Request

**User Request:**
> "Generate the User Management module"

**I Will Provide:**

### 1️⃣ Database Schema
```prisma
model User {
  // ... complete schema with all fields, relations, indexes
}
```

### 2️⃣ REST API Specification
- `GET /api/v1/users` - List users (paginated, filtered, sorted)
- `GET /api/v1/users/:id` - Get user by ID
- `POST /api/v1/users` - Create user
- `PUT /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Soft delete user
- Each with: method, URL, description, auth requirements, DTOs, output format

### 3️⃣ Complete Backend Code
- ✅ `src/models/` - Prisma schema additions
- ✅ `src/routes/users.routes.js` - All route definitions
- ✅ `src/controllers/user.controller.js` - Request handlers
- ✅ `src/services/user.service.js` - Business logic
- ✅ `src/validators/user.validator.js` - Zod validation schemas
- ✅ All with proper error handling, pagination, filtering

### 4️⃣ Environment & Setup
- Migration SQL or Prisma migration commands
- Seed data examples
- How to wire routes into server.js

### 5️⃣ Test Artifacts
- Postman collection JSON or
- Jest/Supertest test examples

## 📚 Available Modules

Request any of these modules:

1. Authentication ✅ (Already implemented as example)
2. Roles & Permissions
3. Admin Dashboard KPIs
4. Reports & Analytics
5. Driver Live Status
6. Driver Onboarding & Management
7. Driver Document Management
8. Driver Verification Workflow
9. Business Account Verification
10. User Management
11. Pricing & Fare Management
12. Surge & Dynamic Pricing
13. Tour Package Management
14. Trip Management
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

## 🎯 Module Features (Applied to All)

Every generated module will include:

- ✅ **Pagination** - Page, limit, skip
- ✅ **Sorting** - Sort by any field, asc/desc
- ✅ **Filtering** - Status, date ranges, custom filters
- ✅ **Search** - Full-text search on relevant fields
- ✅ **Soft Delete** - Deleted records are marked, not removed
- ✅ **Audit Fields** - createdAt, updatedAt, createdBy, updatedBy
- ✅ **Validation** - Zod schemas for all inputs
- ✅ **Authorization** - Role-based and permission-based access
- ✅ **Error Handling** - Consistent error responses
- ✅ **Logging** - All operations logged
- ✅ **Transaction Support** - Where applicable
- ✅ **Input Sanitization** - XSS prevention

## 🔗 Cross-Module Integration

When modules interact (e.g., Trip Management uses User and Driver):

- ✅ Proper foreign key relationships
- ✅ Cascade delete rules
- ✅ Cross-module service methods
- ✅ Webhooks/events if needed
- ✅ Background jobs (BullMQ) if needed

## 💡 Example Request Format

**Single Module:**
> "Generate module: User Management"

**Multiple Modules:**
> "Generate modules: User Management, Driver Management, Trip Management"

**Module with Specifics:**
> "Generate User Management module with email verification workflow"

## 🚀 Next Steps

The foundation is complete! Now you can:

1. Request any module by name
2. I'll generate complete, production-ready code
3. You wire it into `server.js`
4. Run migrations
5. Test the endpoints

**Ready to generate your first module?** Just tell me which one! 🎉

