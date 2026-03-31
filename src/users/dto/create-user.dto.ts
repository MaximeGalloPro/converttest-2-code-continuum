import { IsEmail, IsNotEmpty, IsString, MinLength, MaxLength, ValidateNested } from 'class-validator'
import { Type } from 'class-transformer'

export class CreateUserDto {
  @IsNotEmpty()
  @IsEmail()
  email!: string

  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  password!: string

  @IsNotEmpty()
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  username!: string
}

export class CreateUserBodyDto {
  @ValidateNested()
  @Type(() => CreateUserDto)
  user!: CreateUserDto
}
