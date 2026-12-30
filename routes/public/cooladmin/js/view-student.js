const token = sessionStorage.getItem('token');
const studentsTable = document.getElementById('studentsTable');
const tableMessage = document.getElementById('table-message');

let studentsList = [];

if (!token) {
    window.location.href = 'login.html';
} else {
    loadStudents();
}

        //DISPLAY MESSAGE;

function showMessage(text, type) {
    tableMessage.textContent = '';
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.textContent = text;
    tableMessage.appendChild(alert);

    setTimeout(function () {
        tableMessage.textContent = '';
    }, 5000);
}

        //VIEW-STUDENT FROM FORTEND PAGE;

async function loadStudents() {
    try {
        studentsTable.innerHTML = `<tr><td colspan='7' class='text-center'>Loading Students...</td></tr>`;

        const response = await fetch('http://localhost:3000/students/viewStudents', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                sessionStorage.clear();
                window.location.href = 'login.html';
                return;
            }
            throw new Error(data.message || 'Unable to fetch students');
        }

        studentsList = Array.isArray(data) ? data : (data.students || []);
        tableMessage.textContent = '';
        renderStudents(studentsList);

    } catch (error) {
        showMessage(error.message, 'danger');
        studentsTable.innerHTML = `<tr><td colspan='7' class='text-center'>Unable to load students</td></tr>`;
    }
}

function renderStudents(students) {
    studentsTable.innerHTML = '';

    if (!students || students.length === 0) {
        studentsTable.innerHTML = `<tr><td colspan='7' class='text-center'>No students found.</td></tr>`;
        return;
    }

    //TOP DEPARTMENT;

    renderTopDepartments(students);

    //END HERE;

    students.forEach(function (student) {
        const row = document.createElement('tr');
        const studentIdCell = document.createElement('td');
        const nameCell = document.createElement('td');
        const courseCell = document.createElement('td');
        const departmentCell = document.createElement('td');
        const feeCell = document.createElement('td');
        const imgCell = document.createElement('td');
        const actionCell = document.createElement('td');

        studentIdCell.textContent = student.studentId;
        nameCell.textContent = student.studentName;
        courseCell.textContent = student.course;
        departmentCell.textContent = student.department;
        feeCell.textContent = '₦' + Number(student.fee || 0).toLocaleString('en-NG');
                if (student.img) {
            const img = document.createElement('img');
            img.src = `http://localhost:3000/uploads/${student.img}`;
            img.alt = student.studentName || '';
            img.width = 50;
            img.height = 50;
            img.style.objectFit = 'cover';
            img.className = 'rounded-circle';
            img.style.borderRadius = '50%';
            img.style.width = '50px';
            img.style.height = '50px';
            imgCell.appendChild(img);
        } else {
            imgCell.textContent = 'No image';
        }

        actionCell.className = 'text-center';

            //EDIT BUTTON

        const editButton = document.createElement('button');
        editButton.className = 'btn btn-sm btn-primary';
        editButton.textContent = 'Edit';
        editButton.addEventListener('click', function () {
            openEditStudent(student.studentId);
        });

            //DELETE BUTTON

        const deleteButton = document.createElement('button');
        deleteButton.className = 'btn btn-sm btn-danger';
        deleteButton.textContent = 'Delete';
        deleteButton.style.marginLeft = '5px';
        deleteButton.addEventListener('click', function () {
            deleteStudent(student.studentId);
        });

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(studentIdCell);
        row.appendChild(nameCell);
        row.appendChild(courseCell);
        row.appendChild(departmentCell);
        row.appendChild(feeCell);
        row.appendChild(imgCell);
        row.appendChild(actionCell);
        studentsTable.appendChild(row);
    });
}

        //SEARCH STUDENT BY NAME, COURSE, DEPARTMENT, FEE;

const studentSearchInput = document.getElementById('studentSearchInput');

if (studentSearchInput) {
    studentSearchInput.addEventListener('input', function () {
        const q = studentSearchInput.value.trim().toLowerCase();

        const filtered = studentsList.filter(function (s) {
            return String(s.studentName || '').toLowerCase().includes(q)
                || String(s.course || '').toLowerCase().includes(q)
                || String(s.department || '').toLowerCase().includes(q)
                || String(s.fee ?? '').toLowerCase().includes(q);
        });

        renderStudents(filtered);
    });
}

            //BOOTSTRAPS MODAL TO ADD AND UPDATE STUDENT CODE;

const studentModal = new bootstrap.Modal(document.getElementById('studentModal'));

function showStudentImagePreview(path) {
    const preview = document.getElementById('studentImagePreview');
    if (path) {
        preview.src = path;
        preview.classList.remove('d-none');
    } else {
        preview.src = '';
        preview.classList.add('d-none');
    }
}

document.getElementById('studentImage').addEventListener('change', function () {
    const file = this.files[0];
    showStudentImagePreview(file ? URL.createObjectURL(file) : '');
});

function openAddStudent() {
    document.getElementById('studentForm').reset();
    document.getElementById('studentId').value = '';
    document.getElementById('student-message').innerHTML = '';
    showStudentImagePreview('');
    document.getElementById('studentModalTitle').textContent = 'Add Student';
    document.getElementById('studentSubmitBtn').textContent = 'Add Student';
    studentModal.show();
}

function openEditStudent(id) {
    const s = studentsList.find(x => x.studentId === id);
    if (!s) return showMessage('Student not found in list', 'danger');

    document.getElementById('studentId').value = s.studentId;
    document.getElementById('studentName').value = s.studentName || '';
    document.getElementById('course').value = s.course || '';
    document.getElementById('department').value = s.department || '';
    document.getElementById('fee').value = s.fee || '';
    showStudentImagePreview(s.img ? `http://localhost:3000/uploads/${s.img}` : '');
    document.getElementById('student-message').innerHTML = '';
    document.getElementById('studentModalTitle').textContent = 'Edit Student';
    document.getElementById('studentSubmitBtn').textContent = 'Update Student';
    studentModal.show();
}

document.getElementById('studentForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const id = document.getElementById('studentId').value;
    const studentName = document.getElementById('studentName').value;
    const course = document.getElementById('course').value;
    const department = document.getElementById('department').value;
    const fee = document.getElementById('fee').value;
    const imageFile = document.getElementById('studentImage').files[0];

    try {
        const formData = new FormData();
        formData.append('studentName', studentName);
        formData.append('course', course);
        formData.append('department', department);
        formData.append('fee', fee);
        if (imageFile) formData.append('img', imageFile);

        let response;
        if (id) {
            response = await fetch(`http://localhost:3000/students/updateStudents/${id}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
        } else {
            response = await fetch('http://localhost:3000/students/addStudents', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
        }

        const data = await response.json();
        if (!response.ok) {
            const msg = data.message || (data.errors && data.errors[0].msg) || 'Failed to save student';
            throw new Error(msg);
        }
        studentModal.hide();
        await loadStudents();
        showMessage(typeof data === 'string' ? data : (data.message || 'Student saved successfully'), 'success');

    } catch (error) {
        document.getElementById('student-message').innerHTML =
            `<div class="alert alert-danger">${error.message}</div>`;
    }
});

        //DELETE STUDENT CODE;

async function deleteStudent(id) {
    const s = studentsList.find(x => x.studentId === id);
    if (!confirm(`Delete ${s ? s.studentName : 'this student'}?`)) return;
    try {
        const response = await fetch(`http://localhost:3000/students/deleteStudents/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to delete student');

               await loadStudents();
        showMessage(data.message || 'Student deleted successfully', 'success');

    } catch (error) {
        showMessage(error.message, 'danger');
    }
}


            //EXPORT STUDENT CODE;

function exportStudents() {
    if (!studentsList.length) {
        return showMessage('No students to export', 'danger');
    }

    const headers = ['studentId', 'studentName', 'course', 'department', 'fee'];
    const rows = studentsList.map(s => [
        s.studentId,
        s.studentName,
        s.course,
        s.department,
        s.fee
    ]);

    const csv = [headers, ...rows]
        .map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students.csv';
    a.click();
    URL.revokeObjectURL(url);

    showMessage('Students exported successfully', 'success');
}

//TOP DEPARTMENT END HERE AGAINN;

function renderTopDepartments(students) {
    const list = document.getElementById('topDepartmentsList');
    if (!list) return;

    const totals = {};
    students.forEach(function (student) {
        const raw = String(student.department || 'Unknown').trim();
        const key = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
        const name = raw
            .replace(/([a-z])([A-Z])/g, '$1 $2')
            .replace(/\s+/g, ' ')
            .replace(/\b\w/g, function (c) { return c.toUpperCase(); });
        if (!totals[key]) totals[key] = { name: name, total: 0 };
        totals[key].total += Number(student.fee || 0);
    });

    const sorted = Object.values(totals).sort(function (a, b) {
        return b.total - a.total;
    });
    const max = sorted.length ? sorted[0].total : 1;

    list.innerHTML = '';
    sorted.forEach(function (item, index) {
        const li = document.createElement('li');
        li.innerHTML =
            '<span class="rank-list__rank">' + (index + 1) + '</span>' +
            '<span class="rank-list__title"></span>' +
            '<span class="rank-list__value">₦' + item.total.toLocaleString('en-NG') + '</span>' +
            '<span class="rank-list__bar" style="--rank-pct: ' + Math.round(item.total / max * 100) + '%;"></span>';
        li.querySelector('.rank-list__title').textContent = item.name;
        list.appendChild(li);
    });
}