import type {
  AdminCustomer, AdminOrder, CreateOrderInput, Order, OrderStatus, Page, PointsEntry, Product, SessionInfo, SessionUser,
  StaffMember,
} from '@sofia/shared';
import { QueryClient, useInfiniteQuery, useQuery } from '@tanstack/react-query';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(code);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  const data = (await response.json().catch(() => null)) as { code?: string } | null;
  if (!response.ok) throw new ApiError(response.status, response.status === 429 ? 'too_many' : (data?.code ?? 'unknown'));
  return data as T;
}

export const api = {
  createOrder: (input: CreateOrderInput) => request<Order>('POST', '/orders', input),
  devLogin: (email: string, ref?: string) => request<null>('POST', '/auth/dev', { email, ref }),
  logout: () => request<null>('POST', '/auth/logout'),
  saveProfile: (name: string, phone: string) => request<SessionUser>('PATCH', '/me', { name, phone }),
  startGame: () => request<{ id: string }>('POST', '/game/start'),
  finishGame: (id: string, obstacles: number) => request<{ awarded: number }>('POST', `/game/${id}/finish`, { obstacles }),
  setStatus: (id: string, status: OrderStatus) => request<AdminOrder>('PATCH', `/admin/orders/${id}/status`, { status }),
  staffLogin: (login: string, password: string) => request<null>('POST', '/staff/login', { login, password }),
  staffLogout: () => request<null>('POST', '/staff/logout'),
  addStaff: (login: string, name: string) => request<{ password: string }>('POST', '/admin/staff', { login, name }),
  resetStaff: (id: string) => request<{ password: string }>('POST', `/admin/staff/${id}/password`),
  removeStaff: (id: string) => request<null>('DELETE', `/admin/staff/${id}`),
  adjustPoints: (id: string, amount: number, note: string) =>
    request<{ points: number }>('POST', `/admin/customers/${id}/adjust`, { amount, note }),
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

export const useProducts = () =>
  useQuery({ queryKey: ['products'], queryFn: () => request<Product[]>('GET', '/products') });

export const useSession = () =>
  useQuery({ queryKey: ['session'], queryFn: () => request<SessionInfo>('GET', '/auth/session') });

export const useGameStats = (enabled: boolean) =>
  useQuery({ queryKey: ['mine', 'game'], enabled, queryFn: () => request<{ best: number }>('GET', '/game/stats') });

function usePages<T>(key: unknown[], path: string, refetchInterval?: number) {
  return useInfiniteQuery({
    queryKey: key,
    initialPageParam: 0,
    refetchInterval,
    queryFn: ({ pageParam }) => request<Page<T>>('GET', `${path}${path.includes('?') ? '&' : '?'}page=${pageParam}`),
    getNextPageParam: (last) => last.nextPage,
  });
}

export const useMyOrders = () => usePages<Order>(['mine', 'orders'], '/me/orders');
export const useMyPoints = () => usePages<PointsEntry>(['mine', 'points'], '/me/points');
export const useAdminOrders = (status: OrderStatus | '') =>
  usePages<AdminOrder>(['admin', 'orders', status], `/admin/orders${status && `?status=${status}`}`, 30_000);
export const useAdminCustomers = (q: string) =>
  usePages<AdminCustomer>(['admin', 'customers', q], `/admin/customers?q=${encodeURIComponent(q)}`);
export const useStaff = () =>
  useQuery({ queryKey: ['admin', 'staff'], queryFn: () => request<StaffMember[]>('GET', '/admin/staff') });
