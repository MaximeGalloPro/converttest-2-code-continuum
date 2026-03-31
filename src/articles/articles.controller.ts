import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query, Request, UseGuards } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { ArticlesService } from './articles.service.js'
import { CreateArticleBodyDto } from './dto/create-article.dto.js'
import { GetArticlesListQueryDto } from './dto/get-articles-list.dto.js'
import { UpdateArticleBodyDto } from './dto/update-article.dto.js'

@Controller('api/articles')
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get()
  async findAll(@Query() query: GetArticlesListQueryDto) {
    return this.articlesService.findAll(query)
  }

  @Post()
  @UseGuards(AuthGuard('jwt'))
  async create(@Body() body: CreateArticleBodyDto, @Request() req: any) {
    return this.articlesService.create(req.user.id, body.article)
  }

  @Get('feed')
  @UseGuards(AuthGuard('jwt'))
  async getFeed(@Query() query: GetArticlesListQueryDto, @Request() req: any) {
    return this.articlesService.getFeed(req.user.id, query)
  }

  @Get(':slug')
  async findOne(@Param('slug') slug: string) {
    return this.articlesService.findBySlug(slug)
  }

  @Put(':slug')
  @UseGuards(AuthGuard('jwt'))
  async update(@Param('slug') slug: string, @Body() body: UpdateArticleBodyDto, @Request() req: any) {
    return this.articlesService.update(slug, req.user.id, body.article)
  }

  @Delete(':slug')
  @HttpCode(200)
  @UseGuards(AuthGuard('jwt'))
  async delete(@Param('slug') slug: string, @Request() req: any) {
    return this.articlesService.delete(slug, req.user.id)
  }
}
