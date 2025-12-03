const request = require('supertest');
const app = require('../src/server');
const { generateAccessToken } = require('../src/utils/jwt');

const authHeader = () => ({
  Authorization: `Bearer ${generateAccessToken(
    'dddddddd-eeee-ffff-0000-111111111111',
    'SUPER_ADMIN'
  )}`,
});

describe('Dashboard KPIs API', () => {
  it('requires auth', async () => {
    const res = await request(app).get('/api/v1/dashboard/kpis');
    expect(res.statusCode).toBe(401);
  });

  it('validates snapshot creation payload', async () => {
    const res = await request(app)
      .post('/api/v1/dashboard/kpis/snapshots')
      .set(authHeader())
      .send({ range: '7d' });
    expect(res.statusCode).toBe(400);
  });
});

