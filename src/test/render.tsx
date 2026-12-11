import * as React from "react";
import { render } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import recipesReducer from "@/store/slices/recipes-slice";

/**
 * Renders with the providers the dashboard gives every page: a fresh Redux store (recipes slice)
 * and a React Query client that does not retry, so an API error shows on the first failure.
 */
export function renderWithProviders(ui: React.ReactElement) {
  const store = configureStore({ reducer: { recipes: recipesReducer } });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  const result = render(
    <Provider store={store}>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </Provider>
  );
  return { ...result, store, client };
}

/** A promise that never settles: keeps a query in its loading state. */
export function pending<T>(): Promise<T> {
  return new Promise<T>(() => undefined);
}
