import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Article/CreateArticleController.php

describe('CreateArticleController (e2e)', () => {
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

  describe('POST /api/articles', () => {
    it('should create an article when authenticated with valid data', async () => {
      // First register and login to get a token
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'author1', email: 'author1@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Test Article',
            description: 'A test description',
            body: 'A test body',
            tagList: ['nestjs', 'testing'],
          },
        })
        .expect(201)

      expect(response.body).toHaveProperty('article')
      expect(response.body.article).toHaveProperty('title', 'Test Article')
      expect(response.body.article).toHaveProperty('slug')
      expect(response.body.article).toHaveProperty('description', 'A test description')
      expect(response.body.article).toHaveProperty('body', 'A test body')
      expect(response.body.article).toHaveProperty('tagList')
      expect(response.body.article.tagList).toContain('nestjs')
      expect(response.body.article).toHaveProperty('author')
    })

    it('should return 422 when required fields are missing', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'author2', email: 'author2@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({ article: {} })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .post('/api/articles')
        .send({
          article: {
            title: 'Test Article',
            description: 'A test description',
            body: 'A test body',
          },
        })
        .expect(401)
    })
  })
})
