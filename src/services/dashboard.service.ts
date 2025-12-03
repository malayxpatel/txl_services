const { subDays, parseISO, startOfDay, endOfDay } = require('date-fns');
const prisma = require('../config/database');
const {
  parsePaginationParams,
  getPaginationMetadata,
} = require('../utils/pagination');

class DashboardService {
  resolveRange(range = '7d', startDate, endDate) {
    if (range === 'custom' && startDate && endDate) {
      return {
        start: startOfDay(parseISO(startDate)),
        end: endOfDay(parseISO(endDate)),
      };
    }

    const end = endOfDay(new Date());
    let start;

    switch (range) {
      case '24h':
        start = subDays(end, 1);
        break;
      case '30d':
        start = subDays(end, 30);
        break;
      case '90d':
        start = subDays(end, 90);
        break;
      case '7d':
      default:
        start = subDays(end, 7);
        break;
    }

    return { start, end };
  }

  async getRealtimeKpis(query = {}) {
    const { start, end } = this.resolveRange(query.range, query.startDate, query.endDate);

    const [
      totalTrips,
      completedTrips,
      cancelledTrips,
      revenue,
      surgeTrips,
      newUsers,
      activeDrivers,
      disputes,
      ratingAgg,
      tripTrend,
    ] = await prisma.$transaction([
      prisma.trip.count({ where: { createdAt: { gte: start, lte: end } } }),
      prisma.trip.count({
        where: { status: 'COMPLETED', createdAt: { gte: start, lte: end } },
      }),
      prisma.trip.count({
        where: { status: 'CANCELLED', createdAt: { gte: start, lte: end } },
      }),
      prisma.payment.aggregate({
        _sum: {
          amount: true,
        },
        where: {
          status: 'COMPLETED',
          createdAt: { gte: start, lte: end },
        },
      }),
      prisma.trip.count({
        where: {
          createdAt: { gte: start, lte: end },
          surgeMultiplier: { gt: 1 },
        },
      }),
      prisma.user.count({
        where: {
          createdAt: { gte: start, lte: end },
          deletedAt: null,
        },
      }),
      prisma.driver.count({
        where: {
          status: 'ACTIVE',
          deletedAt: null,
        },
      }),
      prisma.dispute.count({
        where: {
          createdAt: { gte: start, lte: end },
          deletedAt: null,
        },
      }),
      prisma.driver.aggregate({
        _avg: {
          rating: true,
        },
        where: {
          rating: { not: null },
        },
      }),
      prisma.trip.groupBy({
        by: ['status'],
        _count: { _all: true },
        where: { createdAt: { gte: start, lte: end } },
      }),
    ]);

    const averageRating = ratingAgg._avg.rating || 0;
    const totalRevenue = Number(revenue._sum.amount || 0);

    return {
      range: { start, end },
      totals: {
        totalTrips,
        completedTrips,
        cancelledTrips,
        completionRate: totalTrips ? (completedTrips / totalTrips) * 100 : 0,
        totalRevenue,
        driverEarnings: totalRevenue * 0.8,
        newUsers,
        activeDrivers,
        averageRating,
        surgePercentage: totalTrips ? (surgeTrips / totalTrips) * 100 : 0,
        supportTickets: disputes,
      },
      trend: tripTrend.map((row) => ({
        status: row.status,
        count: row._count._all,
      })),
    };
  }

  async listSnapshots(query = {}) {
    const { page, limit, skip } = parsePaginationParams(query);

    const [total, snapshots] = await prisma.$transaction([
      prisma.adminKpiSnapshot.count(),
      prisma.adminKpiSnapshot.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      data: snapshots,
      pagination: getPaginationMetadata(total, page, limit),
    };
  }

  async createSnapshot(payload, actorId) {
    const kpis = await this.getRealtimeKpis(payload);

    return prisma.adminKpiSnapshot.create({
      data: {
        label: payload.label,
        range: payload.range || '7d',
        startDate: kpis.range.start,
        endDate: kpis.range.end,
        totalTrips: kpis.totals.totalTrips,
        completedTrips: kpis.totals.completedTrips,
        cancelledTrips: kpis.totals.cancelledTrips,
        totalRevenue: kpis.totals.totalRevenue ?? kpis.totals.totalRevenue,
        driverEarnings: kpis.totals.driverEarnings,
        newUsers: kpis.totals.newUsers,
        activeDrivers: kpis.totals.activeDrivers,
        averageRating: kpis.totals.averageRating,
        surgePercentage: kpis.totals.surgePercentage,
        supportTickets: kpis.totals.supportTickets,
        metadata: payload.metadata || { trend: kpis.trend },
        createdBy: actorId,
      },
    });
  }
}

module.exports = new DashboardService();

