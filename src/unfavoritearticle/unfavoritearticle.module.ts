import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { UnfavoriteArticleController } from './unfavoritearticle.controller.js'
import { UnfavoriteArticleService } from './unfavoritearticle.service.js'

@Module({
  imports: [AuthModule],
  controllers: [UnfavoriteArticleController],
  providers: [UnfavoriteArticleService],
})
export class UnfavoriteArticleModule {}
