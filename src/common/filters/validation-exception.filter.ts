import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { Response } from 'express'

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const status = exception.getStatus()
    const exceptionResponse = exception.getResponse()

    if (
      (exception instanceof BadRequestException ||
        exception instanceof UnprocessableEntityException) &&
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse
    ) {
      const messages = (exceptionResponse as any).message
      if (Array.isArray(messages)) {
        const errors: Record<string, string[]> = {}
        for (const msg of messages) {
          if (typeof msg === 'object' && msg.property && msg.constraints) {
            const field = msg.property
            errors[field] = Object.values(msg.constraints)
          } else if (typeof msg === 'string') {
            const match = msg.match(/^(\w+)\s+(.+)$/)
            if (match) {
              const field = match[1]
              if (!errors[field]) errors[field] = []
              errors[field].push(match[2])
            } else {
              if (!errors['general']) errors['general'] = []
              errors['general'].push(msg)
            }
          }
        }
        return response.status(422).json({ errors })
      }
    }

    if (
      exception instanceof UnprocessableEntityException &&
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'errors' in exceptionResponse
    ) {
      return response.status(422).json(exceptionResponse)
    }

    response.status(status).json(
      typeof exceptionResponse === 'object'
        ? exceptionResponse
        : { message: exceptionResponse }
    )
  }
}
