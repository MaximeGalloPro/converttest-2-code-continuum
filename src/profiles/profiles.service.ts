import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  private formatProfile(user: any, isFollowing: boolean) {
    return {
      profile: {
        username: user.username,
        bio: user.bio,
        image: user.image,
        following: isFollowing,
      },
    }
  }

  async getProfile(username: string, currentUserId?: number) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      include: { followers: true },
    })
    if (!user) throw new NotFoundException('Profile not found')

    const isFollowing = currentUserId
      ? user.followers.some((u) => u.id === currentUserId)
      : false

    return this.formatProfile(user, isFollowing)
  }

  async followUser(username: string, currentUserId: number) {
    const user = await this.prisma.user.findUnique({ where: { username } })
    if (!user) throw new NotFoundException('Profile not found')

    await this.prisma.user.update({
      where: { id: currentUserId },
      data: { following: { connect: { id: user.id } } },
    })

    return this.getProfile(username, currentUserId)
  }

  async unfollowUser(username: string, currentUserId: number) {
    const user = await this.prisma.user.findUnique({ where: { username } })
    if (!user) throw new NotFoundException('Profile not found')

    await this.prisma.user.update({
      where: { id: currentUserId },
      data: { following: { disconnect: { id: user.id } } },
    })

    return this.getProfile(username, currentUserId)
  }
}
