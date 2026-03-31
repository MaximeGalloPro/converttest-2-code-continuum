import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(authorId: number, articleSlug: string, data: { body: string }) {
    const article = await this.prisma.article.findUnique({ where: { slug: articleSlug } })
    if (!article) {
      throw new NotFoundException('Article not found')
    }

    const comment = await this.prisma.comment.create({
      data: {
        body: data.body,
        authorId,
        articleId: article.id,
      },
      include: {
        author: {
          select: { username: true, bio: true, image: true },
        },
      },
    })

    return {
      comment: {
        id: comment.id,
        body: comment.body,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
        author: comment.author,
      },
    }
  }

  async list(articleSlug: string, currentUserId?: number) {
    const article = await this.prisma.article.findUnique({ where: { slug: articleSlug } })
    if (!article) {
      throw new NotFoundException('Article not found')
    }

    const comments = await this.prisma.comment.findMany({
      where: { articleId: article.id },
      include: {
        author: {
          select: { id: true, username: true, bio: true, image: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const followedIds = new Set<number>()
    if (currentUserId) {
      const currentUser = await this.prisma.user.findUnique({
        where: { id: currentUserId },
        select: { following: { select: { id: true } } },
      })
      currentUser?.following.forEach((u) => followedIds.add(u.id))
    }

    return {
      comments: comments.map((comment) => ({
        id: comment.id,
        body: comment.body,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
        author: {
          username: comment.author.username,
          bio: comment.author.bio,
          image: comment.author.image,
          following: followedIds.has(comment.author.id),
        },
      })),
    }
  }

  async deleteComment(commentId: number, currentUserId: number) {
    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } })
    if (!comment) {
      throw new NotFoundException('Comment not found')
    }

    if (comment.authorId !== currentUserId) {
      throw new ForbiddenException('You are not the author of this comment')
    }

    await this.prisma.comment.delete({ where: { id: commentId } })
  }
}
