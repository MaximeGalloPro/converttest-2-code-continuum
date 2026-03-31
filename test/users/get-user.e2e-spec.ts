import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/User/GetUserController.php

describe('GetUserController (e2e)', () => {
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

  describe('GET /api/user', () => {
    it('should return the current authenticated user with full profile', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'getmyuser', email: 'getmyuser@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .get('/api/user')
        .set('Authorization', `Token ${token}`)
        .expect(200)

      expect(response.body).toHaveProperty('user')
      expect(response.body.user).toHaveProperty('email', 'getmyuser@test.com')
      expect(response.body.user).toHaveProperty('username', 'getmyuser')
      expect(response.body.user).toHaveProperty('token')
      expect(response.body.user).toHaveProperty('bio')
      expect(response.body.user).toHaveProperty('image')
    })

    it('should not expose the password field', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'getmyuser2', email: 'getmyuser2@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .get('/api/user')
        .set('Authorization', `Token ${token}`)
        .expect(200)

      expect(response.body.user).not.toHaveProperty('password')
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .get('/api/user')
        .expect(401)
    })

    it('should return 401 with an invalid token', async () => {
      await request(app.getHttpServer())
        .get('/api/user')
        .set('Authorization', 'Token invalid.jwt.token')
        .expect(401)
    })
  })
})
