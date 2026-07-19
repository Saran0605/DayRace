import request from 'supertest';
import app from '../server.js';
import User from '../models/User.js';
import Day from '../models/Day.js';
import jwt from 'jsonwebtoken';
import { jest } from '@jest/globals';

describe('Backend Auth & Day Routes Unit Tests', () => {
  const secret = process.env.JWT_SECRET || 'dayrace_jwt_secret_super_secure_key_987654321';
  const mockUserId = '507f1f77bcf86cd799439011';
  let token;
  let findOneUserSpy;
  let findOneDaySpy;
  let findByIdUserSpy;

  beforeAll(() => {
    token = jwt.sign({ userId: mockUserId }, secret);
  });

  beforeEach(() => {
    findOneUserSpy = jest.spyOn(User, 'findOne');
    findOneDaySpy = jest.spyOn(Day, 'findOne');
    findByIdUserSpy = jest.spyOn(User, 'findById');
    
    // Global findById mock to satisfy end-of-route user lookups
    findByIdUserSpy.mockResolvedValue({
      _id: mockUserId,
      name: 'John Doe',
      email: 'john@example.com',
      streak: 5,
      save: jest.fn().mockResolvedValue(true)
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('POST /api/auth/signup', () => {
    test('should register a new user successfully', async () => {
      findOneUserSpy.mockResolvedValue(null);
      
      const saveSpy = jest.spyOn(User.prototype, 'save').mockResolvedValue({
        _id: mockUserId,
        name: 'John Doe',
        email: 'john@example.com',
        streak: 0,
        friends: []
      });

      const res = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toHaveProperty('email', 'john@example.com');
      saveSpy.mockRestore();
    });

    test('should fail if user already exists', async () => {
      findOneUserSpy.mockResolvedValue({ email: 'john@example.com' });

      const res = await request(app)
        .post('/api/auth/signup')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('message', 'User already exists with this email');
    });
  });

  describe('POST /api/auth/login', () => {
    test('should fail with invalid credentials', async () => {
      findOneUserSpy.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'wrongpassword'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('message', 'Invalid email or password');
    });
  });

  describe('POST /api/day/task/:id/complete', () => {
    test('should complete an active task', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      const mockDay = {
        userId: mockUserId,
        date: '2026-07-19',
        tasks: [
          { taskId: 'task_1', taskName: 'Write tests', status: 'pending', distractionStrikes: 0 },
          { taskId: 'task_2', taskName: 'Drink coffee', status: 'pending', distractionStrikes: 0 }
        ],
        save: mockSave
      };

      findOneDaySpy.mockResolvedValue(mockDay);

      const res = await request(app)
        .post('/api/day/task/task_1/complete')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-07-19' });

      expect(res.statusCode).toBe(200);
      expect(mockDay.tasks[0].status).toBe('done');
      expect(mockSave).toHaveBeenCalled();
    });
  });

  describe('POST /api/day/task/:id/fail', () => {
    test('should mark a task as failed', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      const mockDay = {
        userId: mockUserId,
        date: '2026-07-19',
        tasks: [
          { taskId: 'task_1', taskName: 'Write tests', status: 'pending', distractionStrikes: 0 },
          { taskId: 'task_2', taskName: 'Drink coffee', status: 'pending', distractionStrikes: 0 }
        ],
        save: mockSave
      };

      findOneDaySpy.mockResolvedValue(mockDay);

      const res = await request(app)
        .post('/api/day/task/task_1/fail')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-07-19', strikes: 2 });

      expect(res.statusCode).toBe(200);
      expect(mockDay.tasks[0].status).toBe('failed');
      expect(mockDay.tasks[0].distractionStrikes).toBe(2);
      expect(mockSave).toHaveBeenCalled();
    });
  });
});
