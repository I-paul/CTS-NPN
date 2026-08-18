fetch('http://localhost:3000/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'test' }) })
  .then(r => r.json())
  .then(async auth => {
    // 1. Get documents
    let docs = await fetch('http://localhost:3000/documents', { headers: { 'Authorization': 'Bearer ' + auth.token } }).then(r => r.json());
    let docId = docs.documents?.[0]?.id;
    if (!docId) { console.log('No docs found'); return; }

    // 2. Create conversation
    let conv = await fetch('http://localhost:3000/conversations', { method: 'POST', headers: { 'Authorization': 'Bearer ' + auth.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Test refetch' }) }).then(r => r.json());
    let convId = conv.conversation.id;

    console.log('Before Add:', await fetch('http://localhost:3000/conversations/' + convId, { headers: { 'Authorization': 'Bearer ' + auth.token } }).then(r => r.json()).then(r => r.documents?.map(d => d.documentId)));

    // 3. Add document
    await fetch('http://localhost:3000/conversations/' + convId + '/documents', { method: 'POST', headers: { 'Authorization': 'Bearer ' + auth.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ documentId: docId }) });

    // 4. Refetch
    console.log('After Add:', await fetch('http://localhost:3000/conversations/' + convId, { headers: { 'Authorization': 'Bearer ' + auth.token } }).then(r => r.json()).then(r => r.documents?.map(d => d.documentId)));
  });

