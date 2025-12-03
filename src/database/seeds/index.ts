const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

/**
 * Seed script to populate initial data
 * Run with: npm run prisma:seed
 */

async function main() {
  console.log('🌱 Starting database seeding...');

  try {
    // Create super admin user
    const superAdminPassword = await bcrypt.hash('Admin@123', 12);
    
    const superAdmin = await prisma.user.upsert({
      where: { email: 'admin@ridehailing.com' },
      update: {},
      create: {
        email: 'admin@ridehailing.com',
        passwordHash: superAdminPassword,
        firstName: 'Super',
        lastName: 'Admin',
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        emailVerified: true,
        phoneVerified: true,
        createdBy: null,
      },
    });

    console.log('✅ Super admin created:', superAdmin.email);

    // Create default permissions
    const permissions = [
      { name: 'users.create', description: 'Create users', resource: 'users', action: 'create' },
      { name: 'users.read', description: 'Read users', resource: 'users', action: 'read' },
      { name: 'users.update', description: 'Update users', resource: 'users', action: 'update' },
      { name: 'users.delete', description: 'Delete users', resource: 'users', action: 'delete' },
      { name: 'drivers.create', description: 'Create drivers', resource: 'drivers', action: 'create' },
      { name: 'drivers.read', description: 'Read drivers', resource: 'drivers', action: 'read' },
      { name: 'drivers.update', description: 'Update drivers', resource: 'drivers', action: 'update' },
      { name: 'drivers.delete', description: 'Delete drivers', resource: 'drivers', action: 'delete' },
      { name: 'trips.read', description: 'Read trips', resource: 'trips', action: 'read' },
      { name: 'trips.update', description: 'Update trips', resource: 'trips', action: 'update' },
      { name: 'payments.read', description: 'Read payments', resource: 'payments', action: 'read' },
      { name: 'disputes.read', description: 'Read disputes', resource: 'disputes', action: 'read' },
      { name: 'disputes.update', description: 'Update disputes', resource: 'disputes', action: 'update' },
      { name: 'reports.read', description: 'Read reports', resource: 'reports', action: 'read' },
      { name: 'settings.read', description: 'Read settings', resource: 'settings', action: 'read' },
      { name: 'settings.update', description: 'Update settings', resource: 'settings', action: 'update' },
      { name: 'roles.read', description: 'Read roles', resource: 'roles', action: 'read' },
      { name: 'roles.create', description: 'Create roles', resource: 'roles', action: 'create' },
      { name: 'roles.update', description: 'Update roles', resource: 'roles', action: 'update' },
      { name: 'roles.delete', description: 'Delete roles', resource: 'roles', action: 'delete' },
      {
        name: 'permissions.read',
        description: 'Read permissions',
        resource: 'permissions',
        action: 'read',
      },
      {
        name: 'permissions.create',
        description: 'Create permissions',
        resource: 'permissions',
        action: 'create',
      },
      {
        name: 'permissions.update',
        description: 'Update permissions',
        resource: 'permissions',
        action: 'update',
      },
      {
        name: 'permissions.delete',
        description: 'Delete permissions',
        resource: 'permissions',
        action: 'delete',
      },
      { name: 'dashboard.read', description: 'View admin KPIs', resource: 'dashboard', action: 'read' },
      {
        name: 'dashboard.create',
        description: 'Create KPI snapshots',
        resource: 'dashboard',
        action: 'create',
      },
    ];

    for (const perm of permissions) {
      await prisma.permission.upsert({
        where: { name: perm.name },
        update: {},
        create: {
          ...perm,
          createdBy: superAdmin.id,
        },
      });
    }

    console.log(`✅ Created ${permissions.length} permissions`);

    // Assign all permissions directly to super admin (legacy)
    const allPermissions = await prisma.permission.findMany();
    await Promise.all(
      allPermissions.map((permission) =>
        prisma.permissionAssignment.upsert({
          where: {
            userId_permissionId: {
              userId: superAdmin.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            userId: superAdmin.id,
            permissionId: permission.id,
            createdBy: superAdmin.id,
          },
        })
      )
    );

    console.log('✅ Assigned direct permissions to super admin');

    // Create default roles
    const roleDefinitions = [
      { name: 'Super Admin', description: 'Full platform access', priority: 100, isDefault: true },
      { name: 'Admin', description: 'Core admin capabilities', priority: 80 },
      { name: 'Manager', description: 'Ops management access', priority: 60 },
      { name: 'Support', description: 'Support center access', priority: 40 },
    ];

    const roles = {};
    for (const roleDef of roleDefinitions) {
      const role = await prisma.role.upsert({
        where: { name: roleDef.name },
        update: {
          description: roleDef.description,
          priority: roleDef.priority,
          isDefault: roleDef.isDefault ?? false,
        },
        create: {
          ...roleDef,
          createdBy: superAdmin.id,
        },
      });
      roles[role.name] = role;
    }

    console.log('✅ Default roles ensured');

    const permissionMap = allPermissions.reduce((acc, perm) => {
      acc[`${perm.resource}.${perm.action}`] = perm.id;
      return acc;
    }, {});

    const rolePermissionMatrix = {
      'Super Admin': Object.values(permissionMap),
      Admin: Object.entries(permissionMap)
        .filter(([key]) =>
          [
            'users.read',
            'users.update',
            'drivers.read',
            'drivers.update',
            'trips.read',
            'trips.update',
            'reports.read',
            'payments.read',
            'disputes.read',
            'roles.read',
            'roles.update',
            'permissions.read',
            'dashboard.read',
            'dashboard.create',
          ].includes(key)
        )
        .map(([, value]) => value),
      Manager: Object.entries(permissionMap)
        .filter(([key]) =>
          [
            'users.read',
            'drivers.read',
            'drivers.update',
            'trips.read',
            'trips.update',
            'reports.read',
            'dashboard.read',
          ].includes(key)
        )
        .map(([, value]) => value),
      Support: Object.entries(permissionMap)
        .filter(([key]) =>
          ['users.read', 'drivers.read', 'trips.read', 'disputes.read'].includes(key)
        )
        .map(([, value]) => value),
    };

    for (const [roleName, permissionIds] of Object.entries(rolePermissionMatrix)) {
      await prisma.rolePermission.deleteMany({
        where: { roleId: roles[roleName].id },
      });
      if (permissionIds.length) {
        await prisma.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({
            roleId: roles[roleName].id,
            permissionId,
            createdBy: superAdmin.id,
          })),
        });
      }
    }

    console.log('✅ Role permissions synced');

    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: superAdmin.id,
          roleId: roles['Super Admin'].id,
        },
      },
      update: {},
      create: {
        userId: superAdmin.id,
        roleId: roles['Super Admin'].id,
        assignedBy: superAdmin.id,
      },
    });

    console.log('✅ Super admin assigned to Super Admin role');

    // Create default settings
    const settings = [
      { key: 'app_name', value: 'Ride Hailing Platform', description: 'Application name', category: 'general' },
      { key: 'min_fare', value: '5.00', description: 'Minimum fare amount', category: 'pricing' },
      { key: 'base_fare', value: '2.50', description: 'Base fare amount', category: 'pricing' },
      { key: 'per_km_rate', value: '1.50', description: 'Rate per kilometer', category: 'pricing' },
      { key: 'per_minute_rate', value: '0.25', description: 'Rate per minute', category: 'pricing' },
      { key: 'maintenance_mode', value: 'false', description: 'Maintenance mode toggle', category: 'system' },
    ];

    for (const setting of settings) {
      await prisma.setting.upsert({
        where: { key: setting.key },
        update: {},
        create: {
          ...setting,
          updatedBy: superAdmin.id,
        },
      });
    }

    console.log(`✅ Created ${settings.length} default settings`);

    await createSampleRiders(superAdmin.id);
    console.log('✅ Created sample rider accounts');

    const driver = await createSampleDriver(superAdmin.id);
    console.log('✅ Created sample driver:', driver?.id);

    await createSampleTrips(superAdmin.id, driver?.id);
    console.log('✅ Created sample trips');

    await prisma.adminKpiSnapshot.create({
      data: {
        label: 'Initial Launch KPIs',
        range: '7d',
        startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        endDate: new Date(),
        totalTrips: 42,
        completedTrips: 38,
        cancelledTrips: 4,
        totalRevenue: 850.5,
        driverEarnings: 680.4,
        newUsers: 25,
        activeDrivers: 10,
        averageRating: 4.85,
        surgePercentage: 18.5,
        supportTickets: 3,
        metadata: {
          notes: 'Seeded baseline snapshot',
        },
        createdBy: superAdmin.id,
      },
    });
    console.log('✅ Created KPI snapshot');

    console.log('🎉 Seeding completed successfully!');
    console.log('\n📧 Login credentials:');
    console.log('   Email: admin@ridehailing.com');
    console.log('   Password: Admin@123');
    console.log('\n⚠️  Please change the default password after first login!');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
}

async function createSampleRiders(actorId) {
  const riders = [
    {
      email: 'rider1@example.com',
      firstName: 'Alice',
      lastName: 'Johnson',
      phone: '+1555000001',
      profile: {
        preferredLanguage: 'en',
        marketingOptIn: true,
      },
      addresses: [
        {
          label: 'Home',
          addressLine1: '123 Market Street',
          city: 'San Francisco',
          state: 'CA',
          country: 'USA',
          postalCode: '94103',
          isPrimary: true,
        },
      ],
    },
    {
      email: 'rider2@example.com',
      firstName: 'Brian',
      lastName: 'Lee',
      phone: '+1555000002',
      profile: {
        preferredLanguage: 'en',
        marketingOptIn: false,
      },
    },
  ];

  for (const rider of riders) {
    const passwordHash = await bcrypt.hash('User@123', 12);
    const user = await prisma.user.upsert({
      where: { email: rider.email },
      update: {},
      create: {
        email: rider.email,
        passwordHash,
        firstName: rider.firstName,
        lastName: rider.lastName,
        phone: rider.phone,
        role: 'USER',
        status: 'ACTIVE',
        createdBy: actorId,
      },
    });

    if (rider.profile) {
      await prisma.userProfile.upsert({
        where: { userId: user.id },
        update: rider.profile,
        create: {
          ...rider.profile,
          userId: user.id,
          createdBy: actorId,
        },
      });
    }

    if (rider.addresses) {
      for (const address of rider.addresses) {
        await prisma.userAddress.create({
          data: {
            ...address,
            userId: user.id,
            createdBy: actorId,
          },
        });
      }
    }
  }
}

async function createSampleDriver(actorId) {
  const passwordHash = await bcrypt.hash('Driver@123', 12);

  const driverUser = await prisma.user.upsert({
    where: { email: 'driver1@example.com' },
    update: {},
    create: {
      email: 'driver1@example.com',
      passwordHash,
      firstName: 'David',
      lastName: 'Walker',
      phone: '+1555000100',
      role: 'DRIVER',
      status: 'ACTIVE',
      createdBy: actorId,
    },
  });

  const driver = await prisma.driver.upsert({
    where: { userId: driverUser.id },
    update: {},
    create: {
      userId: driverUser.id,
      licenseNumber: 'DL-12345-CA',
      licenseExpiry: new Date(new Date().getFullYear() + 2, 5, 1),
      vehicleType: 'Sedan',
      vehicleNumber: 'ABC123',
      status: 'ACTIVE',
      createdBy: actorId,
    },
  });

  const vehicle = await prisma.vehicle.upsert({
    where: { licensePlate: 'ABC123' },
    update: { driverId: driver.id },
    create: {
      driverId: driver.id,
      make: 'Toyota',
      model: 'Prius',
      year: 2022,
      color: 'Blue',
      licensePlate: 'ABC123',
      type: 'Hybrid',
      capacity: 4,
      createdBy: actorId,
    },
  });

  await prisma.driver.update({
    where: { id: driver.id },
    data: { vehicleId: vehicle.id },
  });

  await prisma.driverDocument.create({
    data: {
      driverId: driver.id,
      documentType: 'Insurance',
      documentUrl: 'https://example.com/docs/insurance.pdf',
      status: 'APPROVED',
      expiryDate: new Date(new Date().getFullYear() + 1, 0, 1),
      createdBy: actorId,
    },
  });

  return driver;
}

async function createSampleTrips(actorId, driverId) {
  const rider = await prisma.user.findFirst({
    where: { email: 'rider1@example.com' },
  });

  if (!rider || !driverId) return;

  await prisma.trip.create({
    data: {
      userId: rider.id,
      driverId,
      pickupAddress: '123 Market Street, San Francisco',
      pickupLat: 37.7749,
      pickupLng: -122.4194,
      dropoffAddress: '1 Ferry Building, San Francisco',
      dropoffLat: 37.7955,
      dropoffLng: -122.3937,
      distance: 5.2,
      duration: 900,
      fare: 18.75,
      tripType: 'STANDARD',
      status: 'COMPLETED',
      startedAt: new Date(Date.now() - 3600 * 1000),
      completedAt: new Date(),
      createdBy: actorId,
    },
  });
}

main()
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

