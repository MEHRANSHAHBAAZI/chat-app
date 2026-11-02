import { JwtService } from '@nestjs/jwt';

export function createWsOnConnect(jwtService: JwtService) {
  return async (context: any): Promise<boolean | void> => {
    const authorization =
      context.connectionParams?.Authorization ??
      context.connectionParams?.authorization;

    if (
      typeof authorization !== 'string' ||
      !authorization.startsWith('Bearer ')
    ) {
      return false;
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return false;
    }

    try {
      const payload = await jwtService.verifyAsync(token);

      if (
        typeof payload.sub !== 'number' ||
        !Number.isFinite(payload.sub)
      ) {
        return false;
      }

      context.extra.user = {
        userId: payload.sub,
        username: payload.username,
        email: payload.email,
      };
    } catch {
      return false;
    }
  };
}