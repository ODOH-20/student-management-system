const userAuthToken = sessionStorage.getItem('token');
const usersTableEl = document.getElementById('usersTable');
const usersTableCardEl = document.getElementById('usersTableCard');
const userTableMessage = document.getElementById('user-table-message') || document.getElementById('table-message');
const userSearchInput = document.getElementById('dt-search-input');

let usersListData = [];

if (!userAuthToken) {
  window.location.href = 'login.html';
} else {
  loadUsers();
}

// function showUserMessage(text, type) {
//   if (userTableMessage) userTableMessage.innerHTML = `<div class="alert alert-${type}">${text}</div>`;
// }


        //DISPLAY MESSAGE;

function showUserMessage(text, type) {
    userTableMessage.textContent = '';
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.textContent = text;
    userTableMessage.appendChild(alert);

    setTimeout(function () {
        userTableMessage.textContent = '';
    }, 3000);
}





async function loadUsers() {
  try {
    const response = await fetch('http://localhost:3000/user/viewUsers', {
      headers: { 'Authorization': `Bearer ${userAuthToken}` }
    });
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        sessionStorage.clear();
        window.location.href = 'login.html';
        return;
      }
      throw new Error(data.message || 'Unable to fetch users');
    }

    usersListData = Array.isArray(data) ? data : (data.users || []);
    renderUsers(usersListData);
    renderUsersCard(usersListData);
  } catch (error) {
    showUserMessage(error.message, 'danger');
    if (usersTableEl) usersTableEl.innerHTML = `<tr><td colspan="7" class="text-center">Unable to load users</td></tr>`;
    if (usersTableCardEl) usersTableCardEl.innerHTML = `<tr><td colspan="5" class="text-center">Unable to load users</td></tr>`;
  }
}

function renderUsers(users) {
  if (!usersTableEl) return;
  usersTableEl.innerHTML = users.length ? '' :
    `<tr><td colspan="7" class="text-center">No users found</td></tr>`;

  users.forEach(user => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${user.UserId}</td>
      <td>${user.Full_name || ''}</td>
      <td>${user.Email || ''}</td>
      <td>${user.role || ''}</td>
      <td>${user.imagePath && user.imagePath.includes('.')
               ? `<img src="http://localhost:3000/uploads/${user.imagePath}" style="width:50px;height:50px;object-fit:cover;border-radius:50%;display:block;">`
        : (user.imagePath || 'No image')}</td>
      <td>${user.created_at ? new Date(user.created_at).toLocaleDateString() : ''}</td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="editUser(${user.UserId})">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="deleteUser(${user.UserId})">Delete</button>
      </td>`;
    usersTableEl.appendChild(row);
  });
}

            //hardcode version of view-users;

function permissionFor(role) {
  if (role === 'Admin' || role === 'proprietor') return 'Full control';
  if (role === 'principal' || role === 'vice principal') return 'Post';
  return 'Watch';
}

function roleClass(role) {
  if (role === 'Admin') return 'admin';
  if (role === 'proprietor') return 'member';
  return 'user';
}

function renderUsersCard(users) {
  if (!usersTableCardEl) return;
  usersTableCardEl.innerHTML = users.length ? '' :
    `<tr><td colspan="5" class="text-center">No users found</td></tr>`;

  users.forEach(user => {
    const permission = permissionFor(user.role);
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><label class="au-checkbox"><input type="checkbox"><span class="au-checkmark"></span></label></td>
      <td>
        <div class="table-data__info">
          <h6>${user.Full_name || ''}</h6>
          <span><a href="#">${user.Email || ''}</a></span>
        </div>
      </td>
      <td><span class="role ${roleClass(user.role)}">${user.role || ''}</span></td>
      <td>
        <div class="select-wrapper">
          <select class="form-select" aria-label="Permission" disabled>
            <option ${permission === 'Full control' ? 'selected' : ''}>Full control</option>
            <option ${permission === 'Post' ? 'selected' : ''}>Post</option>
            <option ${permission === 'Watch' ? 'selected' : ''}>Watch</option>
          </select>
        </div>
      </td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="editUser(${user.UserId})">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="deleteUser(${user.UserId})">Delete</button>
      </td>`;
    usersTableCardEl.appendChild(row);
  });
}

if (userSearchInput) {
  userSearchInput.addEventListener('input', () => {
    const q = userSearchInput.value.toLowerCase();
    const filtered = usersListData.filter(u => JSON.stringify(u).toLowerCase().includes(q));
    renderUsers(filtered);
    renderUsersCard(filtered);
  });
}

function editUser(id) {
  window.location.href = `edit-user.html?id=${id}`;
}


    //DELETE USER BY ID;

async function deleteUser(id) {
  const user = usersListData.find(u => u.UserId === id);
  const name = user ? user.Full_name : 'this user';

  if (!confirm(`Delete ${name}? This cannot be undone.`)) return;

  try {
    const response = await fetch(`http://localhost:3000/user/deleteUser/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${userAuthToken}` }
    });
    const data = await response.json();

    if (!response.ok) {
      return showUserMessage(data.message || 'Delete failed', 'danger');
    }

    await loadUsers();
    showUserMessage(data.message || 'User deleted successfully', 'success');

  } catch (error) {
    console.error(error);
    showUserMessage('Server error, check backend is running', 'danger');
  }
}

    //EXPORT USERS;

function exportUsers() {
    if (!usersListData.length) {
        return showUserMessage('No users to export', 'danger');
    }

    const headers = ['UserId', 'Full_name', 'Email', 'role','image', 'created_at'];
    const rows = usersListData.map(u => [
        u.UserId,
        u.Full_name,
        u.Email,
        u.role,
        u.image,
        u.created_at ? new Date(u.created_at).toLocaleDateString() : ''
    ]);

    const csv = [headers, ...rows]
        .map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'users.csv';
    a.click();
    URL.revokeObjectURL(url);

    showUserMessage('Users exported successfully', 'success');
}


        //BOOTSRAPS MODAL CODE TO ADD-USER;



const userModalEl = document.getElementById('userModal');
const userModal = userModalEl ? new bootstrap.Modal(userModalEl) : null;

function openAddUser() {
    document.getElementById('userForm').reset();
    document.getElementById('user-message').innerHTML = '';
    userModal.show();
}


    //CODE TO ADD UPLOAD IMAGE TO USER;


if (userModalEl) document.getElementById('userForm').addEventListener('submit', async function (e) {
     e.preventDefault();
    const formData = new FormData();
    formData.append('Full_name', document.getElementById('userFullName').value);
    formData.append('Email', document.getElementById('userEmail').value);
    formData.append('password', document.getElementById('userPassword').value);
    formData.append('role', document.getElementById('userRole').value);

    const imageFile = document.getElementById('userImage').files[0];
    if (imageFile) {
        formData.append('imagePath', imageFile);
    }

    try {
        const response = await fetch('http://localhost:3000/user/registerUser', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${userAuthToken}` },
            body: formData
        });

        const data = await response.json();
        if (!response.ok) {
            const msg = data.message || (data.errors && data.errors[0].msg) || 'Failed to add user';
            throw new Error(msg);
        }

        userModal.hide();
        await loadUsers();
        showUserMessage(data.message || 'User added successfully', 'success');
    } catch (error) {
        document.getElementById('user-message').innerHTML =
            `<div class="alert alert-danger">${error.message}</div>`;
    }
});