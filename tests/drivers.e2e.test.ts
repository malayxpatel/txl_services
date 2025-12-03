const request = require('supertest');
const app = require('../src/server');
const { generateAccessToken } = require('../src/utils/jwt');

const authHeader = () => ({
  Authorization: `Bearer ${generateAccessToken(
    'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    'SUPER_ADMIN'
  )}`,
});

describe('Driver Management API', () => {
  it('rejects unauthenticated access', async () => {
    const res = await request(app).get('/api/v1/drivers');
    expect(res.statusCode).toBe(401);
  });

  it('validates driver creation payload', async () => {
    const res = await request(app)
      .post('/api/v1/drivers')
      .set(authHeader())
      .send({
        licenseNumber: '12345',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });
});

