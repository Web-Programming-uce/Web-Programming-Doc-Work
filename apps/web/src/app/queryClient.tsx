
import { notifyRequestError } from "../shared/errors/errorMessages";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import {
  ApiClientError,
  NetworkError,
} from "../shared/api/http";

export function shouldRetry(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= 2) {
    return false;
  }

  if (error instanceof NetworkError) {
    return true;
  }

  if (error instanceof ApiClientError) {
    return error.status >= 500 && error.status < 600;
  }

  return false;
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => notifyRequestError(error, query.meta?.inlineError),
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => notifyRequestError(error, mutation.meta?.inlineError),
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: shouldRetry,
    },
    mutations: {
      retry: false,
    },
  },
});
