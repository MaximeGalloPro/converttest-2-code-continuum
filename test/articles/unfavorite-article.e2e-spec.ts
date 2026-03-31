import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Article/UnfavoriteArticleController.php

describe('UnfavoriteArticleController (e2e)', () => {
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

  describe('DELETE /api/articles/:slug/favorite', () => {
    it('should unfavorite a previously favorited article', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'unfavauthor1', email: 'unfavauthor1@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Article To Unfavorite',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      const readerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'unfavreader1', email: 'unfavreader1@test.com', password: 'password123' } })
        .expect(201)

      const readerToken = readerRes.body.user.token

      // Favorite first
      await request(app.getHttpServer())
        .post(`/api/articles/${slug}/favorite`)
        .set('Authorization', `Token ${readerToken}`)
        .expect(200)

      // Then unfavorite
      const response = await request(app.getHttpServer())
        .delete(`/api/articles/${slug}/favorite`)
        .set('Authorization', `Token ${readerToken}`)
        .expect(200)

      expect(response.body).toHaveProperty('article')
      expect(response.body.article).toHaveProperty('favorited', false)
      expect(response.body.article).toHaveProperty('favoritesCount', 0)
    })

    it('should return updated article payload on unfavorite', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'unfavauthor2', email: 'unfavauthor2@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Article Unfavorite Payload',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      const readerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'unfavreader2', email: 'unfavreader2@test.com', password: 'password123' } })
        .expect(201)

      const readerToken = readerRes.body.user.token

      await request(app.getHttpServer())
        .post(`/api/articles/${slug}/favorite`)
        .set('Authorization', `Token ${readerToken}`)
        .expect(200)

      const response = await request(app.getHttpServer())
        .delete(`/api/articles/${slug}/favorite`)
        .set('Authorization', `Token ${readerToken}`)
        .expect(200)

      expect(response.body.article).toHaveProperty('slug', slug)
      expect(response.body.article).toHaveProperty('title')
      expect(response.body.article).toHaveProperty('author')
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .delete('/api/articles/some-slug/favorite')
        .expect(401)
    })
  })
})
