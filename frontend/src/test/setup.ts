import { afterEach, vi } from 'vitest'
afterEach(() => { vi.restoreAllMocks() })
vi.stubGlobal('fetch', vi.fn())