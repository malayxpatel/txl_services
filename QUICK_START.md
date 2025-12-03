# Quick Start Guide

Get your Ride-Hailing Admin Backend up and running in 5 minutes!

## 🚀 Setup Steps

### 1. Install Dependencies
```bash
cd ride-hailing-admin-backend
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

Edit `.env` and set at minimum:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/ride_hailing_db"
JWT_SECRET="your-super-secret-jwt-key-min-32-characters"
JWT_REFRESH_SECRET="your-super-secret-refresh-token-key-min-32-characters"
```

### 3. Setup Database

**Option A: Using Prisma Migrate**
```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations (creates database if it doesn't exist)
npm run prisma:migrate

# Seed initial data
npm run prisma:seed
```

**Option B: Manual Setup**
1. Create PostgreSQL database: `ride_hailing_db`
2. Run migrations: `npm run prisma:migrate`
3. Seed data: `npm run prisma:seed`

### 4. Start Server

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Server will start on `http://localhost:3000`

### 5. Test Authentication

Use the included Postman collection or test with curl:

```bash
# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@ridehailing.com","password":"Admin@123"}'

# Get Profile (replace TOKEN with accessToken from login)
curl -X GET http://localhost:3000/api/v1/auth/profile \
  -H "Authorization: Bearer TOKEN"
```

## ✅ Verification

1. **Health Check**: `GET http://localhost:3000/health`
   - Should return: `{"status":"ok",...}`

2. **API Base**: `GET http://localhost:3000/api/v1`
   - Should return 404 (route doesn't exist, but API is working)

3. **Login**: Use credentials from seed:
   - Email: `admin@ridehailing.com`
   - Password: `Admin@123`

## 📦 Next Steps

1. **Import Postman Collection**: 
   - File: `postman/Auth.postman_collection.json`
   - Import into Postman and test all endpoints

2. **Request a Module**: 
   - See `MODULE_GENERATION_GUIDE.md`
   - Example: "Generate User Management module"

3. **Explore Code**:
   - Check `src/` folder structure
   - Review `prisma/schema.prisma` for database models
   - See Authentication module as example

## 🐛 Troubleshooting

### Database Connection Error
- Verify PostgreSQL is running
- Check DATABASE_URL in .env
- Ensure database exists

### Port Already in Use
- Change PORT in .env
- Or kill process using port 3000

### Migration Errors
- Check Prisma schema syntax
- Ensure database is accessible
- Try resetting: `npx prisma migrate reset` (⚠️ deletes data)

### Seed Errors
- Ensure migrations ran successfully
- Check if super admin already exists
- Review seed script logs

## 📚 Documentation

- **Full README**: `README.md`
- **API Docs**: `API_DOCUMENTATION.md`
- **Module Guide**: `MODULE_GENERATION_GUIDE.md`

## 🎯 Ready to Build!

The foundation is complete. You can now:
- ✅ Test authentication endpoints
- ✅ Request any module from the list
- ✅ Start building your admin panel

**Happy coding! 🚀**

