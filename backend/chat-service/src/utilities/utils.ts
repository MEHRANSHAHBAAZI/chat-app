import { GraphQLFormattedError } from "graphql";
import { FormattedError } from "src/models/formatted-error.model";

 export const formattedError = (gqlFormattedError: GraphQLFormattedError): FormattedError => {
        const extensions = gqlFormattedError.extensions ?? {};

        let code = extensions.code as string | undefined;

        if (
          gqlFormattedError.message.startsWith('User with id') &&
          gqlFormattedError.message.endsWith('was not found.')
        ) {
          code = 'NOT_FOUND';
        }

        if (
          gqlFormattedError.message ===
          'A user with this email already exists.'
        ) {
          code = 'CONFLICT';
        }

        return {
          message: gqlFormattedError.message,
          locations: gqlFormattedError.locations,
          path: gqlFormattedError.path,
          extensions: {
            code: code ?? 'INTERNAL_SERVER_ERROR',
          },
        };
      }
      