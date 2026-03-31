import { Body, Controller, Delete, Get, HttpCode, Param, Post, Request, UseGuards } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { CommentsService } from './comments.service.js'
import { CreateCommentBodyDto } from './dto/create-comment.dto.js'
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard.js'

@Controller('api/articles/:slug/comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  async create(
    @Param('slug') slug: string,
    @Body() body: CreateCommentBodyDto,
    @Request() req: any,
  ) {
    return this.commentsService.create(req.user.id, slug, body.comment)
  }

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  async list(@Param('slug') slug: string, @Request() req: any) {
    const currentUserId = req.user?.id
    return this.commentsService.list(slug, currentUserId)
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(AuthGuard('jwt'))
  async delete(
    @Param('id') id: string,
    @Request() req: any,
  ) {
    await this.commentsService.deleteComment(Number(id), req.user.id)
  }
}
