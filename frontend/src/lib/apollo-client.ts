import {
  ApolloClient,
  ApolloLink,
  from,
  HttpLink,
  InMemoryCache,
} from '@apollo/client'

import { apolloErrorLink } from './apollo-error-link'
import { getAccessToken } from './token-storage'

export const authLink = new ApolloLink((operation, forward) => {
  const token = getAccessToken()

  operation.setContext(({ headers = {} }) => ({
    headers: {
      ...headers,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  }))

  return forward(operation)
})

const userHttpLink = new HttpLink({
  uri: import.meta.env.VITE_USER_GRAPHQL_HTTP_URL,
})

const chatHttpLink = new HttpLink({
  uri: import.meta.env.VITE_CHAT_GRAPHQL_HTTP_URL,
})

const serviceRoutingLink = ApolloLink.split(
  (operation) => operation.getContext().service === 'chat',
  chatHttpLink,
  userHttpLink,
)

export const apolloClient = new ApolloClient({
  link: from([
    apolloErrorLink,
    authLink,
    serviceRoutingLink,
  ]),
  cache: new InMemoryCache(),
})
