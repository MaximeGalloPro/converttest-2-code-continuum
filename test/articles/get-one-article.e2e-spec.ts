import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Article/GetOneArticleController.php

describe('GetOneArticleController (e2e)', () => {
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

  describe('GET /api/articles/:slug', () => {
    it('should return a single article by slug (publicly accessible)', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'getoneauthor', email: 'getoneauthor@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Get One Article Test',
            description: 'Description',
            body: 'Body content here',
            tagList: ['tag1'],
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      // Fetch without auth (public access)
      const response = await request(app.getHttpServer())
        .get(`/api/articles/${slug}`)
        .expect(200)

      expect(response.body).toHaveProperty('article')
      expect(response.body.article).toHaveProperty('slug', slug)
      expect(response.body.article).toHaveProperty('title', 'Get One Article Test')
      expect(response.body.article).toHaveProperty('description', 'Description')
      expect(response.body.article).toHaveProperty('body', 'Body content here')
      expect(response.body.article).toHaveProperty('tagList')
      expect(response.body.article).toHaveProperty('createdAt')
      expect(response.body.article).toHaveProperty('updatedAt')
      expect(response.body.article).toHaveProperty('favorited')
      expect(response.body.article).toHaveProperty('favoritesCount')
      expect(response.body.article).toHaveProperty('author')
      expect(response.body.article.author).toHaveProperty('username', 'getoneauthor')
    })

    it('should return 404 for an unknown slug', async () => {
      await request(app.getHttpServer())
        .get('/api/articles/this-article-does-not-exist')
        .expect(404)
    })

    it('should be accessible without authentication', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'getonepublic', email: 'getonepublic@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Public Article Access',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      // No auth header
      await request(app.getHttpServer())
        .get(`/api/articles/${slug}`)
        .expect(200)
    })
  })
})
