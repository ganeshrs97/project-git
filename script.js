'use strict';

const STORAGE_KEY = 'careflow_patient_records_v1';
const patientForm = document.getElementById('patientForm');
const patientTableBody = document.getElementById('patientTableBody');
const searchInput = document.getElementById('searchInput');
const formMessage = document.getElementById('formMessage');
const dischargeDateInput = document.getElementById('dischargeDate');

let patients = loadPatients();

function loadPatients() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.filter(isValidPatient) : [];
  } catch (error) {
    console.warn('Could not read saved patient records.', error);
    return [];
  }
}

function isValidPatient(patient) {
  return patient && typeof patient.id === 'string' && typeof patient.name === 'string' &&
    typeof patient.patientId === 'string' && typeof patient.room === 'string' &&
    typeof patient.doctor === 'string' && typeof patient.date === 'string' &&
    typeof patient.discharged === 'boolean';
}

function savePatients() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
    return true;
  } catch (error) {
    console.error('Could not save patient records.', error);
    formMessage.textContent = 'Unable to save. Check browser storage settings.';
    return false;
  }
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function createCell(text) {
  const cell = document.createElement('td');
  cell.textContent = text;
  return cell;
}

function renderPatients() {
  const query = searchInput.value.trim().toLowerCase();
  const visiblePatients = patients.filter((patient) =>
    patient.name.toLowerCase().includes(query) || patient.patientId.toLowerCase().includes(query)
  );

  patientTableBody.replaceChildren();
  if (visiblePatients.length === 0) {
    const row = document.createElement('tr');
    row.className = 'empty-row';
    const cell = document.createElement('td');
    cell.colSpan = 5;
    cell.textContent = patients.length ? 'No matching patient found.' : 'No patient records yet. Add a patient to get started.';
    row.appendChild(cell);
    patientTableBody.appendChild(row);
  }

  visiblePatients.forEach((patient) => {
    const row = document.createElement('tr');
    const nameCell = createCell(`${patient.name} · ${patient.patientId}`);
    row.appendChild(nameCell);
    row.appendChild(createCell(patient.room));
    row.appendChild(createCell(formatDate(patient.date)));

    const statusCell = document.createElement('td');
    const status = document.createElement('span');
    status.className = patient.discharged ? 'status done' : 'status';
    status.textContent = patient.discharged ? 'Discharged' : 'Pending';
    statusCell.appendChild(status);
    row.appendChild(statusCell);

    const actionCell = document.createElement('td');
    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'action-button';
    action.textContent = patient.discharged ? 'Undo' : 'Discharge';
    action.setAttribute('aria-label', `${patient.discharged ? 'Undo discharge for' : 'Mark as discharged'} ${patient.name}`);
    action.addEventListener('click', () => toggleDischarge(patient.id));
    actionCell.appendChild(action);
    row.appendChild(actionCell);
    patientTableBody.appendChild(row);
  });

  document.getElementById('totalCount').textContent = String(patients.length);
  document.getElementById('pendingCount').textContent = String(patients.filter((p) => !p.discharged).length);
  document.getElementById('dischargedCount').textContent = String(patients.filter((p) => p.discharged).length);
  document.getElementById('recordCount').textContent = `${patients.length} record${patients.length === 1 ? '' : 's'}`;
}

function toggleDischarge(id) {
  patients = patients.map((patient) => patient.id === id ? { ...patient, discharged: !patient.discharged } : patient);
  if (savePatients()) renderPatients();
}

patientForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!patientForm.reportValidity()) return;

  const formData = new FormData(patientForm);
  const patientId = String(formData.get('patientId')).trim();
  const duplicate = patients.some((patient) => patient.patientId.toLowerCase() === patientId.toLowerCase());
  if (duplicate) {
    formMessage.textContent = 'This patient ID already exists. Please use a unique ID.';
    return;
  }

  const patient = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: String(formData.get('patientName')).trim(),
    patientId,
    room: String(formData.get('roomNumber')).trim(),
    doctor: String(formData.get('doctorName')).trim(),
    date: String(formData.get('dischargeDate')),
    discharged: false
  };

  patients.unshift(patient);
  if (savePatients()) {
    patientForm.reset();
    dischargeDateInput.min = new Date().toISOString().slice(0, 10);
    formMessage.textContent = 'Patient details saved successfully.';
    renderPatients();
  } else {
    patients.shift();
  }
});

searchInput.addEventListener('input', renderPatients);

document.getElementById('menuButton').addEventListener('click', () => {
  const sidebar = document.getElementById('sidebar');
  const isOpen = sidebar.classList.toggle('open');
  document.getElementById('menuButton').setAttribute('aria-expanded', String(isOpen));
});

document.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.nav-link').forEach((item) => item.classList.remove('active'));
    link.classList.add('active');
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('menuButton').setAttribute('aria-expanded', 'false');
  });
});

const today = new Date();
document.getElementById('todayLabel').textContent = today.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
document.getElementById('yearLabel').textContent = String(today.getFullYear());
dischargeDateInput.min = today.toISOString().slice(0, 10);
renderPatients();
