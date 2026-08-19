export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('auth_token');
  
  const headers = new Headers(options.headers);
  
  // Don't set Content-Type to JSON if body is FormData
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  if (options.signal) {
    options.signal.addEventListener('abort', () => controller.abort());
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      cache: 'no-store',
      ...options,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new ApiError(response.status, errorData?.message || response.statusText);
    }

    if (response.status === 204) {
      return null as any;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError' || err.name === 'TypeError' || err.message?.includes('fetch')) {
      throw new ApiError(0, "Unable to reach server");
    }
    throw err;
  }
}

// Stubbed Endpoints (Section 4.1)
export const authApi = {
  login: (username: string) => fetchWithAuth('/auth/login', { 
    method: 'POST',
    body: JSON.stringify({ username })
  }),
  logout: () => fetchWithAuth('/auth/logout', { method: 'POST' }),
};

export const documentApi = {
  list: () => fetchWithAuth('/documents'),
  upload: (data: FormData) => fetchWithAuth('/documents', { 
    method: 'POST', 
    body: data 
  }),
  get: (id: string) => fetchWithAuth(`/documents/${id}`),
  getStatus: (id: string) => fetchWithAuth(`/documents/${id}/status`),
  delete: (id: string) => fetchWithAuth(`/documents/${id}`, { method: 'DELETE' }),
};

export const conversationApi = {
  create: () => fetchWithAuth('/conversations', { method: 'POST' }),
  list: () => fetchWithAuth('/conversations'),
  get: (id: string) => fetchWithAuth(`/conversations/${id}`),
  delete: (id: string) => fetchWithAuth(`/conversations/${id}`, { method: 'DELETE' }),
  rename: (id: string, title: string) => fetchWithAuth(`/conversations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ title })
  }),
  addDocument: (id: string, documentId: string) => fetchWithAuth(`/conversations/${id}/documents`, { 
    method: 'POST',
    body: JSON.stringify({ documentId })
  }),
  removeDocument: (id: string, documentId: string) => fetchWithAuth(`/conversations/${id}/documents/${documentId}`, { method: 'DELETE' }),
  askQuestion: (id: string, question: string) => fetchWithAuth(`/conversations/${id}/questions`, {
    method: 'POST',
    body: JSON.stringify({ question })
  }),
  bookmarkAnswer: (conversationId: string, messageId: string, isBookmarked: boolean) => fetchWithAuth(`/conversations/${conversationId}/messages/${messageId}/bookmark`, {
    method: 'PUT',
    body: JSON.stringify({ isBookmarked })
  })
};

export const feedbackApi = {
  submit: (messageId: string, type: 'helpful' | 'not-helpful', text?: string) => 
    fetchWithAuth(`/feedback`, {
      method: 'POST',
      body: JSON.stringify({ messageId, type, text })
    }),
};
