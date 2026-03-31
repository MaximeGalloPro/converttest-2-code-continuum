import { IsInt, IsOptional, IsString, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class GetArticlesListQueryDto {
  @IsOptional()
  @IsString()
  tag?: string

  @IsOptional()
  @IsString()
  author?: string

  @IsOptional()
  @IsString()
  favorited?: string

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  limit?: number = 20

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0
}
