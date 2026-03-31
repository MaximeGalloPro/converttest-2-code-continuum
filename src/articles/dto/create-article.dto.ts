import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator'
import { Type } from 'class-transformer'
import { ValidateNested } from 'class-validator'

export class CreateArticleDto {
  @IsString()
  @IsNotEmpty()
  title!: string

  @IsString()
  @IsNotEmpty()
  description!: string

  @IsString()
  @IsNotEmpty()
  body!: string

  @IsArray()
  @IsOptional()
  tagList?: string[]
}

export class CreateArticleBodyDto {
  @ValidateNested()
  @Type(() => CreateArticleDto)
  article!: CreateArticleDto
}
