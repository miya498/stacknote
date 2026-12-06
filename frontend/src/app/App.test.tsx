import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import App from './App'

describe('App', () => {
  it('アプリケーション名を表示する', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'StackNote' })).toBeInTheDocument()
  })

  it('キャッチコピーを表示する', () => {
    render(<App />)

    expect(screen.getByText('学んだ技術を、自分の資産にする。')).toBeInTheDocument()
  })

  it('Disabledボタンが無効化されている', () => {
    render(<App />)

    expect(screen.getByRole('button', { name: 'Disabled' })).toBeDisabled()
  })
})
