import type { NextFunction, Response } from 'express';
import type { AuthedRequest, ApiMiddleware } from '../types/apiRouteContext.js';

export function asyncHandler(
  handler: (req: AuthedRequest, res: Response) => Promise<void>,
): ApiMiddleware {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    void handler(req, res).catch(next);
  };
}
