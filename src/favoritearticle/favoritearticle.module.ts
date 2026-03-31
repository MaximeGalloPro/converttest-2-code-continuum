import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { FavoriteArticleController } from './favoritearticle.controller.js'
import { FavoriteArticleService } from './favoritearticle.service.js'

@Module({
  imports: [AuthModule],
  controllers: [FavoriteArticleController],
  providers: [FavoriteArticleService],
})
export class FavoriteArticleModule {}
