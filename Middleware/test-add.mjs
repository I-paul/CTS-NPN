fetch('http://localhost:3000/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'test' }) })
  .then(r => r.json())
  .then(async auth => {
    // 1. Get documents
    let docs = await fetch('http://localhost:3000/documents', { headers: { 'Authorization': 'Bearer ' + auth.token } }).then(r => r.json());
    let docId = docs.documents?.[0]?.id;
    if (!docId) { console.log('No docs found'); return; }

    // 2. Create conversation
    let conv = await fetch('http://localhost:3000/conversations', { method: 'POST', headers: { 'Authorization': 'Bearer ' + auth.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Test Dup Link' }) }).then(r => r.json());
    let convId = conv.conversation.id;

    // 3. Add document (first time)
    let add1 = await fetch('http://localhost:3000/conversations/' + convId + '/documents', { method: 'POST', headers: { 'Authorization': 'Bearer ' + auth.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ documentId: docId }) });
    console.log('Add 1 status:', add1.status);

    // 4. Add document (second time - should not 500)
    let add2 = await fetch('http://localhost:3000/conversations/' + convId + '/documents', { method: 'POST', headers: { 'Authorization': 'Bearer ' + auth.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ documentId: docId }) });
    console.log('Add 2 status:', add2.status);
  });

