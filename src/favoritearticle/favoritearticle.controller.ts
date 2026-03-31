import { Controller, HttpCode, Param, Post, Request, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js'
import { FavoriteArticleService } from './favoritearticle.service.js'

@Controller('api/articles')
export class FavoriteArticleController {
  constructor(private readonly favoriteArticleService: FavoriteArticleService) {}

  @Post(':slug/favorite')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async favorite(@Param('slug') slug: string, @Request() req: any) {
    return this.favoriteArticleService.favorite(slug, req.user.id)
  }
}
