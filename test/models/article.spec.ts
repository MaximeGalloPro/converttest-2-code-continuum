import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Entity/Article.php
// Validations: title:NotBlank, description:NotBlank, body:NotBlank, slug:UniqueEntity

describe('Article entity validations', () => {
  let app: INestApplication
  let authToken: string

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()
    app = moduleFixture.createNestApplication()
    await app.init()

    // Register a user for article tests
    const registerRes = await request(app.getHttpServer())
      .post('/api/users')
      .send({ user: { username: 'articlemodeluser', email: 'articlemodeluser@test.com', password: 'password123' } })

    authToken = registerRes.body.user?.token
  })

  afterAll(async () => {
    await app.close()
  })

  describe('title:NotBlank', () => {
    it('should reject article creation when title is blank', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            title: '',
            description: 'Some description',
            body: 'Some body',
          },
        })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('title')
    })

    it('should reject article creation when title is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            description: 'Some description',
            body: 'Some body',
          },
        })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })
  })

  describe('description:NotBlank', () => {
    it('should reject article creation when description is blank', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            title: 'Valid Title',
            description: '',
            body: 'Some body',
          },
        })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('description')
    })

    it('should reject article creation when description is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            title: 'Valid Title',
            body: 'Some body',
          },
        })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })
  })

  describe('body:NotBlank', () => {
    it('should reject article creation when body is blank', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            title: 'Valid Title',
            description: 'Valid description',
            body: '',
          },
        })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('body')
    })

    it('should reject article creation when body is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            title: 'Valid Title',
            description: 'Valid description',
          },
        })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })
  })

  describe('slug:UniqueEntity', () => {
    it('should generate a unique slug when articles have the same title', async () => {
      const firstRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            title: 'Duplicate Slug Title',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const secondRes = await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            title: 'Duplicate Slug Title',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      // Slugs should be different (one of them should have a suffix)
      expect(firstRes.body.article.slug).not.toBe(secondRes.body.article.slug)
    })
  })
})
