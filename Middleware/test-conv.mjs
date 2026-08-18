fetch('http://localhost:3000/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'test' }) })
  .then(r => r.json())
  .then(async auth => {
    let docs = await fetch('http://localhost:3000/documents', { headers: { 'Authorization': 'Bearer ' + auth.token } }).then(r => r.json());
    let docId = docs.documents?.[0]?.id;
    let conv = await fetch('http://localhost:3000/conversations', { method: 'POST', headers: { 'Authorization': 'Bearer ' + auth.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Test' }) }).then(r => r.json());
    let convId = conv.conversation.id;

    let add1 = await fetch('http://localhost:3000/conversations/' + convId + '/documents', { method: 'POST', headers: { 'Authorization': 'Bearer ' + auth.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ documentId: docId }) });
    
    let getConv = await fetch('http://localhost:3000/conversations/' + convId, { headers: { 'Authorization': 'Bearer ' + auth.token } }).then(r => r.json());
    console.log(JSON.stringify(getConv, null, 2));
  });

