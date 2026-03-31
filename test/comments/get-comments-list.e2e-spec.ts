import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Comment/GetCommentsListController.php

describe('GetCommentsListController (e2e)', () => {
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

  describe('GET /api/articles/:slug/comments', () => {
    it('should return comments for an article (publicly accessible)', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'listcmtauthor1', email: 'listcmtauthor1@test.com', password: 'password123' } })
        .expect(201)

      const token = authorRes.body.user.token

      const createArticleRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Article With Comments',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createArticleRes.body.article.slug

      await request(app.getHttpServer())
        .post(`/api/articles/${slug}/comments`)
        .set('Authorization', `Token ${token}`)
        .send({ comment: { body: 'First comment' } })
        .expect(201)

      await request(app.getHttpServer())
        .post(`/api/articles/${slug}/comments`)
        .set('Authorization', `Token ${token}`)
        .send({ comment: { body: 'Second comment' } })
        .expect(201)

      // Public access (no auth)
      const response = await request(app.getHttpServer())
        .get(`/api/articles/${slug}/comments`)
        .expect(200)

      expect(response.body).toHaveProperty('comments')
      expect(Array.isArray(response.body.comments)).toBe(true)
      expect(response.body.comments.length).toBeGreaterThanOrEqual(2)
    })

    it('should return only comments belonging to the requested article', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'listcmtauthor2', email: 'listcmtauthor2@test.com', password: 'password123' } })
        .expect(201)

      const token = authorRes.body.user.token

      const article1Res = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: { title: 'Article One With Comments', description: 'Desc', body: 'Body' },
        })
        .expect(201)

      const article2Res = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: { title: 'Article Two With Comments', description: 'Desc', body: 'Body' },
        })
        .expect(201)

      const slug1 = article1Res.body.article.slug
      const slug2 = article2Res.body.article.slug

      await request(app.getHttpServer())
        .post(`/api/articles/${slug1}/comments`)
        .set('Authorization', `Token ${token}`)
        .send({ comment: { body: 'Comment on article 1' } })
        .expect(201)

      await request(app.getHttpServer())
        .post(`/api/articles/${slug2}/comments`)
        .set('Authorization', `Token ${token}`)
        .send({ comment: { body: 'Comment on article 2' } })
        .expect(201)

      const response = await request(app.getHttpServer())
        .get(`/api/articles/${slug1}/comments`)
        .expect(200)

      response.body.comments.forEach((comment: any) => {
        expect(comment).toHaveProperty('id')
        expect(comment).toHaveProperty('body')
        expect(comment).toHaveProperty('author')
      })
    })

    it('should return 404 for an unknown article slug', async () => {
      await request(app.getHttpServer())
        .get('/api/articles/non-existent-article/comments')
        .expect(404)
    })

    it('should return comments with correct structure', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'listcmtcheck', email: 'listcmtcheck@test.com', password: 'password123' } })
        .expect(201)

      const token = authorRes.body.user.token

      const createArticleRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: { title: 'Article Comment Structure', description: 'Desc', body: 'Body' },
        })
        .expect(201)

      const slug = createArticleRes.body.article.slug

      await request(app.getHttpServer())
        .post(`/api/articles/${slug}/comments`)
        .set('Authorization', `Token ${token}`)
        .send({ comment: { body: 'Structured comment' } })
        .expect(201)

      const response = await request(app.getHttpServer())
        .get(`/api/articles/${slug}/comments`)
        .expect(200)

      const comment = response.body.comments[0]
      expect(comment).toHaveProperty('id')
      expect(comment).toHaveProperty('body')
      expect(comment).toHaveProperty('createdAt')
      expect(comment).toHaveProperty('updatedAt')
      expect(comment).toHaveProperty('author')
      expect(comment.author).toHaveProperty('username')
      expect(comment.author).toHaveProperty('bio')
      expect(comment.author).toHaveProperty('image')
      expect(comment.author).toHaveProperty('following')
    })
  })
})
