import { http, HttpResponse, delay } from 'msw';
import { API_BASE_URL } from '@/services/api/client';

// Mock Data
const MOCK_DOCUMENTS = [
  { id: 'doc-1', name: 'Q3 Financial Report.pdf', status: 'ready', size: 1024 * 1024 * 2.5, createdAt: new Date(Date.now() - 86400000).toISOString() },
  { id: 'doc-2', name: 'Employee Handbook 2024.docx', status: 'ready', size: 1024 * 512, createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
  { id: 'doc-3', name: 'Product Roadmap Q4.pptx', status: 'processing', size: 1024 * 1024 * 5, createdAt: new Date().toISOString() },
  { id: 'doc-4', name: 'Unknown Data Dump.csv', status: 'failed', size: 1024 * 1024 * 12, createdAt: new Date().toISOString(), error: 'File format parsing error' },
];

const MOCK_CONVERSATIONS = [
  { id: 'conv-1', title: 'Financial Q3 Analysis', updatedAt: new Date().toISOString(), documentIds: ['doc-1'] },
  { id: 'conv-2', title: 'HR Policies & Handbook', updatedAt: new Date(Date.now() - 86400000).toISOString(), documentIds: ['doc-2'] },
  { id: 'conv-3', title: 'New Conversation', updatedAt: new Date().toISOString(), documentIds: [] },
];

const MOCK_CONVERSATION_MESSAGES: Record<string, any[]> = {
  'conv-1': [
    { id: 'msg-1', role: 'user', content: 'What was our Q3 revenue?', createdAt: new Date(Date.now() - 3600000).toISOString() },
    { 
      id: 'msg-2', 
      role: 'assistant', 
      content: 'Based on the Q3 Financial Report, the total revenue was $4.2M, representing a 15% increase over Q2.', 
      createdAt: new Date(Date.now() - 3590000).toISOString(),
      sources: [
        { id: 'src-1', document_id: 'doc-1', document_name: 'Q3 Financial Report.pdf', content: 'Q3 total revenue reached $4.2M...', metadata: { page: 3 } }
      ]
    },
    { id: 'msg-3', role: 'user', content: 'What were the key drivers?', createdAt: new Date(Date.now() - 3580000).toISOString() },
    { 
      id: 'msg-4', 
      role: 'assistant', 
      content: 'The key drivers were Enterprise software sales and the launch of the new cloud platform.', 
      createdAt: new Date(Date.now() - 3570000).toISOString(),
      sources: [
        { id: 'src-2', document_id: 'doc-1', document_name: 'Q3 Financial Report.pdf', content: 'Growth was primarily driven by Enterprise software...', metadata: { page: 4 } }
      ],
      suggestedFollowUps: ['How did Enterprise software perform?', 'What is the cloud platform roadmap?']
    }
  ],
  'conv-2': [
    { id: 'msg-5', role: 'user', content: 'What is the new remote work policy?', createdAt: new Date(Date.now() - 86400000).toISOString() },
    { 
      id: 'msg-6', 
      role: 'assistant', 
      content: 'Employees are allowed to work remotely up to 3 days a week. Core hours are 10 AM to 3 PM local time.', 
      createdAt: new Date(Date.now() - 86390000).toISOString(),
      sources: [
        { id: 'src-3', document_id: 'doc-2', document_name: 'Employee Handbook 2024.docx', content: 'Remote work is permitted 3 days a week...', metadata: { section: '3.1 Remote Work' } }
      ]
    }
  ],
  'conv-3': []
};

export const handlers = [
  // Documents API
  http.get(`${API_BASE_URL}/documents`, async () => {
    await delay(800);
    return HttpResponse.json(MOCK_DOCUMENTS);
  }),
  
  http.post(`${API_BASE_URL}/documents`, async () => {
    await delay(1500);
    return HttpResponse.json({ id: `doc-${Date.now()}`, name: 'Newly Uploaded File.pdf', status: 'uploading', size: 1024*1024, createdAt: new Date().toISOString() });
  }),
  
  http.delete(`${API_BASE_URL}/documents/:id`, async () => {
    await delay(500);
    return new HttpResponse(null, { status: 204 });
  }),

  // Conversations API
  http.get(`${API_BASE_URL}/conversations`, async () => {
    await delay(600);
    return HttpResponse.json(MOCK_CONVERSATIONS);
  }),

  http.post(`${API_BASE_URL}/conversations`, async () => {
    await delay(400);
    const newConv = { id: `conv-${Date.now()}`, title: 'New Conversation', updatedAt: new Date().toISOString(), documentIds: [] };
    return HttpResponse.json(newConv);
  }),

  http.get(`${API_BASE_URL}/conversations/:id`, async ({ params }) => {
    await delay(400);
    const conv = MOCK_CONVERSATIONS.find(c => c.id === params.id);
    if (!conv) return new HttpResponse(null, { status: 404 });
    
    return HttpResponse.json({
      ...conv,
      messages: MOCK_CONVERSATION_MESSAGES[conv.id] || []
    });
  }),

  http.delete(`${API_BASE_URL}/conversations/:id`, async () => {
    await delay(500);
    return new HttpResponse(null, { status: 204 });
  }),

  // Chat Q&A (Mocking the POST since we skip SSE mocking)
  // When a user asks a question, we just return a 200 to acknowledge. 
  // In a real app the SSE stream pushes the tokens. Since we skip full EventSource mocking, 
  // this endpoint will just return 200, but the UI will stay stuck in "Thinking..." since no SSE events arrive.
  // We can fake it slightly by returning an error, or just letting the UI hang. The user specifically said:
  // "either leave streaming as a known gap or fake it with a simple timed local stream if useful for visual testing."
  http.post(`${API_BASE_URL}/conversations/:id/questions`, async () => {
    await delay(500);
    return HttpResponse.json({ request_id: `req-${Date.now()}` });
  }),

  // Feedback & Bookmark Stubs
  http.post(`${API_BASE_URL}/feedback`, async () => {
    await delay(300);
    return new HttpResponse(null, { status: 204 });
  }),

  http.put(`${API_BASE_URL}/conversations/:convId/messages/:msgId/bookmark`, async () => {
    await delay(300);
    return new HttpResponse(null, { status: 204 });
  }),
];
