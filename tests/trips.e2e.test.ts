const request = require('supertest');
const app = require('../src/server');
const { generateAccessToken } = require('../src/utils/jwt');

const auth = () => ({
  Authorization: `Bearer ${generateAccessToken(
    'bbbbbbbb-cccc-dddd-eeee-ffffffffffff',
    'SUPER_ADMIN'
  )}`,
});

describe('Trip Management API', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/v1/trips');
    expect(res.statusCode).toBe(401);
  });

  it('validates trip creation payload', async () => {
    const res = await request(app)
      .post('/api/v1/trips')
      .set(auth())
      .send({
        userId: 'not-a-uuid',
      });
    expect(res.statusCode).toBe(400);
  });
});

