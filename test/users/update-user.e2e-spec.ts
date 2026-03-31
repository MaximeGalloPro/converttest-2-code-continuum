import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/User/UpdateUserController.php

describe('UpdateUserController (e2e)', () => {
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

  describe('PUT /api/user', () => {
    it('should allow an authenticated user to update their bio', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'updateme1', email: 'updateme1@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .put('/api/user')
        .set('Authorization', `Token ${token}`)
        .send({ user: { bio: 'My new bio' } })
        .expect(200)

      expect(response.body).toHaveProperty('user')
      expect(response.body.user).toHaveProperty('bio', 'My new bio')
    })

    it('should allow an authenticated user to update their image', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'updateme2', email: 'updateme2@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .put('/api/user')
        .set('Authorization', `Token ${token}`)
        .send({ user: { image: 'https://example.com/avatar.png' } })
        .expect(200)

      expect(response.body.user).toHaveProperty('image', 'https://example.com/avatar.png')
    })

    it('should allow updating email and username', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'updateme3', email: 'updateme3@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .put('/api/user')
        .set('Authorization', `Token ${token}`)
        .send({ user: { email: 'newemail3@test.com', username: 'newusername3' } })
        .expect(200)

      expect(response.body.user).toHaveProperty('email', 'newemail3@test.com')
      expect(response.body.user).toHaveProperty('username', 'newusername3')
    })

    it('should return 422 when updating with an invalid image URL', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'updateme4', email: 'updateme4@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .put('/api/user')
        .set('Authorization', `Token ${token}`)
        .send({ user: { image: 'not-a-valid-url' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 422 when updating with a username that exceeds 20 characters', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'updateme5', email: 'updateme5@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .put('/api/user')
        .set('Authorization', `Token ${token}`)
        .send({ user: { username: 'this-username-is-way-too-long-to-be-valid' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .put('/api/user')
        .send({ user: { bio: 'Some bio' } })
        .expect(401)
    })
  })
})
