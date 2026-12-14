import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import { MotionGlobalConfig } from 'framer-motion'

// Nei test le animazioni finiscono subito: si verifica cosa compare, non come.
MotionGlobalConfig.skipAnimations = true

// Ogni test parte senza copie salvate sul "telefono" (copiaLocale).
afterEach(() => { cleanup(); if (typeof localStorage !== 'undefined') localStorage.clear() })
