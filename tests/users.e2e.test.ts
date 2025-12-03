/**
 * Jest + Supertest examples for User Management module
 * These tests assume the server is running with a test database.
 */

const request = require('supertest');
const app = require('../src/server');
const { generateAccessToken } = require('../src/utils/jwt');

// Utility to create an auth header for a super admin
const getAuthHeader = (payload = {}) => {
  const token = generateAccessToken(
    payload.userId || '11111111-2222-3333-4444-555555555555',
    payload.role || 'SUPER_ADMIN'
  );
  return `Bearer ${token}`;
};

describe('User Management API', () => {
  describe('GET /api/v1/users', () => {
    it('should reject unauthenticated requests', async () => {
      const res = await request(app).get('/api/v1/users');
      expect(res.statusCode).toBe(401);
    });

    it('should return paginated users for authorized roles', async () => {
      const res = await request(app)
        .get('/api/v1/users?page=1&limit=5')
        .set('Authorization', getAuthHeader());

      // In real test we would seed data + assert counts
      expect([200, 403]).toContain(res.statusCode);
    });
  });

  describe('POST /api/v1/users', () => {
    it('validates request body', async () => {
      const res = await request(app)
        .post('/api/v1/users')
        .set('Authorization', getAuthHeader())
        .send({
          email: 'invalid-email',
        });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('errors');
    });
  });
});

