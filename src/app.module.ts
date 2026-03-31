import { Module, ValidationPipe, HttpException } from '@nestjs/common'
import { APP_FILTER, APP_PIPE } from '@nestjs/core'
import type { ValidationError } from 'class-validator'
import { PrismaModule } from './prisma/prisma.module.js'
import { AuthModule } from './auth/auth.module.js'
import { UsersModule } from './users/users.module.js'
import { ArticlesModule } from './articles/articles.module.js'
import { TagsModule } from './tags/tags.module.js'
import { CommentsModule } from './comments/comments.module.js'
import { ProfilesModule } from './profiles/profiles.module.js'
import { HealthModule } from './health/health.module.js'
import { FavoriteArticleModule } from './favoritearticle/favoritearticle.module.js'
import { UnfavoriteArticleModule } from './unfavoritearticle/unfavoritearticle.module.js'
import { HttpExceptionFilter } from './common/filters/validation-exception.filter.js'

function flattenValidationErrors(errors: ValidationError[]): Record<string, string[]> {
  const result: Record<string, string[]> = {}

  function process(errs: ValidationError[]) {
    for (const error of errs) {
      if (error.children && error.children.length > 0) {
        process(error.children)
      }
      if (error.constraints) {
        result[error.property] = Object.values(error.constraints)
      }
    }
  }

  process(errors)
  return result
}

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsersModule,
    ArticlesModule,
    TagsModule,
    CommentsModule,
    ProfilesModule,
    HealthModule,
    FavoriteArticleModule,
    UnfavoriteArticleModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        transform: true,
        exceptionFactory: (errors) => {
          const formattedErrors = flattenValidationErrors(errors)
          return new HttpException({ errors: formattedErrors }, 422)
        },
      }),
    },
  ],
})
export class AppModule {}
