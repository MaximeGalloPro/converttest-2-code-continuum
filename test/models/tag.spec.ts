import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Entity/Tag.php
// Validations: name:UniqueEntity

describe('Tag entity validations', () => {
  let app: INestApplication
  let authToken: string

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()
    app = moduleFixture.createNestApplication()
    await app.init()

    // Register a user to create articles with tags
    const registerRes = await request(app.getHttpServer())
      .post('/api/users')
      .send({ user: { username: 'tagmodeluser', email: 'tagmodeluser@test.com', password: 'password123' } })

    authToken = registerRes.body.user?.token
  })

  afterAll(async () => {
    await app.close()
  })

  describe('name:UniqueEntity', () => {
    it('should not create duplicate tags when two articles use the same tag name', async () => {
      const tagName = 'unique-tag-model-test'

      await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            title: 'Article With Tag One',
            description: 'Description',
            body: 'Body',
            tagList: [tagName],
          },
        })
        .expect(201)

      await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${authToken}`)
        .send({
          article: {
            title: 'Article With Tag Two',
            description: 'Description',
            body: 'Body',
            tagList: [tagName],
          },
        })
        .expect(201)

      const tagsRes = await request(app.getHttpServer())
        .get('/api/tags')
        .expect(200)

      // The tag should appear only once in the tags list
      const occurrences = tagsRes.body.tags.filter((t: string) => t === tagName).length
      expect(occurrences).toBe(1)
    })

    it('should list all unique tags correctly', async () => {
      const tagsRes = await request(app.getHttpServer())
        .get('/api/tags')
        .expect(200)

      expect(Array.isArray(tagsRes.body.tags)).toBe(true)

      // No duplicates
      const tags: string[] = tagsRes.body.tags
      const uniqueTags = [...new Set(tags)]
      expect(tags.length).toBe(uniqueTags.length)
    })
  })
})
