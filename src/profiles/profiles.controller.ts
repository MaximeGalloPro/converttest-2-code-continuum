import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  UseGuards,
  Request,
  HttpCode,
} from '@nestjs/common'
import { ProfilesService } from './profiles.service.js'
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js'
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard.js'

@Controller('api/profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get(':username')
  @UseGuards(OptionalJwtAuthGuard)
  async getProfile(@Request() req: any, @Param('username') username: string) {
    return this.profilesService.getProfile(username, req.user?.id)
  }

  @Post(':username/follow')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async followUser(@Request() req: any, @Param('username') username: string) {
    return this.profilesService.followUser(username, req.user.id)
  }

  @Delete(':username/follow')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async unfollowUser(@Request() req: any, @Param('username') username: string) {
    return this.profilesService.unfollowUser(username, req.user.id)
  }
}
