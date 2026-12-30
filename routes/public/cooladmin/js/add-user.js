const token = sessionStorage.getItem('token');
if (!token) window.location.href = 'login.html';

document.getElementById('addUserForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const message = document.getElementById('message');
  try {
    const response = await fetch('http://localhost:3000/user/registerUser', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        fullName: document.getElementById('fullName').value.trim(),
        Email: document.getElementById('Email').value.trim(),
        password: document.getElementById('password').value,
        role: document.getElementById('role').value
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || data.errors?.[0]?.msg || 'Failed to add user');
    message.innerHTML = '<p style="color:green">User added successfully</p>';
    e.target.reset();
    setTimeout(() => window.location.href = 'data-table.html', 1000);
  } catch (error) {
    message.innerHTML = `<p style="color:red">${error.message}</p>`;
  }
});