import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AppModule } from '../src/app.module.js'

// Source: /input/src/Entity/User.php
// Validations: email:NotBlank, email:Email, email:UniqueEntity, password:NotBlank,
//              password:Length(min=8), username:NotBlank, username:Length(min=1, max=20),
//              username:UniqueEntity, image:Url

describe('User entity validations', () => {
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

  describe('email:NotBlank', () => {
    it('should reject registration when email is blank', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'blankemail', email: '', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('email')
    })
  })

  describe('email:Email', () => {
    it('should reject registration with an invalid email format', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'bademailformat', email: 'not-an-email', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('email')
    })

    it('should reject an email without domain', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'bademailformat2', email: 'user@', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
    })
  })

  describe('email:UniqueEntity', () => {
    it('should reject duplicate email on registration', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'uniqueemail1', email: 'duplicate@test.com', password: 'password123' } })
        .expect(201)

      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'uniqueemail2', email: 'duplicate@test.com', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('email')
    })
  })

  describe('password:NotBlank', () => {
    it('should reject registration when password is blank', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'blankpwd', email: 'blankpwd@test.com', password: '' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('password')
    })
  })

  describe('password:Length(min=8)', () => {
    it('should reject registration when password is shorter than 8 characters', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'shortpwd', email: 'shortpwd@test.com', password: '1234567' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('password')
    })

    it('should accept a password with exactly 8 characters', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'exactpwd', email: 'exactpwd@test.com', password: '12345678' } })
        .expect(201)
    })
  })

  describe('username:NotBlank', () => {
    it('should reject registration when username is blank', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: '', email: 'blankusr@test.com', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('username')
    })
  })

  describe('username:Length(min=1, max=20)', () => {
    it('should reject registration when username exceeds 20 characters', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'this-username-is-too-long-exceeding-limit', email: 'longname@test.com', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('username')
    })

    it('should accept a username with exactly 20 characters', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'exacttwentycharauser', email: 'exact20@test.com', password: 'password123' } })
        .expect(201)
    })

    it('should accept a username with 1 character', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'a', email: 'onechar@test.com', password: 'password123' } })
        .expect(201)
    })
  })

  describe('username:UniqueEntity', () => {
    it('should reject duplicate username on registration', async () => {
      await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'dupusrname', email: 'dupusr1@test.com', password: 'password123' } })
        .expect(201)

      const response = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'dupusrname', email: 'dupusr2@test.com', password: 'password123' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('username')
    })
  })

  describe('image:Url', () => {
    it('should reject an invalid URL for image on user update', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'imgvalid1', email: 'imgvalid1@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      const response = await request(app.getHttpServer())
        .put('/api/user')
        .set('Authorization', `Token ${token}`)
        .send({ user: { image: 'not-a-valid-url' } })
        .expect(422)

      expect(response.body).toHaveProperty('errors')
      expect(response.body.errors).toHaveProperty('image')
    })

    it('should accept a valid URL for image on user update', async () => {
      const registerRes = await request(app.getHttpServer())
        .post('/api/users')
        .send({ user: { username: 'imgvalid2', email: 'imgvalid2@test.com', password: 'password123' } })
        .expect(201)

      const token = registerRes.body.user.token

      await request(app.getHttpServer())
        .put('/api/user')
        .set('Authorization', `Token ${token}`)
        .send({ user: { image: 'https://example.com/avatar.jpg' } })
        .expect(200)
    })
  })
})
