import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Profile/FollowProfileController.php

describe('FollowProfileController (e2e)', () => {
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

  describe('POST /api/profiles/:username/follow', () => {
    it('should allow an authenticated user to follow another user', async () => {
      const targetRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'followtarget1', email: 'followtarget1@test.com', password: 'password123' } })
        .expect(201)

      const followerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'follower1', email: 'follower1@test.com', password: 'password123' } })
        .expect(201)

      const followerToken = followerRes.body.user.token

      const response = await request(app.getHttpServer())
        .post('/api/profiles/followtarget1/follow')
        .set('Authorization', `Token ${followerToken}`)
        .expect(200)

      expect(response.body).toHaveProperty('profile')
      expect(response.body.profile).toHaveProperty('username', 'followtarget1')
      expect(response.body.profile).toHaveProperty('following', true)
      expect(response.body.profile).toHaveProperty('bio')
      expect(response.body.profile).toHaveProperty('image')
    })

    it('should be idempotent when following an already-followed profile', async () => {
      const targetRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'followtarget2', email: 'followtarget2@test.com', password: 'password123' } })
        .expect(201)

      const followerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'follower2', email: 'follower2@test.com', password: 'password123' } })
        .expect(201)

      const followerToken = followerRes.body.user.token

      await request(app.getHttpServer())
        .post('/api/profiles/followtarget2/follow')
        .set('Authorization', `Token ${followerToken}`)
        .expect(200)

      // Follow again - should be idempotent
      const response = await request(app.getHttpServer())
        .post('/api/profiles/followtarget2/follow')
        .set('Authorization', `Token ${followerToken}`)
        .expect(200)

      expect(response.body.profile).toHaveProperty('following', true)
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .post('/api/profiles/someuser/follow')
        .expect(401)
    })

    it('should return 404 when the target user does not exist', async () => {
      const followerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'follow404user', email: 'follow404user@test.com', password: 'password123' } })
        .expect(201)

      const token = followerRes.body.user.token

      await request(app.getHttpServer())
        .post('/api/profiles/non-existent-user/follow')
        .set('Authorization', `Token ${token}`)
        .expect(404)
    })
  })
})
