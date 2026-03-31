import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Article/UpdateArticleController.php

describe('UpdateArticleController (e2e)', () => {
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

  describe('PUT /api/articles/:slug', () => {
    it('should allow the author to update their article', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'updateauthor1', email: 'updateauthor1@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Original Title',
            description: 'Original Description',
            body: 'Original Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      const response = await request(app.getHttpServer())
        .put(`/api/articles/${slug}`)
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            body: 'Updated Body',
          },
        })
        .expect(200)

      expect(response.body).toHaveProperty('article')
      expect(response.body.article).toHaveProperty('body', 'Updated Body')
    })

    it('should regenerate slug when title changes', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'updateauthor2', email: 'updateauthor2@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Old Slug Title',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const oldSlug = createRes.body.article.slug

      const response = await request(app.getHttpServer())
        .put(`/api/articles/${oldSlug}`)
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'New Slug Title Updated',
          },
        })
        .expect(200)

      expect(response.body.article.slug).not.toBe(oldSlug)
      expect(response.body.article.title).toBe('New Slug Title Updated')
    })

    it('should return 403 when a non-author tries to update the article', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'updateowner1', email: 'updateowner1@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Protected Update Article',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      const otherRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'updateother1', email: 'updateother1@test.com', password: 'password123' } })
        .expect(201)

      const otherToken = otherRes.body.user.token

      await request(app.getHttpServer())
        .put(`/api/articles/${slug}`)
        .set('Authorization', `Token ${otherToken}`)
        .send({ article: { body: 'Hacked body' } })
        .expect(403)
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .put('/api/articles/some-slug')
        .send({ article: { body: 'Some body' } })
        .expect(401)
    })

    it('should return 404 for a non-existent slug', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'update404user', email: 'update404user@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      await request(app.getHttpServer())
        .put('/api/articles/non-existent-slug')
        .set('Authorization', `Token ${token}`)
        .send({ article: { body: 'Some body' } })
        .expect(404)
    })
  })
})
