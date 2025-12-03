# Project Structure

Complete file structure of the Ride-Hailing Admin Backend.

```
ride-hailing-admin-backend/
│
├── src/
│   ├── config/
│   │   ├── database.js          # Prisma client configuration
│   │   ├── env.js               # Environment variables loader
│   │   └── logger.js            # Winston logger setup
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   ├── driver.controller.js
│   │   ├── trip.controller.js
│   │   ├── role.controller.js
│   │   └── dashboard.controller.js
│   │
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── driver.service.js
│   │   ├── trip.service.js
│   │   ├── role.service.js
│   │   ├── permission.service.js
│   │   └── dashboard.service.js
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── driver.routes.js
│   │   ├── trip.routes.js
│   │   ├── roles.routes.js
│   │   └── dashboard.routes.js
│   │
│   ├── middlewares/
│   │   ├── auth.js              # JWT authentication middleware
│   │   ├── rbac.js              # Role-based access control
│   │   ├── errorHandler.js      # Global error handler
│   │   ├── security.js          # Security middlewares (helmet, CORS, rate limit)
│   │   └── audit.js             # Audit logging middleware
│   │
│   ├── validators/
│   │   ├── auth.validator.js
│   │   ├── user.validator.js
│   │   ├── driver.validator.js
│   │   ├── trip.validator.js
│   │   ├── role.validator.js
│   │   └── dashboard.validator.js
│   │
│   ├── utils/
│   │   ├── responseFormatter.js # Standardized API responses
│   │   ├── pagination.js        # Pagination utilities
│   │   ├── errors.js            # Custom error classes
│   │   ├── sanitize.js          # Input sanitization
│   │   └── jwt.js               # JWT token utilities
│   │
│   ├── database/
│   │   └── seeds/
│   │       └── index.js         # Database seed script (super admin + sample riders/drivers/trips)
│   │
│   └── server.js                # Main Express application
│
├── prisma/
│   └── schema.prisma            # Database schema (Prisma)
│
├── postman/
│   └── Auth.postman_collection.json  # Postman collection for auth
│
├── .env.example                 # Environment variables template
├── .eslintrc.js                 # ESLint configuration
├── .gitignore                   # Git ignore rules
├── package.json                 # Dependencies and scripts
├── README.md                    # Main documentation
├── QUICK_START.md              # Quick setup guide
├── API_DOCUMENTATION.md        # Complete API documentation
├── MODULE_GENERATION_GUIDE.md  # Guide for generating modules
└── PROJECT_STRUCTURE.md        # This file

```

## Directory Breakdown

### `/src/config`
Configuration files for database, environment variables, and logging.

### `/src/controllers`
Request handlers. Controllers are thin layers that call services and format responses.

### `/src/services`
Business logic layer. All complex operations, database queries, and business rules live here.

### `/src/routes`
API route definitions. Maps HTTP endpoints to controller methods.

### `/src/middlewares`
Express middlewares:
- **auth.js**: JWT authentication
- **rbac.js**: Role and permission checks
- **errorHandler.js**: Global error handling
- **security.js**: Security headers, CORS, rate limiting
- **audit.js**: Audit logging

### `/src/validators`
Request validation using Zod. Ensures all inputs are valid before processing.

### `/src/utils`
Reusable utility functions:
- Response formatting
- Pagination logic
- Custom error classes
- Input sanitization
- JWT token generation

### `/src/database/seeds`
Database seeding scripts to populate initial data.

### `/prisma`
Prisma ORM schema file defining database models.

## Module Template

When generating a new module, create files in this structure:

```
src/
├── routes/
│   └── {module}.routes.js      # Routes
├── controllers/
│   └── {module}.controller.js  # Controller
├── services/
│   └── {module}.service.js     # Service
└── validators/
    └── {module}.validator.js   # Validators
```

## Adding a New Module

1. Add models to `prisma/schema.prisma`
2. Run migration: `npm run prisma:migrate`
3. Create validator in `src/validators/`
4. Create service in `src/services/`
5. Create controller in `src/controllers/`
6. Create routes in `src/routes/`
7. Wire routes in `src/server.js`

See `MODULE_GENERATION_GUIDE.md` for detailed instructions.

