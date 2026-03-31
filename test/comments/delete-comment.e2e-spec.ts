import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Comment/DeleteCommentController.php

describe('DeleteCommentController (e2e)', () => {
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

  describe('DELETE /api/articles/:slug/comments/:id', () => {
    it('should delete a comment when requested by its author (204 No Content)', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'delcmtauthor1', email: 'delcmtauthor1@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createArticleRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Article For Comment Deletion',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createArticleRes.body.article.slug

      const createCommentRes = await request(app.getHttpServer())
        .post(`/api/articles/${slug}/comments`)
        .set('Authorization', `Token ${authorToken}`)
        .send({ comment: { body: 'Comment to delete' } })
        .expect(201)

      const commentId = createCommentRes.body.comment.id

      await request(app.getHttpServer())
        .delete(`/api/articles/${slug}/comments/${commentId}`)
        .set('Authorization', `Token ${authorToken}`)
        .expect(204)

      // Verify comment is gone
      const listRes = await request(app.getHttpServer())
        .get(`/api/articles/${slug}/comments`)
        .expect(200)

      const deletedComment = listRes.body.comments.find((c: any) => c.id === commentId)
      expect(deletedComment).toBeUndefined()
    })

    it('should return 403 when a non-author tries to delete the comment', async () => {
      const authorRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'delcmtowner1', email: 'delcmtowner1@test.com', password: 'password123' } })
        .expect(201)

      const authorToken = authorRes.body.user.token

      const createArticleRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authorToken}`)
        .send({
          article: {
            title: 'Article Protected Comment',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const slug = createArticleRes.body.article.slug

      const createCommentRes = await request(app.getHttpServer())
        .post(`/api/articles/${slug}/comments`)
        .set('Authorization', `Token ${authorToken}`)
        .send({ comment: { body: 'Protected comment' } })
        .expect(201)

      const commentId = createCommentRes.body.comment.id

      const otherRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'delcmtother1', email: 'delcmtother1@test.com', password: 'password123' } })
        .expect(201)

      const otherToken = otherRes.body.user.token

      await request(app.getHttpServer())
        .delete(`/api/articles/${slug}/comments/${commentId}`)
        .set('Authorization', `Token ${otherToken}`)
        .expect(403)
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .delete('/api/articles/some-slug/comments/1')
        .expect(401)
    })
  })
})
