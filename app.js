// ---- State Management ----
let students = JSON.parse(localStorage.getItem('attendPro_students')) || [];
let subjects = JSON.parse(localStorage.getItem('attendPro_subjects')) || [];
// Record structure: { date: { subjectId: { studentId: true/false } } }
let attendanceRecords = JSON.parse(localStorage.getItem('attendPro_records')) || {};
let exams = JSON.parse(localStorage.getItem('attendPro_exams')) || [];
// Marks structure: { examId: { subjectId: { studentId: marks } } }
let marksRecords = JSON.parse(localStorage.getItem('attendPro_marks')) || {};

// Migration check for old data
for(let d in attendanceRecords) {
    if(Object.values(attendanceRecords[d]).some(v => typeof v === 'boolean')) {
        console.warn("Old attendance format detected. Clearing records to prevent crashes.");
        attendanceRecords = {};
        break;
    }
}

// ---- DOM Elements ----
const navItems = document.querySelectorAll('.nav-links li');
const views = document.querySelectorAll('.view-section');

// Student Modal
const studentModal = document.getElementById('student-modal');
const btnAddStudentModal = document.getElementById('btn-add-student-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');
const studentForm = document.getElementById('student-form');
const manageStudentList = document.getElementById('manage-student-list');
const searchStudent = document.getElementById('search-student');

// Subject Modal
const subjectModal = document.getElementById('subject-modal');
const btnAddSubjectModal = document.getElementById('btn-add-subject-modal');
const btnCloseSubjectModal = document.getElementById('btn-close-subject-modal');
const btnCancelSubjectModal = document.getElementById('btn-cancel-subject-modal');
const subjectForm = document.getElementById('subject-form');
const manageSubjectList = document.getElementById('manage-subject-list');

// Exams Modal
const examModal = document.getElementById('exam-modal');
const btnAddExamModal = document.getElementById('btn-add-exam-modal');
const btnCloseExamModal = document.getElementById('btn-close-exam-modal');
const btnCancelExamModal = document.getElementById('btn-cancel-exam-modal');
const examForm = document.getElementById('exam-form');
const manageExamList = document.getElementById('manage-exam-list');

// Enter Marks
const marksExamSelect = document.getElementById('marks-exam');
const marksSubjectSelect = document.getElementById('marks-subject');
const marksGrid = document.getElementById('marks-students-grid');
const btnSaveMarks = document.getElementById('btn-save-marks');
const marksListTitle = document.getElementById('marks-list-title');

// Student Stats Modal
const studentStatsModal = document.getElementById('student-stats-modal');
const btnCloseStatsModal = document.getElementById('btn-close-stats-modal');
const studentStatsList = document.getElementById('student-stats-list');
const statsModalTitle = document.getElementById('stats-modal-title');

// Attendance
const attendanceDateInput = document.getElementById('attendance-date');
const attendanceSubjectSelect = document.getElementById('attendance-subject');
const attendanceGrid = document.getElementById('attendance-students-grid');
const btnMarkAllPresent = document.getElementById('btn-mark-all-present');
const btnMarkAllAbsent = document.getElementById('btn-mark-all-absent');
const btnSaveAttendance = document.getElementById('btn-save-attendance');
const attendanceListTitle = document.getElementById('attendance-list-title');

// Dashboard
const dashTotalStudents = document.getElementById('dash-total-students');
const dashAvgAttendance = document.getElementById('dash-avg-attendance');
const dashTodayPresent = document.getElementById('dash-today-present');
const dashStudentList = document.getElementById('dash-student-list');
const dashCurrentDate = document.getElementById('dash-current-date');
const dashSubjectFilter = document.getElementById('dash-subject-filter');

// Theme Elements
const themeBtn = document.getElementById('theme-btn');
const themeMenu = document.getElementById('theme-menu');
const themeOptions = document.querySelectorAll('.theme-option');
const modeBtn = document.getElementById('mode-btn');
const modeIcon = document.getElementById('mode-icon');

// ---- Initialization ----
function init() {
    setupNavigation();
    setupModals();
    setupAttendanceListeners();
    
    studentForm.addEventListener('submit', handleStudentSubmit);
    subjectForm.addEventListener('submit', handleSubjectSubmit);
    examForm.addEventListener('submit', handleExamSubmit);
    searchStudent.addEventListener('input', renderManageStudents);
    dashSubjectFilter.addEventListener('change', renderDashboard);
    
    btnMarkAllPresent.addEventListener('click', () => toggleAllAttendance(true));
    btnMarkAllAbsent.addEventListener('click', () => toggleAllAttendance(false));
    btnSaveAttendance.addEventListener('click', saveAttendance);

    marksExamSelect.addEventListener('change', renderMarksGrid);
    marksSubjectSelect.addEventListener('change', renderMarksGrid);
    btnSaveMarks.addEventListener('click', saveMarks);
    
    // Set initial date
    const today = new Date().toISOString().split('T')[0];
    attendanceDateInput.value = today;
    
    setupTheme();
    renderAll();
}

function setupTheme() {
    const savedTheme = localStorage.getItem('attendPro_theme') || 'default';
    const isLightMode = localStorage.getItem('attendPro_lightMode') === 'true';
    applyTheme(savedTheme);
    applyLightMode(isLightMode);

    if(modeBtn) {
        modeBtn.addEventListener('click', () => {
            const isLight = document.body.classList.contains('light-mode');
            applyLightMode(!isLight);
            localStorage.setItem('attendPro_lightMode', !isLight);
        });
    }

    if(themeBtn && themeMenu) {
        themeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            themeMenu.classList.toggle('hidden');
        });

        document.addEventListener('click', (e) => {
            if (!themeMenu.contains(e.target)) {
                themeMenu.classList.add('hidden');
            }
        });
    }

    themeOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            const theme = opt.getAttribute('data-theme');
            applyTheme(theme);
            localStorage.setItem('attendPro_theme', theme);
            themeMenu.classList.add('hidden');
        });
    });
}

function applyTheme(theme) {
    // Preserve light-mode class
    const isLight = document.body.classList.contains('light-mode');
    document.body.className = theme === 'default' ? '' : `theme-${theme}`;
    if (isLight) document.body.classList.add('light-mode');
    
    themeOptions.forEach(opt => {
        opt.classList.toggle('active', opt.getAttribute('data-theme') === theme);
    });
}

function applyLightMode(isLight) {
    if (isLight) {
        document.body.classList.add('light-mode');
        if (modeIcon) modeIcon.classList.replace('bx-sun', 'bx-moon');
    } else {
        document.body.classList.remove('light-mode');
        if (modeIcon) modeIcon.classList.replace('bx-moon', 'bx-sun');
    }
}

// ---- Navigation ----
function setupNavigation() {
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            views.forEach(view => view.classList.remove('active'));
            
            item.classList.add('active');
            const targetView = document.getElementById(item.getAttribute('data-view'));
            
            if(item.getAttribute('data-view') === 'dashboard') renderDashboard();
            if(item.getAttribute('data-view') === 'mark-attendance') renderAttendanceGrid();
            if(item.getAttribute('data-view') === 'manage-subjects') renderManageSubjects();
            if(item.getAttribute('data-view') === 'manage-students') renderManageStudents();
            if(item.getAttribute('data-view') === 'manage-exams') renderManageExams();
            if(item.getAttribute('data-view') === 'enter-marks') renderMarksGrid();

            setTimeout(() => {
                targetView.classList.add('active');
            }, 50);
            
            targetView.style.display = 'block';
        });
    });
}

// ---- Modals ----
function setupModals() {
    const openStudent = () => { studentForm.reset(); document.getElementById('student-id').value = ''; document.getElementById('modal-title').innerText = 'Add Student'; studentModal.classList.remove('hidden'); };
    const closeStudent = () => studentModal.classList.add('hidden');
    btnAddStudentModal.addEventListener('click', openStudent);
    btnCloseModal.addEventListener('click', closeStudent);
    btnCancelModal.addEventListener('click', closeStudent);
    studentModal.addEventListener('click', (e) => { if(e.target === studentModal) closeStudent(); });
    
    const openSubject = () => { subjectForm.reset(); document.getElementById('subject-id').value = ''; document.getElementById('subject-modal-title').innerText = 'Add Subject'; subjectModal.classList.remove('hidden'); };
    const closeSubject = () => subjectModal.classList.add('hidden');
    btnAddSubjectModal.addEventListener('click', openSubject);
    btnCloseSubjectModal.addEventListener('click', closeSubject);
    btnCancelSubjectModal.addEventListener('click', closeSubject);
    subjectModal.addEventListener('click', (e) => { if(e.target === subjectModal) closeSubject(); });
    
    const openExam = () => { examForm.reset(); document.getElementById('exam-id').value = ''; document.getElementById('exam-modal-title').innerText = 'Add Exam'; examModal.classList.remove('hidden'); };
    const closeExam = () => examModal.classList.add('hidden');
    btnAddExamModal.addEventListener('click', openExam);
    btnCloseExamModal.addEventListener('click', closeExam);
    btnCancelExamModal.addEventListener('click', closeExam);
    examModal.addEventListener('click', (e) => { if(e.target === examModal) closeExam(); });

    const closeStats = () => studentStatsModal.classList.add('hidden');
    btnCloseStatsModal.addEventListener('click', closeStats);
    studentStatsModal.addEventListener('click', (e) => { if(e.target === studentStatsModal) closeStats(); });
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? 'bx-check-circle' : 'bx-error-circle';
    toast.innerHTML = `<i class='bx ${icon}'></i> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ---- Data Sync ----
function saveData() {
    localStorage.setItem('attendPro_students', JSON.stringify(students));
    localStorage.setItem('attendPro_subjects', JSON.stringify(subjects));
    localStorage.setItem('attendPro_records', JSON.stringify(attendanceRecords));
    localStorage.setItem('attendPro_exams', JSON.stringify(exams));
    localStorage.setItem('attendPro_marks', JSON.stringify(marksRecords));
    
    // Backup sync to Google Sheets (Runs silently, sending subjects inside attendanceRecords to keep script simple)
    const GOOGLE_SHEETS_URL = "https://script.google.com/macros/s/AKfycbxyQbooFqrsIZJqQuf1XS_Fc85YAIUAaFREbcaY3mXJrvNFWFbnSnzCN7_g7YcczNeFkQ/exec";
    
    // We package subjects inside attendanceRecords to avoid telling the user to re-deploy their Apps Script.
    const recordsPayload = {
        data: attendanceRecords,
        subjects_backup: subjects,
        exams_backup: exams,
        marks_backup: marksRecords
    };
    
    fetch(GOOGLE_SHEETS_URL, {
        method: "POST",
        mode: "no-cors", 
        body: JSON.stringify({
            students: students,
            attendanceRecords: recordsPayload
        })
    }).catch(console.error);
}

function renderAll() {
    renderManageStudents();
    renderManageSubjects();
    renderManageExams();
    updateDropdowns();
    renderDashboard();
    renderAttendanceGrid();
    renderMarksGrid();
}

function updateDropdowns() {
    // Attendance Select
    const currentAttValue = attendanceSubjectSelect.value;
    attendanceSubjectSelect.innerHTML = `<option value="" disabled ${!currentAttValue ? 'selected' : ''}>Select Subject</option>` 
        + subjects.map(s => `<option value="${s.id}" ${s.id === currentAttValue ? 'selected' : ''}>${s.name} (${s.code})</option>`).join('');

    // Marks Selects
    const currentMarksSubject = marksSubjectSelect.value;
    marksSubjectSelect.innerHTML = `<option value="" disabled ${!currentMarksSubject ? 'selected' : ''}>Select Subject</option>` 
        + subjects.map(s => `<option value="${s.id}" ${s.id === currentMarksSubject ? 'selected' : ''}>${s.name} (${s.code})</option>`).join('');

    const currentExam = marksExamSelect.value;
    marksExamSelect.innerHTML = `<option value="" disabled ${!currentExam ? 'selected' : ''}>Select Exam</option>`
        + exams.map(e => `<option value="${e.id}" ${e.id === currentExam ? 'selected' : ''}>${e.name}</option>`).join('');

    // Dashboard Select
    const currentDashValue = dashSubjectFilter.value;
    dashSubjectFilter.innerHTML = `<option value="all">All Subjects</option>` 
        + subjects.map(s => `<option value="${s.id}" ${s.id === currentDashValue ? 'selected' : ''}>${s.name}</option>`).join('');
}


// ---- Subject Management ----
function handleSubjectSubmit(e) {
    e.preventDefault();
    const idField = document.getElementById('subject-id').value;
    const code = document.getElementById('subject-code').value.trim();
    const name = document.getElementById('subject-name').value.trim();
    
    if(!code || !name) return;
    
    if(idField) {
        const sub = subjects.find(s => s.id === idField);
        if(sub) { sub.code = code; sub.name = name; showToast('Subject updated'); }
    } else {
        if(subjects.some(s => s.code === code)) { showToast('Subject code exists!', 'error'); return; }
        subjects.push({ id: Date.now().toString(), code, name });
        showToast('Subject added');
    }
    saveData();
    subjectModal.classList.add('hidden');
    renderManageSubjects();
    updateDropdowns();
}

window.editSubject = function(id) {
    const sub = subjects.find(s => s.id === id);
    if(sub) {
        document.getElementById('subject-id').value = sub.id;
        document.getElementById('subject-code').value = sub.code;
        document.getElementById('subject-name').value = sub.name;
        document.getElementById('subject-modal-title').innerText = 'Edit Subject';
        subjectModal.classList.remove('hidden');
    }
}

window.deleteSubject = function(id) {
    if(confirm('Delete this subject? Attendance records for this subject will be orphaned.')) {
        subjects = subjects.filter(s => s.id !== id);
        saveData();
        renderManageSubjects();
        updateDropdowns();
        showToast('Subject deleted');
    }
}

function renderManageSubjects() {
    if(subjects.length === 0) {
        manageSubjectList.innerHTML = `<tr><td colspan="3" class="empty-state"><i class='bx bx-book-bookmark'></i><br>No subjects added.</td></tr>`;
        return;
    }
    manageSubjectList.innerHTML = subjects.map(s => `
        <tr>
            <td><strong>${s.code}</strong></td>
            <td>${s.name}</td>
            <td>
                <div style="display: flex; gap: 0.5rem;">
                    <button class="icon-btn" onclick="editSubject('${s.id}')" title="Edit"><i class='bx bx-edit-alt'></i></button>
                    <button class="icon-btn" onclick="deleteSubject('${s.id}')" title="Delete" style="color: var(--danger)"><i class='bx bx-trash'></i></button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ---- Exam Management ----
function handleExamSubmit(e) {
    e.preventDefault();
    const idField = document.getElementById('exam-id').value;
    const name = document.getElementById('exam-name').value.trim();
    const maxMarks = parseInt(document.getElementById('exam-max-marks').value.trim(), 10);
    
    if(!name || isNaN(maxMarks) || maxMarks <= 0) return;
    
    if(idField) {
        const exam = exams.find(ex => ex.id === idField);
        if(exam) { exam.name = name; exam.maxMarks = maxMarks; showToast('Exam updated'); }
    } else {
        if(exams.some(ex => ex.name.toLowerCase() === name.toLowerCase())) { showToast('Exam name exists!', 'error'); return; }
        exams.push({ id: Date.now().toString(), name, maxMarks });
        showToast('Exam added');
    }
    saveData();
    examModal.classList.add('hidden');
    renderManageExams();
    updateDropdowns();
}

window.editExam = function(id) {
    const exam = exams.find(e => e.id === id);
    if(exam) {
        document.getElementById('exam-id').value = exam.id;
        document.getElementById('exam-name').value = exam.name;
        document.getElementById('exam-max-marks').value = exam.maxMarks;
        document.getElementById('exam-modal-title').innerText = 'Edit Exam';
        examModal.classList.remove('hidden');
    }
}

window.deleteExam = function(id) {
    if(confirm('Delete this exam? Marks records for this exam will be lost.')) {
        exams = exams.filter(e => e.id !== id);
        delete marksRecords[id];
        saveData();
        renderManageExams();
        updateDropdowns();
        renderDashboard();
        showToast('Exam deleted');
    }
}

function renderManageExams() {
    if(exams.length === 0) {
        manageExamList.innerHTML = `<tr><td colspan="3" class="empty-state"><i class='bx bx-file'></i><br>No exams added.</td></tr>`;
        return;
    }
    manageExamList.innerHTML = exams.map(e => `
        <tr>
            <td><strong>${e.name}</strong></td>
            <td>${e.maxMarks}</td>
            <td>
                <div style="display: flex; gap: 0.5rem;">
                    <button class="icon-btn" onclick="editExam('${e.id}')" title="Edit"><i class='bx bx-edit-alt'></i></button>
                    <button class="icon-btn" onclick="deleteExam('${e.id}')" title="Delete" style="color: var(--danger)"><i class='bx bx-trash'></i></button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ---- Student Management ----
function handleStudentSubmit(e) {
    e.preventDefault();
    const idField = document.getElementById('student-id').value;
    const rollNo = document.getElementById('student-roll').value.trim();
    const name = document.getElementById('student-name').value.trim();
    
    if(idField) {
        const student = students.find(s => s.id === idField);
        if(student) { student.rollNo = rollNo; student.name = name; showToast('Student updated'); }
    } else {
        if(students.some(s => s.rollNo === rollNo)) { showToast('Roll number exists!', 'error'); return; }
        students.push({ id: Date.now().toString(), rollNo, name, createdAt: new Date().toISOString() });
        showToast('Student added');
    }
    saveData();
    studentModal.classList.add('hidden');
    renderManageStudents();
    renderDashboard();
}

window.deleteStudent = function(id) {
    if(confirm('Delete this student?')) {
        students = students.filter(s => s.id !== id);
        saveData();
        renderManageStudents();
        renderDashboard();
        showToast('Student deleted');
    }
}

window.editStudent = function(id) {
    const student = students.find(s => s.id === id);
    if(student) {
        document.getElementById('student-id').value = student.id;
        document.getElementById('student-roll').value = student.rollNo;
        document.getElementById('student-name').value = student.name;
        document.getElementById('modal-title').innerText = 'Edit Student';
        studentModal.classList.remove('hidden');
    }
}

function renderManageStudents() {
    const query = searchStudent.value.toLowerCase();
    const filtered = students.filter(s => s.name.toLowerCase().includes(query) || s.rollNo.toLowerCase().includes(query));
    if(filtered.length === 0) {
        manageStudentList.innerHTML = `<tr><td colspan="3" class="empty-state"><i class='bx bx-user-x'></i><br>No students found.</td></tr>`;
        return;
    }
    manageStudentList.innerHTML = filtered.map(s => `
        <tr>
            <td><strong>${s.rollNo}</strong></td>
            <td>${s.name}</td>
            <td>
                <div style="display: flex; gap: 0.5rem;">
                    <button class="icon-btn" onclick="editStudent('${s.id}')" title="Edit"><i class='bx bx-edit-alt'></i></button>
                    <button class="icon-btn" onclick="deleteStudent('${s.id}')" title="Delete" style="color: var(--danger)"><i class='bx bx-trash'></i></button>
                </div>
            </td>
        </tr>
    `).join('');
}


// ---- Attendance Logic ----
function setupAttendanceListeners() {
    attendanceDateInput.addEventListener('change', renderAttendanceGrid);
    attendanceSubjectSelect.addEventListener('change', renderAttendanceGrid);
}

function renderAttendanceGrid() {
    const date = attendanceDateInput.value;
    const subjectId = attendanceSubjectSelect.value;
    
    if(!subjectId) {
        attendanceListTitle.innerText = "Select a Subject to Mark Attendance";
        attendanceGrid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">
            <i class='bx bx-book-open'></i><br>Please select a subject from the top right first.
        </div>`;
        return;
    }
    
    if(students.length === 0) {
        attendanceGrid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">
            <i class='bx bx-group'></i><br>No students to mark.
        </div>`;
        return;
    }

    const subName = subjects.find(s => s.id === subjectId)?.name || 'Unknown';
    attendanceListTitle.innerText = `Attendance for ${subName}`;

    // Prepare default attendance
    const dayRecord = attendanceRecords[date] || {};
    const subjectRecord = dayRecord[subjectId] || {};
    
    attendanceGrid.innerHTML = students.map(s => {
        const isPresent = subjectRecord[s.id] === true;
        return `
        <div class="attendance-card">
            <div class="att-student-info">
                <h4>${s.name}</h4>
                <span>Roll No: ${s.rollNo}</span>
            </div>
            <label class="toggle-switch">
                <input type="checkbox" class="att-checkbox" data-id="${s.id}" ${isPresent ? 'checked' : ''}>
                <span class="toggle-slider"></span>
            </label>
        </div>
        `;
    }).join('');
}

function toggleAllAttendance(present) {
    document.querySelectorAll('.att-checkbox').forEach(cb => cb.checked = present);
}

function saveAttendance() {
    const date = attendanceDateInput.value;
    const subjectId = attendanceSubjectSelect.value;
    
    if(!date || !subjectId) {
        showToast('Please select a date and subject', 'error');
        return;
    }
    
    const checkboxes = document.querySelectorAll('.att-checkbox');
    if(checkboxes.length === 0) return;
    
    const record = {};
    checkboxes.forEach(cb => { record[cb.getAttribute('data-id')] = cb.checked; });
    
    if(!attendanceRecords[date]) attendanceRecords[date] = {};
    attendanceRecords[date][subjectId] = record;
    
    saveData();
    showToast(`Attendance saved!`);
    renderDashboard();
}


// ---- Marks Logic ----
function renderMarksGrid() {
    const examId = marksExamSelect.value;
    const subjectId = marksSubjectSelect.value;
    
    if(!examId || !subjectId) {
        marksListTitle.innerText = "Select Exam & Subject to Enter Marks";
        marksGrid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">
            <i class='bx bx-edit'></i><br>Please select both an exam and a subject.
        </div>`;
        return;
    }
    
    if(students.length === 0) {
        marksGrid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;">
            <i class='bx bx-group'></i><br>No students to mark.
        </div>`;
        return;
    }

    const exam = exams.find(e => e.id === examId);
    const subName = subjects.find(s => s.id === subjectId)?.name || 'Unknown';
    marksListTitle.innerText = `Marks for ${subName} - ${exam?.name} (Max: ${exam?.maxMarks})`;

    const examRecord = marksRecords[examId] || {};
    const subjectRecord = examRecord[subjectId] || {};
    
    marksGrid.innerHTML = students.map(s => {
        const val = subjectRecord[s.id] !== undefined ? subjectRecord[s.id] : '';
        return `
        <div class="attendance-card">
            <div class="att-student-info">
                <h4>${s.name}</h4>
                <span>Roll No: ${s.rollNo}</span>
            </div>
            <div>
                <input type="number" class="glass-input marks-input" data-id="${s.id}" value="${val}" min="0" max="${exam?.maxMarks}" placeholder="0" style="width: 80px; text-align: center;">
            </div>
        </div>
        `;
    }).join('');
}

function saveMarks() {
    const examId = marksExamSelect.value;
    const subjectId = marksSubjectSelect.value;
    
    if(!examId || !subjectId) {
        showToast('Please select an exam and subject', 'error');
        return;
    }
    
    const exam = exams.find(e => e.id === examId);
    if(!exam) return;
    
    const inputs = document.querySelectorAll('.marks-input');
    if(inputs.length === 0) return;
    
    const record = {};
    let errorMsg = null;
    
    inputs.forEach(input => { 
        const val = input.value;
        if(val !== '') {
            const num = parseFloat(val);
            if(num < 0 || num > exam.maxMarks) {
                errorMsg = `Marks cannot exceed ${exam.maxMarks}`;
            } else {
                record[input.getAttribute('data-id')] = num;
            }
        }
    });
    
    if(errorMsg) {
        showToast(errorMsg, 'error');
        return;
    }
    
    if(!marksRecords[examId]) marksRecords[examId] = {};
    marksRecords[examId][subjectId] = record;
    
    saveData();
    showToast(`Marks saved!`);
    renderDashboard();
}

function calculateStudentMarks(studentId, filterSubjectId) {
    let obtainedMarks = 0;
    let maxTotalMarks = 0;
    
    for(const examId in marksRecords) {
        const examRecord = marksRecords[examId];
        const exam = exams.find(e => e.id === examId);
        if(!exam) continue;
        
        for(const subId in examRecord) {
            if(filterSubjectId !== 'all' && subId !== filterSubjectId) continue;
            
            const studentMark = examRecord[subId][studentId];
            if(studentMark !== undefined) {
                obtainedMarks += studentMark;
                maxTotalMarks += exam.maxMarks;
            }
        }
    }
    
    return maxTotalMarks === 0 ? 0 : Math.round((obtainedMarks / maxTotalMarks) * 100);
}

// ---- Dashboard Logic ----
function calculateStudentAttendance(studentId, filterSubjectId) {
    let presentDays = 0;
    let totalDays = 0;
    
    for(const date in attendanceRecords) {
        const dayRecord = attendanceRecords[date];
        for(const subId in dayRecord) {
            if(filterSubjectId !== 'all' && subId !== filterSubjectId) continue;
            
            totalDays++;
            if(dayRecord[subId][studentId] === true) presentDays++;
        }
    }
    return totalDays === 0 ? 0 : Math.round((presentDays / totalDays) * 100);
}

function renderDashboard() {
    const filterSubjectId = dashSubjectFilter.value;
    const today = new Date().toISOString().split('T')[0];
    dashCurrentDate.innerText = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    dashTotalStudents.innerText = students.length;
    
    // Today's Process
    let todaysPresentCount = 0;
    const todayRecord = attendanceRecords[today] || {};
    
    // If a specific subject is selected, calculate present count for only that subject today.
    // If 'all', then we might count a student present if they are present in ANY subject today.
    students.forEach(s => {
        let isPresentToday = false;
        for(const subId in todayRecord) {
            if(filterSubjectId !== 'all' && subId !== filterSubjectId) continue;
            if(todayRecord[subId][s.id] === true) {
                isPresentToday = true;
                break;
            }
        }
        if(isPresentToday) todaysPresentCount++;
    });
    dashTodayPresent.innerText = `${todaysPresentCount}/${students.length}`;
    
    if(students.length === 0) {
        dashAvgAttendance.innerText = '0%';
        dashStudentList.innerHTML = `<tr><td colspan="4" class="empty-state">No student data.</td></tr>`;
        return;
    }
    
    let totalPctSum = 0;
    const listHtml = students.map(s => {
        const pct = calculateStudentAttendance(s.id, filterSubjectId);
        totalPctSum += pct;
        
        const marksPct = calculateStudentMarks(s.id, filterSubjectId);
        
        let pctClass = 'high';
        if(pct < 75) pctClass = 'low';
        else if (pct < 85) pctClass = 'med';

        let marksClass = 'high';
        if(marksPct < 50) marksClass = 'low';
        else if (marksPct < 75) marksClass = 'med';
        
        let isPresentToday = false;
        let hasRecordToday = false;
        for(const subId in todayRecord) {
            if(filterSubjectId !== 'all' && subId !== filterSubjectId) continue;
            hasRecordToday = true;
            if(todayRecord[subId][s.id] === true) isPresentToday = true;
        }
        
        let statusHtml = `<span class="status-badge none"><i class='bx bx-minus'></i> Not Marked</span>`;
        if(hasRecordToday) {
            statusHtml = isPresentToday 
                ? `<span class="status-badge present"><i class='bx bx-check'></i> Present</span>`
                : `<span class="status-badge absent"><i class='bx bx-x'></i> Absent</span>`;
        }
        
        return `
            <tr onclick="viewStudentDetails('${s.id}')" style="cursor: pointer;" class="clickable-row">
                <td><strong>${s.rollNo}</strong></td>
                <td>${s.name}</td>
                <td><span class="pct-badge ${pctClass}">${pct}%</span></td>
                <td><span class="pct-badge ${marksClass}">${marksPct}%</span></td>
                <td>${statusHtml}</td>
            </tr>
        `;
    }).join('');
    
    dashStudentList.innerHTML = listHtml;
    const avg = Math.round(totalPctSum / students.length);
    dashAvgAttendance.innerText = `${avg}%`;
}

// ==== View Student Details Modal ====
window.viewStudentDetails = function(studentId) {
    const student = students.find(s => s.id === studentId);
    if (!student) return;
    
    statsModalTitle.innerText = `Details: ${student.name} (${student.rollNo})`;
    
    let html = '';
    for(const examId in marksRecords) {
        const examRecord = marksRecords[examId];
        const exam = exams.find(e => e.id === examId);
        if(!exam) continue;
        
        for(const subId in examRecord) {
            const studentMark = examRecord[subId][studentId];
            if(studentMark !== undefined) {
                const subName = subjects.find(s => s.id === subId)?.name || 'Unknown';
                const pct = Math.round((studentMark / exam.maxMarks) * 100);
                
                let pctClass = 'high';
                if(pct < 50) pctClass = 'low';
                else if (pct < 75) pctClass = 'med';

                html += `
                    <tr>
                        <td><strong>${exam.name}</strong></td>
                        <td>${subName}</td>
                        <td>${studentMark}</td>
                        <td>${exam.maxMarks}</td>
                        <td><span class="pct-badge ${pctClass}">${pct}%</span></td>
                    </tr>
                `;
            }
        }
    }
    
    if(html === '') {
        html = `<tr><td colspan="5" class="empty-state">No marks data found for this student.</td></tr>`;
    }
    
    studentStatsList.innerHTML = html;
    studentStatsModal.classList.remove('hidden');
}

document.addEventListener('DOMContentLoaded', init);
