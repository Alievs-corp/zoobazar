import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export interface UiState {
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
}

const COLLAPSED_KEY = 'zoobazar_admin_sidebar_collapsed'

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

function writeCollapsed(value: boolean): void {
  try {
    localStorage.setItem(COLLAPSED_KEY, String(value))
  } catch {
    return
  }
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: (): UiState => ({ sidebarCollapsed: readCollapsed(), mobileNavOpen: false }),
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed
      writeCollapsed(state.sidebarCollapsed)
    },
    setMobileNavOpen(state, action: PayloadAction<boolean>) {
      state.mobileNavOpen = action.payload
    },
  },
})

export const { toggleSidebar, setMobileNavOpen } = uiSlice.actions
export default uiSlice.reducer
