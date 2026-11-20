import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApolloClient,
  from,
  gql,
  HttpLink,
  InMemoryCache,
} from '@apollo/client'

import { apolloErrorLink } from './apollo-error-link'
import {
  getAccessToken,
  getStoredUser,
  setAccessToken,
  setStoredUser,
} from './token-storage'

const TEST_QUERY = gql`
  query ProtectedResource {
    protectedResource
  }
`

const testUser = {
  id: '1',
  username: 'alice',
  displayName: 'Alice Smith',
  email: 'alice@example.com',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
}

function createClient(response: Response) {
  const fetchMock = vi.fn(async () => response) as unknown as typeof fetch

  return new ApolloClient({
    cache: new InMemoryCache(),
    link: from([
      apolloErrorLink,
      new HttpLink({
        uri: 'http://localhost:3001/graphql',
        fetch: fetchMock,
      }),
    ]),
  })
}

describe('Apollo error link', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    sessionStorage.clear()
  })

  it('clears the authentication session on GraphQL UNAUTHENTICATED', async () => {
    setAccessToken('expired-token')
    setStoredUser(testUser)

    const response = new Response(
      JSON.stringify({
        errors: [
          {
            message: 'Unauthenticated',
            extensions: {
              code: 'UNAUTHENTICATED',
            },
          },
        ],
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      },
    )

    const client = createClient(response)

    try {
      await expect(
        client.query({
          query: TEST_QUERY,
          fetchPolicy: 'no-cache',
        }),
      ).rejects.toBeDefined()

      expect(getAccessToken()).toBeNull()
      expect(getStoredUser()).toBeNull()
    } finally {
      client.stop()
    }
  })

  it('clears the authentication session on HTTP 401', async () => {
    setAccessToken('expired-token')
    setStoredUser(testUser)

    const response = new Response(
      JSON.stringify({
        errors: [{ message: 'Unauthorized' }],
      }),
      {
        status: 401,
        headers: {
          'Content-Type': 'application/json',
        },
      },
    )

    const client = createClient(response)

    try {
      await expect(
        client.query({
          query: TEST_QUERY,
          fetchPolicy: 'no-cache',
        }),
      ).rejects.toBeDefined()

      expect(getAccessToken()).toBeNull()
      expect(getStoredUser()).toBeNull()
    } finally {
      client.stop()
    }
  })
})
