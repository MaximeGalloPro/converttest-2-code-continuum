import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Registration/RegisterController.php

describe('RegisterController (e2e)', () => {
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

  describe('POST /api/users', () => {
    it('should register a new user with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'newreguser', email: 'newreguser@test.com', password: 'password123' } })
        .expect(201)

      expect(response.body).toHaveProperty('user')
      expect(response.body.user).toHaveProperty('email', 'newreguser@test.com')
      expect(response.body.user).toHaveProperty('username', 'newreguser')
      expect(response.body.user).toHaveProperty('token')
      expect(response.body.user).toHaveProperty('bio')
      expect(response.body.user).toHaveProperty('image')
    })

    it('should hash the password (not return it in plain text)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'hashcheck', email: 'hashcheck@test.com', password: 'password123' } })
        .expect(201)

      expect(response.body.user).not.toHaveProperty('password')
    })

    it('should return 422 when email is already taken', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'dupemailuser1', email: 'dupemail@test.com', password: 'password123' } })
        .expect(201)

      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'dupemailuser2', email: 'dupemail@test.com', password: 'password456' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 422 when username is already taken', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'dupusername', email: 'dupuser1@test.com', password: 'password123' } })
        .expect(201)

      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'dupusername', email: 'dupuser2@test.com', password: 'password456' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 422 when email is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'noemailuser', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 422 when password is too short (less than 8 characters)', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'shortpwduser', email: 'shortpwd@test.com', password: 'short' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 422 when username exceeds 20 characters', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'this-username-is-way-too-long', email: 'longusername@test.com', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 422 when username is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { email: 'nousername@test.com', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })
  })
})
