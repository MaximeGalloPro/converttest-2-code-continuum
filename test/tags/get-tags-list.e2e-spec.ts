import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Tag/GetTagsListController.php

describe('GetTagsListController (e2e)', () => {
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

  describe('GET /api/tags', () => {
    it('should return a list of all tags without requiring authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/tags')
        .expect(200)

      expect(response.body).toHaveProperty('tags')
      expect(Array.isArray(response.body.tags)).toBe(true)
    })

    it('should include tags that were created with articles', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'tagscreator', email: 'tagscreator@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Tagged Article For Tags Test',
            description: 'Description',
            body: 'Body',
            tagList: ['unique-tag-xyz', 'another-unique-tag'],
          },
        })
        .expect(201)

      const response = await request(app.getHttpServer())
        .get('/api/tags')
        .expect(200)

      expect(response.body.tags).toContain('unique-tag-xyz')
      expect(response.body.tags).toContain('another-unique-tag')
    })

    it('should return tags as a flat array of strings', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/tags')
        .expect(200)

      response.body.tags.forEach((tag: any) => {
        expect(typeof tag).toBe('string')
      })
    })

    it('should not require authentication to access the tags endpoint', async () => {
      // No Authorization header
      await request(app.getHttpServer())
        .get('/api/tags')
        .expect(200)
    })
  })
})
