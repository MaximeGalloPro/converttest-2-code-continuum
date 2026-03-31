import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Security/LoginController.php

describe('LoginController (e2e)', () => {
  let app: INestApplication

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()
    app = moduleFixture.createNestApplication()
    await app.init()
  })

  afterAll(async () => {
    await app.close()
  })

  describe('POST /api/users/login', () => {
    it('should return a JWT token with valid credentials', async () => {
      // Register first
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'loginuser1', email: 'loginuser1@test.com', password: 'password123' } })
        .expect(201)

      const response = await request(app.getHttpServer())
        .post('/api/users/login')
        .send({ user: { email: 'loginuser1@test.com', password: 'password123' } })
        .expect(200)

      expect(response.body).toHaveProperty('user')
      expect(response.body.user).toHaveProperty('email', 'loginuser1@test.com')
      expect(response.body.user).toHaveProperty('username', 'loginuser1')
      expect(response.body.user).toHaveProperty('token')
      expect(typeof response.body.user.token).toBe('string')
      expect(response.body.user.token.length).toBeGreaterThan(0)
    })

    it('should return 401 with wrong password', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'loginuser2', email: 'loginuser2@test.com', password: 'password123' } })
        .expect(201)

      await request(app.getHttpServer())
        .post('/api/users/login')
        .send({ user: { email: 'loginuser2@test.com', password: 'wrongpassword' } })
        .expect(401)
    })

    it('should return 401 with non-existent email', async () => {
      await request(app.getHttpServer())
        .post('/api/users/login')
        .send({ user: { email: 'nobody@nowhere.com', password: 'password123' } })
        .expect(401)
    })

    it('should return 422 when email is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users/login')
        .send({ user: { password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 422 when password is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users/login')
        .send({ user: { email: 'loginuser1@test.com' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return a valid JWT that can be used for authenticated requests', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'loginjwt', email: 'loginjwt@test.com', password: 'password123' } })
        .expect(201)

      const loginRes = await request(app.getHttpServer())
        .post('/api/users/login')
        .send({ user: { email: 'loginjwt@test.com', password: 'password123' } })
        .expect(200)

      const token = loginRes.body.user.token

      // Use the token to access a protected endpoint
      await request(app.getHttpServer())
        .get('/api/user')
        .set('Authorization', `Token ${token}`)
        .expect(200)
    })
  })
})
