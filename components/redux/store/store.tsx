import { configureStore } from '@reduxjs/toolkit'
import async from '../slice/asyncSlice'

export const store = configureStore({
    reducer: {
        async
    },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch