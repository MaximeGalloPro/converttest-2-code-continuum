import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Article/FavoriteArticleController.php

describe('FavoriteArticleController (e2e)', () => {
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

  describe('POST /api/articles/:slug/favorite', () => {
    it('should favorite an article when authenticated', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'favauthor1', email: 'favauthor1@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Article To Favorite',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      const readerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'favreader1', email: 'favreader1@test.com', password: 'password123' } })
        .expect(201)

      const readerToken = readerRes.body.user.token

      const response = await request(app.getHttpServer())
        .post(`/api/articles/${slug}/favorite`)
        .set('Authorization', `Token ${readerToken}`)
        .expect(200)

      expect(response.body).toHaveProperty('article')
      expect(response.body.article).toHaveProperty('favorited', true)
      expect(response.body.article).toHaveProperty('favoritesCount')
      expect(response.body.article.favoritesCount).toBeGreaterThanOrEqual(1)
    })

    it('should be idempotent when favoriting an already favorited article', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'favauthor2', email: 'favauthor2@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Article To Double Favorite',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      const readerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'favreader2', email: 'favreader2@test.com', password: 'password123' } })
        .expect(201)

      const readerToken = readerRes.body.user.token

      await request(app.getHttpServer())
        .post(`/api/articles/${slug}/favorite`)
        .set('Authorization', `Token ${readerToken}`)
        .expect(200)

      const response = await request(app.getHttpServer())
        .post(`/api/articles/${slug}/favorite`)
        .set('Authorization', `Token ${readerToken}`)
        .expect(200)

      expect(response.body.article.favoritesCount).toBe(1)
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .post('/api/articles/some-slug/favorite')
        .expect(401)
    })

    it('should return 404 when article does not exist', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'fav404user', email: 'fav404user@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      await request(app.getHttpServer())
        .post('/api/articles/non-existent-slug/favorite')
        .set('Authorization', `Token ${token}`)
        .expect(404)
    })
  })
})
