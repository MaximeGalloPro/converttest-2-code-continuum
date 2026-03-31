import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Entity/Comment.php
// Validations: body:NotBlank

describe('Comment entity validations', () => {
  let app: INestApplication
  let authToken: string
  let articleSlug: string

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()
    app = moduleFixture.createNestApplication()
    await app.init()

    // Register a user
    const registerRes = await request(app.getHttpServer())
      .post('/api/users')
      .send({ user: { username: 'commentmodeluser', email: 'commentmodeluser@test.com', password: 'password123' } })

    authToken = registerRes.body.user?.token

    // Create an article to comment on
    const articleRes = await request(app.getHttpServer())
      .post('/api/articles')
      .set('Authorization', `Token ${authToken}`)
      .send({
        article: {
          title: 'Article For Comment Model Tests',
          description: 'Description',
          body: 'Body',
        },
      })

    articleSlug = articleRes.body.article?.slug
  })

  afterAll(async () => {
    await app.close()
  })

  describe('body:NotBlank', () => {
    it('should reject comment creation when body is blank', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/articles/${articleSlug}/comments`)
        .set('Authorization', `Token ${authToken}`)
        .send({ comment: { body: '' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('body')
    })

    it('should reject comment creation when body is missing', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/articles/${articleSlug}/comments`)
        .set('Authorization', `Token ${authToken}`)
        .send({ comment: {} })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should accept comment creation with a non-blank body', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/articles/${articleSlug}/comments`)
        .set('Authorization', `Token ${authToken}`)
        .send({ comment: { body: 'This is a valid comment body.' } })
        .expect(201)

      expect(response.body).toHaveProperty('comment')
      expect(response.body.comment).toHaveProperty('body', 'This is a valid comment body.')
    })
  })
})
