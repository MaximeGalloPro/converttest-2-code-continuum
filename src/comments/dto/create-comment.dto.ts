import { IsNotEmpty, IsString } from 'class-validator'
import { Type } from 'class-transformer'
import { ValidateNested } from 'class-validator'

export class CreateCommentDto {
  @IsString()
  @IsNotEmpty()
  body!: string
}

export class CreateCommentBodyDto {
  @ValidateNested()
  @Type(() => CreateCommentDto)
  comment!: CreateCommentDto
}
