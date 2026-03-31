import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Profile/GetProfileController.php

describe('GetProfileController (e2e)', () => {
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

  describe('GET /api/profiles/:username', () => {
    it('should return profile data for an existing username', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'profileuser1', email: 'profileuser1@test.com', password: 'password123' } })
        .expect(201)

      const response = await request(app.getHttpServer())
        .get('/api/profiles/profileuser1')
        .expect(200)

      expect(response.body).toHaveProperty('profile')
      expect(response.body.profile).toHaveProperty('username', 'profileuser1')
      expect(response.body.profile).toHaveProperty('bio')
      expect(response.body.profile).toHaveProperty('image')
      expect(response.body.profile).toHaveProperty('following')
    })

    it('should return 404 for an unknown username', async () => {
      await request(app.getHttpServer())
        .get('/api/profiles/this-user-does-not-exist')
        .expect(404)
    })

    it('should be publicly accessible without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'profilepublic', email: 'profilepublic@test.com', password: 'password123' } })
        .expect(201)

      // No auth header
      await request(app.getHttpServer())
        .get('/api/profiles/profilepublic')
        .expect(200)
    })

    it('should indicate following=true when authenticated user follows the profile', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'profiltarget', email: 'profiltarget@test.com', password: 'password123' } })
        .expect(201)

      const followerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'profilfollower', email: 'profilfollower@test.com', password: 'password123' } })
        .expect(201)

      const followerToken = followerRes.body.user.token

      await request(app.getHttpServer())
        .post('/api/profiles/profiltarget/follow')
        .set('Authorization', `Token ${followerToken}`)
        .expect(200)

      const response = await request(app.getHttpServer())
        .get('/api/profiles/profiltarget')
        .set('Authorization', `Token ${followerToken}`)
        .expect(200)

      expect(response.body.profile).toHaveProperty('following', true)
    })

    it('should indicate following=false when not following the profile', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'profilnotfollowed', email: 'profilnotfollowed@test.com', password: 'password123' } })
        .expect(201)

      const response = await request(app.getHttpServer())
        .get('/api/profiles/profilnotfollowed')
        .expect(200)

      expect(response.body.profile).toHaveProperty('following', false)
    })
  })
})
