import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../types';

/**
 * Middleware to log API requests to database
 */
export const apiLogger = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const startTime = Date.now();
  const originalSend = res.send;

  // Capture response body
  let responseBody: any = null;

  res.send = function (body: any) {
    responseBody = body;
    return originalSend.call(this, body);
  };

  res.on('finish', async () => {
    try {
      const durationMs = Date.now() - startTime;
      const userId = (req as AuthRequest).user?.id || null;
      const ipAddress = req.ip || req.socket.remoteAddress || null;
      const userAgent = req.get('user-agent') || null;

      // Parse request body (limit size to avoid storing huge payloads)
      let requestBody: any = null;
      if (req.body && Object.keys(req.body).length > 0) {
        const bodyStr = JSON.stringify(req.body);
        if (bodyStr.length < 10000) { // Only log if less than 10KB
          requestBody = req.body;
        }
      }

      // Parse response body
      let parsedResponseBody: any = null;
      if (responseBody) {
        try {
          const responseStr = typeof responseBody === 'string' 
            ? responseBody 
            : JSON.stringify(responseBody);
          if (responseStr.length < 10000) { // Only log if less than 10KB
            parsedResponseBody = typeof responseBody === 'string' 
              ? JSON.parse(responseBody) 
              : responseBody;
          }
        } catch {
          // Response is not JSON, skip
        }
      }

      // Log to database (non-blocking)
      prisma.apiLog
        .create({
          data: {
            userId,
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            durationMs,
            ipAddress,
            userAgent,
            requestBody: requestBody || undefined,
            responseBody: parsedResponseBody || undefined,
          },
        })
        .catch((error) => {
          // Silently fail if logging fails (don't break the API)
          if (process.env.NODE_ENV === 'development') {
            console.error('Failed to log API request:', error);
          }
        });
    } catch (error) {
      // Silently fail if logging fails
      if (process.env.NODE_ENV === 'development') {
        console.error('API logger error:', error);
      }
    }
  });

  next();
};

