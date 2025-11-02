import request from 'supertest';
import app from '../server';
import pool from '../db';

let authToken: string;
let adminToken: string;

beforeAll(async () => {
  // Setup test database
  await pool.query('DELETE FROM users');
  await pool.query('DELETE FROM sweets');
  
  // Create regular user
  const userResponse = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123'
    });
  
  authToken = userResponse.body.token;
  
  // Create admin user
  const adminResponse = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'admin',
      email: 'admin@example.com',
      password: 'admin123'
    });
  
  adminToken = adminResponse.body.token;
  
  // Make user admin (direct DB manipulation for test)
  await pool.query('UPDATE users SET is_admin = TRUE WHERE email = $1', ['admin@example.com']);
  
  // Login as admin to get updated token
  const adminLoginResponse = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'admin@example.com',
      password: 'admin123'
    });
  
  adminToken = adminLoginResponse.body.token;
});

afterAll(async () => {
  // Clean up and close connection
  await pool.end();
});

describe('Sweets Endpoints', () => {
  describe('GET /api/sweets', () => {
    it('should get all sweets', async () => {
      const response = await request(app)
        .get('/api/sweets')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(Array.isArray(response.body)).toBe(true);
    });
    
    it('should require authentication', async () => {
      await request(app)
        .get('/api/sweets')
        .expect(401);
    });
  });
  
  describe('POST /api/sweets', () => {
    it('should create a new sweet (admin only)', async () => {
      const sweetData = {
        name: 'Chocolate Bar',
        category: 'Chocolate',
        price: 2.99,
        quantity: 10
      };
      
      const response = await request(app)
        .post('/api/sweets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sweetData)
        .expect(201);
      
      expect(response.body.name).toBe(sweetData.name);
      expect(response.body.category).toBe(sweetData.category);
      expect(parseFloat(response.body.price)).toBe(sweetData.price);
      expect(parseInt(response.body.quantity)).toBe(sweetData.quantity);
    });
    
    it('should not create a sweet for non-admin users', async () => {
      const sweetData = {
        name: 'Gummy Bears',
        category: 'Gummy',
        price: 1.99,
        quantity: 15
      };
      
      await request(app)
        .post('/api/sweets')
        .set('Authorization', `Bearer ${authToken}`)
        .send(sweetData)
        .expect(403);
    });
  });
  
  describe('PUT /api/sweets/:id', () => {
    it('should update a sweet (admin only)', async () => {
      // First, get the ID of the sweet we created
      const getResponse = await request(app)
        .get('/api/sweets')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      const sweetId = getResponse.body[0].id;
      
      const updateData = {
        name: 'Updated Chocolate Bar',
        category: 'Chocolate',
        price: 3.99,
        quantity: 5
      };
      
      const response = await request(app)
        .put(`/api/sweets/${sweetId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);
      
      expect(response.body.name).toBe(updateData.name);
      expect(parseFloat(response.body.price)).toBe(updateData.price);
    });
  });
  
  describe('POST /api/sweets/:id/purchase', () => {
    it('should purchase a sweet', async () => {
      // First, get the ID of the sweet we created
      const getResponse = await request(app)
        .get('/api/sweets')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      const sweetId = getResponse.body[0].id;
      const originalQuantity = getResponse.body[0].quantity;
      
      const purchaseData = {
        quantity: 2
      };
      
      const response = await request(app)
        .post(`/api/sweets/${sweetId}/purchase`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(purchaseData)
        .expect(200);
      
      expect(parseInt(response.body.sweet.quantity)).toBe(originalQuantity - purchaseData.quantity);
    });
  });
});