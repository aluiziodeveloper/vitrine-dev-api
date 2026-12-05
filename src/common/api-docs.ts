import { applyDecorators } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { errorResponseSchema } from './error-response.schemas.js';

/** An error answer in the document, with the body of ErrorResponseFilter. */
export function ApiError(status: number, description: string) {
  return ApiResponse({
    status,
    description,
    standardSchema: errorResponseSchema,
  });
}

/** A route of the owner: it asks for the token, or answers 401. */
export function ApiOwner() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiError(401, 'Falta o token do dono, ou ele venceu (RN06)'),
  );
}
