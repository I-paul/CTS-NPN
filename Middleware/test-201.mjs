fetch('http://localhost:3000/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'test' }) })
  .then(r => r.json())
  .then(async auth => {
    let docs = await fetch('http://localhost:3000/documents', { headers: { 'Authorization': 'Bearer ' + auth.token } }).then(r => r.json());
    let docId = docs.documents?.[0]?.id;
    let conv = await fetch('http://localhost:3000/conversations', { method: 'POST', headers: { 'Authorization': 'Bearer ' + auth.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Test 201 json' }) }).then(r => r.json());
    let convId = conv.conversation.id;

    // Simulate fetchWithAuth behavior for POST /conversations/:id/documents
    let res = await fetch('http://localhost:3000/conversations/' + convId + '/documents', { method: 'POST', headers: { 'Authorization': 'Bearer ' + auth.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ documentId: docId }) });
    console.log('Status:', res.status);
    try {
      await res.json();
      console.log('JSON parse succeeded');
    } catch(e) {
      console.error('JSON parse failed:', e.message);
    }
  });

