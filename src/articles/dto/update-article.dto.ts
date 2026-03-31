import { IsOptional, IsString, IsNotEmpty } from 'class-validator'
import { Type } from 'class-transformer'
import { ValidateNested } from 'class-validator'

export class UpdateArticleDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  title?: string

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  description?: string

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  body?: string
}

export class UpdateArticleBodyDto {
  @ValidateNested()
  @Type(() => UpdateArticleDto)
  article!: UpdateArticleDto
}
