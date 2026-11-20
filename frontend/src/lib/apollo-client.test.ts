import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  ApolloClient,
  ApolloLink,
  gql,
  InMemoryCache,
} from '@apollo/client'
import { of } from 'rxjs'

import { authLink } from './apollo-client'
import { setAccessToken } from './token-storage'

const AUTH_PROBE_QUERY = gql`
  query AuthProbe {
    authProbe
  }
`

describe('Apollo authentication link', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
  })

  it('adds the Bearer JWT to outgoing requests', async () => {
    setAccessToken('test-jwt-token')

    let receivedHeaders: Record<string, string> = {}

    const terminatingLink = new ApolloLink((operation) => {
      receivedHeaders = operation.getContext().headers

      return of({
        data: {
          authProbe: 'ok',
        },
      })
    })

    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: authLink.concat(terminatingLink),
    })

    try {
      await client.query({
        query: AUTH_PROBE_QUERY,
        fetchPolicy: 'no-cache',
      })

      expect(receivedHeaders.authorization).toBe(
        'Bearer test-jwt-token',
      )
    } finally {
      client.stop()
    }
  })

  it('does not add an Authorization header when no token exists', async () => {
    let receivedHeaders: Record<string, string> = {}

    const terminatingLink = new ApolloLink((operation) => {
      receivedHeaders = operation.getContext().headers

      return of({
        data: {
          authProbe: 'ok',
        },
      })
    })

    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: authLink.concat(terminatingLink),
    })

    try {
      await client.query({
        query: AUTH_PROBE_QUERY,
        fetchPolicy: 'no-cache',
      })

      expect(receivedHeaders).not.toHaveProperty('authorization')
    } finally {
      client.stop()
    }
  })
})
