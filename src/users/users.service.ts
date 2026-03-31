import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'
import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async create(data: { email: string; username: string; password: string }) {
    const errors: Record<string, string[]> = {}

    const existingEmail = await this.prisma.user.findUnique({ where: { email: data.email } })
    if (existingEmail) {
      errors['email'] = ['email already taken']
    }

    const existingUsername = await this.prisma.user.findUnique({ where: { username: data.username } })
    if (existingUsername) {
      errors['username'] = ['username already taken']
    }

    if (Object.keys(errors).length > 0) {
      throw new HttpException({ errors }, 422)
    }

    const hashedPassword = await bcrypt.hash(data.password, 10)

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        username: data.username,
        password: hashedPassword,
      },
    })

    const token = this.jwtService.sign({
      sub: user.id,
      username: user.username,
      email: user.email,
    })

    return {
      user: {
        email: user.email,
        username: user.username,
        bio: user.bio,
        image: user.image,
        token,
      },
    }
  }

  async getMe(userId: number) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } })

    const token = this.jwtService.sign({
      sub: user.id,
      username: user.username,
      email: user.email,
    })

    return {
      user: {
        email: user.email,
        username: user.username,
        bio: user.bio,
        image: user.image,
        token,
      },
    }
  }

  async login(data: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: data.email } })

    if (!user) {
      throw new UnauthorizedException('Invalid credentials')
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.password)
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials')
    }

    const token = this.jwtService.sign({
      sub: user.id,
      username: user.username,
      email: user.email,
    })

    return {
      user: {
        email: user.email,
        username: user.username,
        bio: user.bio,
        image: user.image,
        token,
      },
    }
  }

  async update(
    userId: number,
    data: { email?: string; username?: string; password?: string; bio?: string; image?: string | null },
  ) {
    const updateData: Record<string, unknown> = {}

    if (data.email !== undefined) updateData['email'] = data.email
    if (data.username !== undefined) updateData['username'] = data.username
    if (data.bio !== undefined) updateData['bio'] = data.bio
    if (data.image !== undefined) updateData['image'] = data.image
    if (data.password !== undefined) {
      updateData['password'] = await bcrypt.hash(data.password, 10)
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    })

    const token = this.jwtService.sign({
      sub: user.id,
      username: user.username,
      email: user.email,
    })

    return {
      user: {
        email: user.email,
        username: user.username,
        bio: user.bio,
        image: user.image,
        token,
      },
    }
  }
}
