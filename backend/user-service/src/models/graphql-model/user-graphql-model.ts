import { Field, ID, ObjectType, InputType } from '@nestjs/graphql';

@ObjectType()
export class UserType {
  @Field(() => ID)
    id!: number;

  @Field()
    username!: string;

  @Field()
    displayName!: string;

  @Field(() => String, {nullable: true })
    email!: string | null;

  @Field()
    createdAt!: Date;

  @Field()
    updatedAt!: Date;  
}

@InputType()
export class CreateUserInput {
  @Field()
  username!: string;

  @Field()
  displayName!: string;

  @Field({ nullable: true})
  email?: string;

  @Field()
  password!: string;
}

@InputType()
export class LoginInput {
  @Field()
  username!: string;

  @Field({ nullable: true})
  email?: string;

  @Field()
  password!: string;
}

@ObjectType()
export class LoginResponse {
  @Field()
  accessToken!: string;

  @Field(() => UserType)
  user!: UserType;
}
