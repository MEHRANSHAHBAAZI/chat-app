import { PrismaService } from './prisma.service';
export declare class UserService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    health(): {
        status: number;
    };
    findAll(): Promise<{
        id: number;
        username: string;
        displayName: string;
        email: string | null;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
}
