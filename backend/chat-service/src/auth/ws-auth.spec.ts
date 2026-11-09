import { JwtService } from '@nestjs/jwt';
import { createWsOnConnect } from './ws-auth';

describe('WebSocket Authentication', () => {
    let jwtService: jest.Mocked<JwtService>;
    let onConnect: ReturnType<typeof createWsOnConnect>;

    beforeEach(() => {
        jwtService = {
            verifyAsync: jest.fn(),
        } as unknown as jest.Mocked<JwtService>;

        onConnect = createWsOnConnect(jwtService);
    });

    it('should accept a valid token and attach the user to connection context', async () => {
        jwtService.verifyAsync.mockResolvedValue({
            sub: 16,
            username: 'testuser',
            email: 'test@example.com',
        });

        const context = {
            connectionParams: {
                Authorization: 'Bearer valid-token',
            },
            extra: {},
        };

        await expect(onConnect(context)).resolves.toBeUndefined();

        expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid-token');
        expect(context.extra).toEqual({
            user: {
                userId: 16,
                username: 'testuser',
                email: 'test@example.com',
            },
        });
    });

    it('should reject an invalid token', async () => {
        jwtService.verifyAsync.mockRejectedValue(new Error('Invalid token'));

        const context = {
            connectionParams: {
                Authorization: 'Bearer invalid-token',
            },
            extra: {},
        };

        await expect(onConnect(context)).resolves.toBe(false);
    });

    it('should reject an expired token', async () => {
        jwtService.verifyAsync.mockRejectedValue(
            new Error('Token expired'),
        );

        const context = {
            connectionParams: {
                Authorization: 'Bearer expired-token',
            },
            extra: {},
        };

        await expect(onConnect(context)).resolves.toBe(false);
    });

    it('should reject a connection without a token', async () => {
        const context = {
            connectionParams: {},
            extra: {},
        };

        await expect(onConnect(context)).resolves.toBe(false);

        expect(jwtService.verifyAsync).not.toHaveBeenCalled();
    });
});