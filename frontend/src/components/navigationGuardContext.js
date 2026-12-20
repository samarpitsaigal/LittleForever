import { createContext, useContext } from 'react'

export const NavigationGuardContext = createContext(null)

export function useNavigationGuard() {
  return useContext(NavigationGuardContext)
}
