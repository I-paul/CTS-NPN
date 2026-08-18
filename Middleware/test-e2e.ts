import { config } from 'dotenv';
config();

// We will use standard fetch for this
async function run() {
  console.log('--- Starting E2E Test Flow ---');
  
  const baseUrl = 'http://localhost:3000';

  try {
    // 1. Login (User 1)
    console.log('\\n[1] Logging in as User 1...');
    const loginRes1 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'user1' })
    });
    const { token: token1, user: user1 } = await loginRes1.json();
    console.log('User 1 Token:', token1);

    // 2. Login (User 2 - Malicious)
    console.log('\\n[2] Logging in as User 2...');
    const loginRes2 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'user2' })
    });
    const { token: token2, user: user2 } = await loginRes2.json();
    console.log('User 2 Token:', token2);

    // 3. User 1 Uploads a Document
    console.log('\\n[3] User 1 uploading document...');
    const formData = new FormData();
    const blob = new Blob(['Mock document content about AI and Authentication'], { type: 'text/plain' });
    formData.append('file', blob, 'test.txt');

    const uploadRes = await fetch(`${baseUrl}/documents`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token1}` },
      body: formData as any
    });
    const { document } = await uploadRes.json();
    console.log('Document uploaded:', document.id);

    // 4. Wait for processing (ingestion orchestrator has a 2s delay)
    console.log('Waiting for document to process...');
    await new Promise(r => setTimeout(r, 2500));
    const statusRes = await fetch(`${baseUrl}/documents/${document.id}/status`, {
      headers: { 'Authorization': `Bearer ${token1}` }
    });
    const statusBody = await statusRes.json();
    console.log('Document status:', statusBody.status);

    // 5. User 1 Creates Conversation and Links Document
    console.log('\\n[5] User 1 creating conversation...');
    const convRes = await fetch(`${baseUrl}/conversations`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token1}`,
        'Content-Type': 'application/json' 
      },
      body: JSON.stringify({ title: 'Test Q&A' })
    });
    const { conversation } = await convRes.json();
    console.log('Conversation created:', conversation.id);

    console.log('Linking document...');
    await fetch(`${baseUrl}/conversations/${conversation.id}/documents`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token1}`,
        'Content-Type': 'application/json' 
      },
      body: JSON.stringify({ documentId: document.id })
    });

    // 6. User 2 Tries to Query User 1's Conversation (403 Test)
    console.log('\\n[6] (SECURITY TEST) User 2 attempts to query User 1 conversation...');
    const unauthorizedStreamRes = await fetch(`${baseUrl}/conversations/${conversation.id}/stream`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token2}`,
        'Content-Type': 'application/json' 
      },
      body: JSON.stringify({ question: 'What is this?' })
    });
    console.log('Response Status (Expected 403 or 404):', unauthorizedStreamRes.status);
    
    // 7. User 2 Tries to Link User 1's Document to their own conversation (403 Test)
    console.log('\\n[7] (SECURITY TEST) User 2 attempts to link User 1 document...');
    const convRes2 = await fetch(`${baseUrl}/conversations`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token2}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Malicious' })
    });
    const conv2 = (await convRes2.json()).conversation;

    const unauthorizedLinkRes = await fetch(`${baseUrl}/conversations/${conv2.id}/documents`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token2}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId: document.id })
    });
    console.log('Response Status (Expected 403):', unauthorizedLinkRes.status);
    const linkBody = await unauthorizedLinkRes.json();
    console.log('Error Body:', linkBody);

    // 8. User 1 Streams Q&A
    console.log('\\n[8] User 1 asking question via SSE...');
    const streamRes = await fetch(`${baseUrl}/conversations/${conversation.id}/stream`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token1}`,
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream'
      },
      body: JSON.stringify({ question: 'How does authentication work?' })
    });

    if (streamRes.body) {
      const reader = streamRes.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      
      while (!done) {
        const { value, done: streamDone } = await reader.read();
        done = streamDone;
        if (value) {
          const chunk = decoder.decode(value);
          const lines = chunk.split('\\n\\n').filter(l => l.trim().length > 0);
          for (const line of lines) {
            const dataStr = line.replace('data: ', '');
            try {
              const event = JSON.parse(dataStr);
              if (event.type === 'token') {
                process.stdout.write(event.text);
              } else {
                console.log(`\\n[SSE EVENT] ${event.type}`, event.data || '');
              }
            } catch (e) {}
          }
        }
      }
    }
    
    console.log('\\n\\nStream complete.');

    // 9. Verify Persistence
    console.log('\\n[9] Verifying persistence...');
    const getConvRes = await fetch(`${baseUrl}/conversations/${conversation.id}`, {
      headers: { 'Authorization': `Bearer ${token1}` }
    });
    const finalData = await getConvRes.json();
    console.log('Messages in conversation:', finalData.messages.map((m: any) => `[${m.role}] ${m.content.substring(0, 50)}...`));

  } catch (error) {
    console.error('Test failed:', error);
  }
}

run();
