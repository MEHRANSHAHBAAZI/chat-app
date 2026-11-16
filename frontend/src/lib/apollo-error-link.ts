import {
  CombinedGraphQLErrors,
  ServerError,
} from '@apollo/client/errors'
import { ErrorLink } from '@apollo/client/link/error'

import { clearAccessToken } from './token-storage'

export const apolloErrorLink = new ErrorLink(({ error, operation }) => {
  const operationName = operation.operationName || 'Unknown operation'

  if (CombinedGraphQLErrors.is(error)) {
    for (const graphQLError of error.errors) {
      const code = graphQLError.extensions?.code

      if (code === 'UNAUTHENTICATED' || code === 'UNAUTHORIZED') {
        clearAccessToken()
      }

      console.error(`[GraphQL Error] ${operationName}`, {
        message: graphQLError.message,
        code,
        path: graphQLError.path,
      })
    }

    return
  }

  if (ServerError.is(error)) {
    if (error.statusCode === 401) {
      clearAccessToken()
    }

    console.error(`[HTTP Error] ${operationName}`, {
      message: error.message,
      statusCode: error.statusCode,
    })

    return
  }

  console.error(`[Apollo Error] ${operationName}`, error.message)
})
