import {
  ApolloClient,
  ApolloLink,
  from,
  HttpLink,
  InMemoryCache,
} from '@apollo/client'
import { GraphQLWsLink } from '@apollo/client/link/subscriptions'
import { getMainDefinition } from '@apollo/client/utilities'
import { createClient } from 'graphql-ws'
import { setWebSocketStatus } from './websocket-status'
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

const chatWsLink = new GraphQLWsLink(
  createClient({
    url: import.meta.env.VITE_CHAT_GRAPHQL_WS_URL,

    connectionParams: () => {
      const token = getAccessToken()

      return {
        Authorization: token ? `Bearer ${token}` : '',
      }
    },

    retryAttempts: Infinity,

    shouldRetry: () => true,

    retryWait:  async (retries) => {
      console.log('[WS] Retry attempt:', retries + 1)

      await new Promise<void>((resolve) => {
        setTimeout(resolve, 1000)
      })
    },

    on: {
      connecting: (isRetry) => {
        setWebSocketStatus(isRetry ? 'reconnecting' : 'connecting')
        console.log('[WS] Connecting', { isRetry })
      },

      opened: () => {
        console.log('[WS] WebSocket opened')
      },

      connected: (_socket, _payload, wasRetry) => {
        setWebSocketStatus('connected')
        console.log('[WS] GraphQL connection established', {
          wasRetry,
        })
      },

      closed: (event) => {
        setWebSocketStatus('disconnected')
        console.log('[WS] Connection closed', event)
      },

      error: (error) => {
        console.error('[WS] Connection error', error)
      },
    },
  }),
)

const serviceRoutingLink = ApolloLink.split(
  (operation) => operation.getContext().service === 'chat',
  chatHttpLink,
  userHttpLink,
)

const subscriptionRoutingLink = ApolloLink.split(
  (operation) => {
    const definition = getMainDefinition(operation.query)

    return (
      definition.kind === 'OperationDefinition' &&
      definition.operation === 'subscription' &&
      operation.getContext().service === 'chat'
    )
  },
  chatWsLink,
  serviceRoutingLink,
)

export const apolloClient = new ApolloClient({
  link: from([
    apolloErrorLink,
    authLink,
    subscriptionRoutingLink,
  ]),
  cache: new InMemoryCache(),
})
