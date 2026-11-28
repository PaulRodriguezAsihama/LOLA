// Third-party Imports
import { configureStore } from '@reduxjs/toolkit'

// Slice Imports

import globalReducer from '@/redux-store/slices/globalSlice'

export const store = configureStore({
  reducer: {
    globalReducer
  },
  middleware: getDefaultMiddleware => getDefaultMiddleware({ serializableCheck: false })
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
