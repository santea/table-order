import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useNetworkStatus } from '@/hooks'

describe('useNetworkStatus', () => {
  it('returns online status', () => {
    const { result } = renderHook(() => useNetworkStatus())
    expect(result.current.isOnline).toBe(true)
  })

  it('detects offline status', async () => {
    const { result } = renderHook(() => useNetworkStatus())

    // Simulate going offline
    window.dispatchEvent(new Event('offline'))

    await waitFor(() => {
      expect(result.current.isOnline).toBe(false)
    })
  })

  it('detects online status after offline', async () => {
    const { result } = renderHook(() => useNetworkStatus())

    window.dispatchEvent(new Event('offline'))
    await waitFor(() => expect(result.current.isOnline).toBe(false))

    window.dispatchEvent(new Event('online'))
    await waitFor(() => expect(result.current.isOnline).toBe(true))
  })
})
