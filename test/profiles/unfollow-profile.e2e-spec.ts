import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Profile/UnfollowProfileController.php

describe('UnfollowProfileController (e2e)', () => {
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

  describe('DELETE /api/profiles/:username/follow', () => {
    it('should allow an authenticated user to unfollow a previously followed profile', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'unfollowtarget1', email: 'unfollowtarget1@test.com', password: 'password123' } })
        .expect(201)

      const followerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'unfollower1', email: 'unfollower1@test.com', password: 'password123' } })
        .expect(201)

      const followerToken = followerRes.body.user.token

      // Follow first
      await request(app.getHttpServer())
        .post('/api/profiles/unfollowtarget1/follow')
        .set('Authorization', `Token ${followerToken}`)
        .expect(200)

      // Then unfollow
      const response = await request(app.getHttpServer())
        .delete('/api/profiles/unfollowtarget1/follow')
        .set('Authorization', `Token ${followerToken}`)
        .expect(200)

      expect(response.body).toHaveProperty('profile')
      expect(response.body.profile).toHaveProperty('username', 'unfollowtarget1')
      expect(response.body.profile).toHaveProperty('following', false)
    })

    it('should handle gracefully unfollowing a non-followed user', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'unfollowtarget2', email: 'unfollowtarget2@test.com', password: 'password123' } })
        .expect(201)

      const followerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'unfollower2', email: 'unfollower2@test.com', password: 'password123' } })
        .expect(201)

      const followerToken = followerRes.body.user.token

      // Unfollow without having followed first - should be graceful
      const response = await request(app.getHttpServer())
        .delete('/api/profiles/unfollowtarget2/follow')
        .set('Authorization', `Token ${followerToken}`)
        .expect(200)

      expect(response.body.profile).toHaveProperty('following', false)
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .delete('/api/profiles/someuser/follow')
        .expect(401)
    })

    it('should return 404 when the target user does not exist', async () => {
      const followerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'unfollow404', email: 'unfollow404@test.com', password: 'password123' } })
        .expect(201)

      const token = followerRes.body.user.token

      await request(app.getHttpServer())
        .delete('/api/profiles/non-existent-user/follow')
        .set('Authorization', `Token ${token}`)
        .expect(404)
    })
  })
})
