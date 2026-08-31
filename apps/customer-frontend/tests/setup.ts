import '@testing-library/jest-dom'
import { queryClient } from '@/lib/api'

beforeEach(() => {
  queryClient.clear()
  localStorage.clear()
})
