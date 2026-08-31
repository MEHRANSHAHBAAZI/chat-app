import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';
import { IsEmail, IsNotEmpty, IsOptional, MinLength } from 'class-validator';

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
  @IsNotEmpty()
  username!: string;

  @Field()
  @IsNotEmpty()
  displayName!: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsEmail()
  email?: string;

  @Field()
  @IsNotEmpty()
  @MinLength(6)
  password!: string;
}

@InputType()
export class UpdateUserInput {
  @Field({ nullable: true })
  @IsOptional()
  @IsNotEmpty()
  username?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsNotEmpty()
  displayName?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsEmail()
  email?: string;

  @Field({ nullable: true })
  @IsOptional()
  @MinLength(6)
  password?: string;
}