import { lazy } from 'react'

export { skyStateAt } from './model/sky-state'
/** Loaded separately: three.js is most of the bundle, and the page is readable without it. */
export const SkyScene = lazy(() => import('./ui/SkyScene'))
