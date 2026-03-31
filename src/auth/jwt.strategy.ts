import { Injectable } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import type { Request } from 'express'

function extractTokenFromHeader(req: Request): string | null {
  const authHeader = req.headers.authorization
  if (!authHeader) return null
  const parts = authHeader.split(' ')
  if (parts.length !== 2 || parts[0] !== 'Token') return null
  return parts[1]
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([extractTokenFromHeader]),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'secret',
    })
  }

  async validate(payload: { sub: number; username: string; email: string }) {
    return { id: payload.sub, username: payload.username, email: payload.email }
  }
}
