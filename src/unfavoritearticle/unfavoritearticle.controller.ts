import { Controller, Delete, HttpCode, Param, Request, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js'
import { UnfavoriteArticleService } from './unfavoritearticle.service.js'

@Controller('api/articles')
export class UnfavoriteArticleController {
  constructor(private readonly unfavoriteArticleService: UnfavoriteArticleService) {}

  @Delete(':slug/favorite')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async unfavorite(@Param('slug') slug: string, @Request() req: any) {
    return this.unfavoriteArticleService.unfavorite(slug, req.user.id)
  }
}
