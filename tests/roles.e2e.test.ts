const request = require('supertest');
const app = require('../src/server');
const { generateAccessToken } = require('../src/utils/jwt');

const authHeader = () => ({
  Authorization: `Bearer ${generateAccessToken(
    'cccccccc-dddd-eeee-ffff-111111111111',
    'SUPER_ADMIN'
  )}`,
});

describe('Roles & Permissions API', () => {
  it('requires auth for role listing', async () => {
    const res = await request(app).get('/api/v1/roles');
    expect(res.statusCode).toBe(401);
  });

  it('validates role creation payload', async () => {
    const res = await request(app)
      .post('/api/v1/roles')
      .set(authHeader())
      .send({ description: 'missing name' });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });
});

