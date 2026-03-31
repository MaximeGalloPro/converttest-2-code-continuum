import { Body, Controller, Get, HttpCode, Post, Put, Request, UseGuards } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { CreateUserBodyDto } from './dto/create-user.dto.js'
import { LoginBodyDto } from './dto/login.dto.js'
import { UpdateUserBodyDto } from './dto/update-user.dto.js'
import { UsersService } from './users.service.js'

@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('api/users')
  async create(@Body() body: CreateUserBodyDto) {
    return this.usersService.create(body.user)
  }

  @Post('api/users/login')
  @HttpCode(200)
  async login(@Body() body: LoginBodyDto) {
    return this.usersService.login(body.user)
  }

  @Get('api/user')
  @UseGuards(AuthGuard('jwt'))
  async getMe(@Request() req: any) {
    return this.usersService.getMe(req.user.id)
  }

  @Put('api/user')
  @UseGuards(AuthGuard('jwt'))
  async update(@Body() body: UpdateUserBodyDto, @Request() req: any) {
    return this.usersService.update(req.user.id, body.user)
  }
}
