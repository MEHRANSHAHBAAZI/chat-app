import { Field, ID, ObjectType } from '@nestjs/graphql';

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
