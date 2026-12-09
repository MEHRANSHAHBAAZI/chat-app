import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import MessageInput from './MessageInput'

const { mockUseMutation } = vi.hoisted(() => ({
  mockUseMutation: vi.fn(),
}))

vi.mock('@apollo/client/react', () => ({
  useMutation: mockUseMutation,
}))

describe('MessageInput', () => {
  const chatId = 123
  let sendMessage: ReturnType<typeof vi.fn>

  beforeEach(() => {
    sendMessage = vi.fn().mockResolvedValue({
      data: { sendMessage: { id: '1' } },
    })

    mockUseMutation.mockReturnValue([
      sendMessage,
      { loading: false, error: undefined },
    ])
  })

  it('should render the input and send button', () => {
    render(<MessageInput chatId={chatId} />)

    expect(
      screen.getByRole('textbox', { name: 'Message input' }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Send' }),
    ).toBeInTheDocument()
  })

  it('should disable send button when input is empty', () => {
    render(<MessageInput chatId={chatId} />)

    expect(
      screen.getByRole('button', { name: 'Send' }),
    ).toBeDisabled()
  })

  it('should not send an empty or whitespace-only message', async () => {
    const user = userEvent.setup()

    render(<MessageInput chatId={chatId} />)

    const input = screen.getByRole('textbox', {
      name: 'Message input',
    })

    await user.type(input, '   ')

    expect(
      screen.getByRole('button', { name: 'Send' }),
    ).toBeDisabled()

    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('should send a message with the correct chat ID and content', async () => {
    const user = userEvent.setup()

    render(<MessageInput chatId={chatId} />)

    await user.type(
      screen.getByRole('textbox', { name: 'Message input' }),
      'Hello world',
    )

    await user.click(
      screen.getByRole('button', { name: 'Send' }),
    )

    await waitFor(() => {
      expect(sendMessage).toHaveBeenCalledWith({
        variables: {
          input: expect.objectContaining({
            chatId,
            content: 'Hello world',
          }),
        },
      })
    })
  })

  it('should trim the message before sending', async () => {
    const user = userEvent.setup()

    render(<MessageInput chatId={chatId} />)

    await user.type(
      screen.getByRole('textbox', { name: 'Message input' }),
      '  Hello  ',
    )

    await user.click(
      screen.getByRole('button', { name: 'Send' }),
    )

    await waitFor(() => {
      expect(sendMessage).toHaveBeenCalledWith({
        variables: {
          input: expect.objectContaining({
            content: 'Hello',
          }),
        },
      })
    })
  })

  it('should clear the input after successful submission', async () => {
    const user = userEvent.setup()

    render(<MessageInput chatId={chatId} />)

    const input = screen.getByRole('textbox', {
      name: 'Message input',
    })

    await user.type(input, 'Hello world')

    await user.click(
      screen.getByRole('button', { name: 'Send' }),
    )

    await waitFor(() => {
      expect(input).toHaveValue('')
    })
  })

  it('should preserve the message when submission fails', async () => {
    const user = userEvent.setup()

    sendMessage.mockRejectedValueOnce(
      new Error('Network error'),
    )

    render(<MessageInput chatId={chatId} />)

    const input = screen.getByRole('textbox', {
      name: 'Message input',
    })

    await user.type(input, 'Hello world')

    await user.click(
      screen.getByRole('button', { name: 'Send' }),
    )

    await waitFor(() => {
      expect(input).toHaveValue('Hello world')
    })
  })

  it('should disable input and button while sending', () => {
    mockUseMutation.mockReturnValue([
      sendMessage,
      { loading: true, error: undefined },
    ])

    render(<MessageInput chatId={chatId} />)

    expect(
      screen.getByRole('textbox', { name: 'Message input' }),
    ).toBeDisabled()

    expect(
      screen.getByRole('button', { name: 'Sending...' }),
    ).toBeDisabled()
  })

  it('should display an error when mutation fails', () => {
    mockUseMutation.mockReturnValue([
      sendMessage,
      {
        loading: false,
        error: { message: 'Network error' },
      },
    ])

    render(<MessageInput chatId={chatId} />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Failed to send message: Network error',
    )
  })
})
