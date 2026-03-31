import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Comment/CreateCommentController.php

describe('CreateCommentController (e2e)', () => {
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

  describe('POST /api/articles/:slug/comments', () => {
    it('should create a comment when authenticated with a valid body', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'cmtauthor1', email: 'cmtauthor1@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Article For Comment',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      const commenterRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'cmtcommenter1', email: 'cmtcommenter1@test.com', password: 'password123' } })
        .expect(201)

      const commenterToken = commenterRes.body.user.token

      const response = await request(app.getHttpServer())
        .post(`/api/articles/${slug}/comments`)
        .set('Authorization', `Token ${commenterToken}`)
        .send({ comment: { body: 'This is a great article!' } })
        .expect(201)

      expect(response.body).toHaveProperty('comment')
      expect(response.body.comment).toHaveProperty('id')
      expect(response.body.comment).toHaveProperty('body', 'This is a great article!')
      expect(response.body.comment).toHaveProperty('createdAt')
      expect(response.body.comment).toHaveProperty('updatedAt')
      expect(response.body.comment).toHaveProperty('author')
      expect(response.body.comment.author).toHaveProperty('username', 'cmtcommenter1')
    })

    it('should return 422 when comment body is blank', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'cmtauthor2', email: 'cmtauthor2@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Article For Invalid Comment',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createRes.body.article.slug

      const response = await request(app.getHttpServer())
        .post(`/api/articles/${slug}/comments`)
        .set('Authorization', `Token ${authorToken}`)
        .send({ comment: { body: '' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .post('/api/articles/some-slug/comments')
        .send({ comment: { body: 'Some comment' } })
        .expect(401)
    })

    it('should return 404 when article does not exist', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'cmt404user', email: 'cmt404user@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      await request(app.getHttpServer())
        .post('/api/articles/non-existent-slug/comments')
        .set('Authorization', `Token ${token}`)
        .send({ comment: { body: 'Some comment' } })
        .expect(404)
    })
  })
})
