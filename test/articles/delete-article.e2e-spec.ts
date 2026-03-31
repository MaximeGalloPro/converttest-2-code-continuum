import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Article/DeleteArticleController.php

describe('DeleteArticleController (e2e)', () => {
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

  describe('DELETE /api/articles/:slug', () => {
    it('should delete an article when requested by its author', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'delauthor1', email: 'delauthor1@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Article To Delete',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      await request(app.getHttpServer())
        .delete(`/api/articles/${slug}`)
        .set('Authorization', `Token ${token}`)
        .expect(200)

      // Verify the article no longer exists
      await request(app.getHttpServer())
        .get(`/api/articles/${slug}`)
        .expect(404)
    })

    it('should return 403 when a non-author tries to delete the article', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'delauthowner', email: 'delauthowner@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Protected Article',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      const otherRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'delothuser', email: 'delothuser@test.com', password: 'password123' } })
        .expect(201)

      const otherToken = otherRes.body.user.token

      await request(app.getHttpServer())
        .delete(`/api/articles/${slug}`)
        .set('Authorization', `Token ${otherToken}`)
        .expect(403)
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .delete('/api/articles/some-article-slug')
        .expect(401)
    })

    it('should return 404 when article does not exist', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'del404user', email: 'del404user@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      await request(app.getHttpServer())
        .delete('/api/articles/non-existent-article-slug')
        .set('Authorization', `Token ${token}`)
        .expect(404)
    })
  })
})
