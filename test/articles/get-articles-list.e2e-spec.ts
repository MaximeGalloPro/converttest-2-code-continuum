import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Controller/Article/GetArticlesListController.php

describe('GetArticlesListController (e2e)', () => {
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

  describe('GET /api/articles', () => {
    it('should return a list of articles without authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/articles')
        .expect(200)

      expect(response.body).toHaveProperty('articles')
      expect(response.body).toHaveProperty('articlesCount')
      expect(Array.isArray(response.body.articles)).toBe(true)
      expect(typeof response.body.articlesCount).toBe('number')
    })

    it('should support pagination with limit and offset', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/articles?limit=5&offset=0')
        .expect(200)

      expect(response.body).toHaveProperty('articles')
      expect(response.body.articles.length).toBeLessThanOrEqual(5)
    })

    it('should filter articles by tag', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/articles?tag=nestjs')
        .expect(200)

      expect(response.body).toHaveProperty('articles')
      response.body.articles.forEach((article: any) => {
        expect(article.tagList).toContain('nestjs')
      })
    })

    it('should filter articles by author', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'listauthor1', email: 'listauthor1@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Author Filtered Article',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const response = await request(app.getHttpServer())
        .get('/api/articles?author=listauthor1')
        .expect(200)

      expect(response.body).toHaveProperty('articles')
      response.body.articles.forEach((article: any) => {
        expect(article.author.username).toBe('listauthor1')
      })
    })

    it('should filter articles by favorited username', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/articles?favorited=someuser')
        .expect(200)

      expect(response.body).toHaveProperty('articles')
      expect(Array.isArray(response.body.articles)).toBe(true)
    })

    it('should return articles with correct structure', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'listcheck1', email: 'listcheck1@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      await request(app.getHttpServer())
        .post('/api/articles')
        .set('Authorization', `Token ${token}`)
        .send({
          article: {
            title: 'Structure Check Article',
            description: 'Description',
            body: 'Body',
          },
        })
        .expect(201)

      const response = await request(app.getHttpServer())
        .get('/api/articles?limit=1')
        .expect(200)

      if (response.body.articles.length > 0) {
        const article = response.body.articles[0]
        expect(article).toHaveProperty('slug')
        expect(article).toHaveProperty('title')
        expect(article).toHaveProperty('description')
        expect(article).toHaveProperty('tagList')
        expect(article).toHaveProperty('createdAt')
        expect(article).toHaveProperty('updatedAt')
        expect(article).toHaveProperty('favorited')
        expect(article).toHaveProperty('favoritesCount')
        expect(article).toHaveProperty('author')
      }
    })
  })
})
