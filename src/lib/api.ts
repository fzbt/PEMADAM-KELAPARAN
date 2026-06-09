const API_BASE = '/api';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  // Read from zustand store persisted in memory
  // We'll access it via a simpler approach - store token in localStorage too
  return localStorage.getItem('pos_token');
}

async function apiFetch(endpoint: string, options?: RequestInit): Promise<Response> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Don't set Content-Type for FormData
  if (!(options?.body instanceof FormData)) {
    if (!headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
  }

  return fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });
}

export const authApi = {
  login: async (username: string, password: string) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    return res.json();
  },
  me: async () => {
    const res = await apiFetch('/auth/me');
    return res.json();
  },
};

export const productsApi = {
  list: async (search?: string) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiFetch(`/products${query}`);
    return res.json();
  },
  get: async (id: string) => {
    const res = await apiFetch(`/products/${id}`);
    return res.json();
  },
  create: async (data: { name: string; price: number; stock: number; image?: string; category?: string }) => {
    const res = await apiFetch('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.json();
  },
  update: async (id: string, data: { name?: string; price?: number; stock?: number; image?: string; category?: string }) => {
    const res = await apiFetch(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return res.json();
  },
  delete: async (id: string) => {
    const res = await apiFetch(`/products/${id}`, {
      method: 'DELETE',
    });
    return res.json();
  },
  uploadImage: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiFetch('/products/upload', {
      method: 'POST',
      body: formData,
    });
    return res.json();
  },
};

export const transactionsApi = {
  list: async (params?: { search?: string; startDate?: string; endDate?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set('search', params.search);
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    const query = searchParams.toString() ? `?${searchParams.toString()}` : '';
    const res = await apiFetch(`/transactions${query}`);
    return res.json();
  },
  get: async (id: string) => {
    const res = await apiFetch(`/transactions/${id}`);
    return res.json();
  },
  create: async (data: { items: { productId: string; quantity: number }[]; payment: number }) => {
    const res = await apiFetch('/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.json();
  },
};

export const dashboardApi = {
  admin: async () => {
    const res = await apiFetch('/dashboard/admin');
    return res.json();
  },
  kasir: async () => {
    const res = await apiFetch('/dashboard/kasir');
    return res.json();
  },
};

export const reportsApi = {
  stock: async (params?: { search?: string; category?: string; sortByStock?: boolean }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set('search', params.search);
    if (params?.category) searchParams.set('category', params.category);
    if (params?.sortByStock !== undefined) searchParams.set('sortByStock', params.sortByStock ? 'true' : 'false');
    const query = searchParams.toString() ? `?${searchParams.toString()}` : '';
    const res = await apiFetch(`/reports/stock${query}`);
    return res.json();
  },
  sales: async (params?: { search?: string; startDate?: string; endDate?: string; page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.search) searchParams.set('search', params.search);
    if (params?.startDate) searchParams.set('startDate', params.startDate);
    if (params?.endDate) searchParams.set('endDate', params.endDate);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    const query = searchParams.toString() ? `?${searchParams.toString()}` : '';
    const res = await apiFetch(`/reports/sales${query}`);
    return res.json();
  },
};

export const seedApi = {
  seed: async () => {
    const res = await apiFetch('/seed', {
      method: 'POST',
    });
    return res.json();
  },
};

export function formatRupiah(amount: number): string {
  return 'Rp ' + amount.toLocaleString('id-ID');
}
