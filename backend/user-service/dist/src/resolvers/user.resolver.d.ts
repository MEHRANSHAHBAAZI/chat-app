import { UserType } from '../models/graphql-model/user-graphql-model';
import { UserService } from '../services/user.service';
export declare class UserResolver {
    private readonly userService;
    constructor(userService: UserService);
    getUsers(): Promise<UserType[]>;
}
