import { IsEmail, IsOptional, IsString, IsUrl, MaxLength, MinLength, ValidateIf, ValidateNested } from 'class-validator'
import { Type } from 'class-transformer'

export class UpdateUserDto {
  @IsOptional()
  @IsEmail({}, { message: 'email must be a valid email address' })
  email?: string

  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'password must be at least 8 characters' })
  password?: string

  @IsOptional()
  @IsString()
  @MaxLength(20, { message: 'username must be at most 20 characters' })
  username?: string

  @IsOptional()
  @IsString()
  bio?: string

  @ValidateIf((o) => o.image !== null && o.image !== undefined)
  @IsUrl({}, { message: 'image must be a valid URL' })
  @IsOptional()
  image?: string | null
}

export class UpdateUserBodyDto {
  @ValidateNested()
  @Type(() => UpdateUserDto)
  user!: UpdateUserDto
}
