const editToken = sessionStorage.getItem('token');
const userId = new URLSearchParams(window.location.search).get('id');
const editMessage = document.getElementById('edit-message');

if (!editToken) window.location.href = 'login.html';
else loadUser();

function showEditMessage(text, type) {
  editMessage.innerHTML = `<div class="alert alert-${type}">${text}</div>`;
}

async function loadUser() {
  try {
    const response = await fetch(`http://localhost:3000/user/viewUser/${userId}`, {
      headers: { 'Authorization': `Bearer ${editToken}` }
    });
    const user = await response.json();
    if (!response.ok) throw new Error(user.message || 'Unable to load user');

    document.getElementById('fullName').value = user.Full_name || '';
    document.getElementById('email').value = user.Email || '';
    document.getElementById('role').value = user.role || 'Teacher';
  } catch (error) {
    showEditMessage(error.message, 'danger');
  }
}

document.getElementById('editUserForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const response = await fetch(`http://localhost:3000/user/updateUser/${userId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${editToken}`
      },
   

    body: JSON.stringify({
    Full_name: document.getElementById('fullName').value,
    Email: document.getElementById('email').value,
    password: document.getElementById('password').value || undefined,
    role: document.getElementById('role').value
    })

    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Update failed');

    showEditMessage('User updated successfully', 'success');
    setTimeout(() => window.location.href = 'data-table.html', 1000);
  } catch (error) {
    showEditMessage(error.message, 'danger');
  }
});