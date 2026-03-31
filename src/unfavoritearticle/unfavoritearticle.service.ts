import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class UnfavoriteArticleService {
  constructor(private readonly prisma: PrismaService) {}

  async unfavorite(slug: string, userId: number) {
    const article = await this.prisma.article.findUnique({
      where: { slug },
      include: {
        tags: true,
        author: {
          select: { username: true, bio: true, image: true },
        },
        favoritedBy: {
          where: { id: userId },
          select: { id: true },
        },
        _count: { select: { favoritedBy: true } },
      },
    })

    if (!article) {
      throw new NotFoundException('Article not found')
    }

    const alreadyFavorited = article.favoritedBy.length > 0

    if (alreadyFavorited) {
      await this.prisma.article.update({
        where: { slug },
        data: {
          favoritedBy: {
            disconnect: { id: userId },
          },
        },
      })
    }

    const favoritesCount = alreadyFavorited
      ? article._count.favoritedBy - 1
      : article._count.favoritedBy

    return {
      article: {
        slug: article.slug,
        title: article.title,
        description: article.description,
        body: article.body,
        tagList: article.tags.map((t) => t.name),
        createdAt: article.createdAt,
        updatedAt: article.updatedAt,
        favorited: false,
        favoritesCount,
        author: article.author,
      },
    }
  }
}
