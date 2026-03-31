import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Article/GetArticlesFeedController.php

describe('GetArticlesFeedController (e2e)', () => {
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

  describe('GET /api/articles/feed', () => {
    it('should return feed of articles from followed users', async () => {
      // Create an author
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'feedauthor1', email: 'feedauthor1@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      // Create a reader
      const readerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'feedreader1', email: 'feedreader1@test.com', password: 'password123' } })
        .expect(201)

      const readerToken = readerRes.body.user.token

      // Reader follows author
      await request(app.getHttpServer())
        .post('/api/profiles/feedauthor1/follow')
        .set('Authorization', `Token ${readerToken}`)
        .expect(200)

      // Author creates an article
      await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Feed Article',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const response = await request(app.getHttpServer())
        .get('/api/articles/feed')
        .set('Authorization', `Token ${readerToken}`)
        .expect(200)

      expect(response.body).toHaveProperty('articles')
      expect(response.body).toHaveProperty('articlesCount')
      expect(Array.isArray(response.body.articles)).toBe(true)
      expect(response.body.articles.length).toBeGreaterThanOrEqual(1)

      const feedArticle = response.body.articles.find((a: any) => a.title === 'Feed Article')
      expect(feedArticle).toBeDefined()
    })

    it('should not include articles from non-followed users', async () => {
      const userRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'feedisolated', email: 'feedisolated@test.com', password: 'password123' } })
        .expect(201)

      const token = userRes.body.user.token

      const response = await request(app.getHttpServer())
        .get('/api/articles/feed')
        .set('Authorization', `Token ${token}`)
        .expect(200)

      expect(response.body).toHaveProperty('articles')
      expect(response.body.articles).toHaveLength(0)
    })

    it('should support pagination with limit and offset', async () => {
      const userRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'feedpaged', email: 'feedpaged@test.com', password: 'password123' } })
        .expect(201)

      const token = userRes.body.user.token

      const response = await request(app.getHttpServer())
        .get('/api/articles/feed?limit=5&offset=0')
        .set('Authorization', `Token ${token}`)
        .expect(200)

      expect(response.body.articles.length).toBeLessThanOrEqual(5)
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .get('/api/articles/feed')
        .expect(401)
    })
  })
})
