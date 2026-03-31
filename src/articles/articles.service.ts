import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class ArticlesService {
  constructor(private readonly prisma: PrismaService) {}

  private generateSlug(title: string): string {
    const base = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
    const random = Math.random().toString(36).substring(2, 7)
    return `${base}-${Date.now()}-${random}`
  }

  private async generateUniqueSlug(title: string): Promise<string> {
    let slug = this.generateSlug(title)
    while (await this.prisma.article.findUnique({ where: { slug } })) {
      slug = this.generateSlug(title)
    }
    return slug
  }

  async create(
    authorId: number,
    data: { title: string; description: string; body: string; tagList?: string[] },
  ) {
    const slug = await this.generateUniqueSlug(data.title)

    // Use connectOrCreate to ensure tag uniqueness
    const tagConnectOrCreate = (data.tagList ?? []).map((name) => ({
      where: { name },
      create: { name },
    }))

    const article = await this.prisma.article.create({
      data: {
        title: data.title,
        slug,
        description: data.description,
        body: data.body,
        authorId,
        tags: {
          connectOrCreate: tagConnectOrCreate,
        },
      },
      include: {
        tags: true,
        author: {
          select: { username: true, bio: true, image: true },
        },
      },
    })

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
        favoritesCount: 0,
        author: article.author,
      },
    }
  }

  async findBySlug(slug: string) {
    const article = await this.prisma.article.findUnique({
      where: { slug },
      include: {
        tags: true,
        author: {
          select: { username: true, bio: true, image: true },
        },
      },
    })

    if (!article) {
      throw new NotFoundException('Article not found')
    }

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
        favoritesCount: 0,
        author: article.author,
      },
    }
  }

  async findAll(query: {
    tag?: string
    author?: string
    favorited?: string
    limit?: number
    offset?: number
  }) {
    const limit = query.limit ?? 20
    const offset = query.offset ?? 0

    const where: any = {}

    if (query.tag) {
      where.tags = { some: { name: query.tag } }
    }

    if (query.author) {
      where.author = { username: query.author }
    }

    if (query.favorited) {
      where.favoritedBy = { some: { username: query.favorited } }
    }

    const [articles, articlesCount] = await Promise.all([
      this.prisma.article.findMany({
        where,
        skip: offset,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tags: true,
          author: {
            select: { username: true, bio: true, image: true },
          },
          _count: { select: { favoritedBy: true } },
        },
      }),
      this.prisma.article.count({ where }),
    ])

    return {
      articles: articles.map((article) => ({
        slug: article.slug,
        title: article.title,
        description: article.description,
        body: article.body,
        tagList: article.tags.map((t) => t.name),
        createdAt: article.createdAt,
        updatedAt: article.updatedAt,
        favorited: false,
        favoritesCount: article._count.favoritedBy,
        author: article.author,
      })),
      articlesCount,
    }
  }

  async getFeed(
    userId: number,
    query: { limit?: number; offset?: number },
  ) {
    const limit = query.limit ?? 20
    const offset = query.offset ?? 0

    const where = {
      author: {
        followers: {
          some: { id: userId },
        },
      },
    }

    const [articles, articlesCount] = await Promise.all([
      this.prisma.article.findMany({
        where,
        skip: offset,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tags: true,
          author: {
            select: { username: true, bio: true, image: true },
          },
          _count: { select: { favoritedBy: true } },
        },
      }),
      this.prisma.article.count({ where }),
    ])

    return {
      articles: articles.map((article) => ({
        slug: article.slug,
        title: article.title,
        description: article.description,
        body: article.body,
        tagList: article.tags.map((t) => t.name),
        createdAt: article.createdAt,
        updatedAt: article.updatedAt,
        favorited: false,
        favoritesCount: article._count.favoritedBy,
        author: article.author,
      })),
      articlesCount,
    }
  }

  async update(
    slug: string,
    userId: number,
    data: { title?: string; description?: string; body?: string },
  ) {
    const article = await this.prisma.article.findUnique({
      where: { slug },
      include: {
        tags: true,
        author: {
          select: { username: true, bio: true, image: true },
        },
      },
    })

    if (!article) {
      throw new NotFoundException('Article not found')
    }

    if (article.authorId !== userId) {
      throw new ForbiddenException('You are not the author of this article')
    }

    const newSlug = data.title ? this.generateSlug(data.title) : slug

    const updated = await this.prisma.article.update({
      where: { slug },
      data: {
        title: data.title ?? article.title,
        description: data.description ?? article.description,
        body: data.body ?? article.body,
        slug: newSlug,
      },
      include: {
        tags: true,
        author: {
          select: { username: true, bio: true, image: true },
        },
      },
    })

    return {
      article: {
        slug: updated.slug,
        title: updated.title,
        description: updated.description,
        body: updated.body,
        tagList: updated.tags.map((t) => t.name),
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
        favorited: false,
        favoritesCount: 0,
        author: updated.author,
      },
    }
  }

  async delete(slug: string, userId: number) {
    const article = await this.prisma.article.findUnique({ where: { slug } })

    if (!article) {
      throw new NotFoundException('Article not found')
    }

    if (article.authorId !== userId) {
      throw new ForbiddenException('You are not the author of this article')
    }

    await this.prisma.article.delete({ where: { slug } })
  }
}
