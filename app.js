// looading saved notes from localStorage
let notes = JSON.parse(localStorage.getItem('geonotes_items') || '[]');
let photo = '';
let loc = '';
let stream = null;

function el(id) {
  return document.getElementById(id);
}

// safety function with basic HTML escaping to avoid bugs .innerHTML
function clean(text) {
  return String(text || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

// simple save function to store notes in localStorage
function saveAll() {
  localStorage.setItem('geonotes_items', JSON.stringify(notes));
}

// switch between the 3 views: #notes, #add, #info
function showView() {
  let page = 'notes';
  if (location.hash === '#add') page = 'add';
  if (location.hash === '#info') page = 'info';
  if (page !== 'add') stopCamera();

  el('view-notes').hidden = page !== 'notes';
  el('view-add').hidden = page !== 'add';
  el('view-info').hidden = page !== 'info';

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.view === page);
  });

  if (page === 'notes') renderNotes();
  if (page === 'info') {
    el('info-status').textContent = navigator.onLine ? 'Online' : 'Offline';
    el('info-count').textContent = notes.length;
  }
}

// display saved notes on the first screen
function renderNotes() {
  el('empty-state').hidden = notes.length > 0;
  let html = '';
  for (let n of notes) {
    html += `<article class="card stack note-card">
      ${n.photo ? `<img src="${n.photo}" alt="Note photo">` : ''}
      <h2>${clean(n.title)}</h2>
      ${n.body ? `<p>${clean(n.body)}</p>` : ''}
      ${n.location ? `<p class="hint">Location: ${clean(n.location)}</p>` : ''}
      <p class="hint">${new Date(n.createdAt).toLocaleString()}</p>
      <button type="button" class="btn danger" onclick="deleteNote('${n.id}')">Delete</button>
    </article>`;
  }
  el('notes-list').innerHTML = html;
}

function deleteNote(id) {
  notes = notes.filter((n) => n.id !== id);
  saveAll();
  renderNotes();
}

// native feature 1 -- Camera (MediaDevices API)
function makePhoto(source, w, h) {
  let canvas = el('camera-canvas');
  let scale = Math.min(1, 400 / w);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);

  photo = canvas.toDataURL('image/jpeg', 0.7);
  el('photo-preview').src = photo;
  el('photo-preview').hidden = false;
  el('camera-status').textContent = 'Photo attached.';
}

async function openCamera() {
  stopCamera();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true });
    el('camera-video').srcObject = stream;
    el('camera-video').hidden = false;
    el('btn-snap').hidden = false;
    await el('camera-video').play();
    el('camera-status').textContent = 'Camera ready. Click "Take Photo".';
  } catch (err) {
    el('camera-status').textContent = 'Camera unavailable. You can use "Choose File".';
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  el('camera-video').srcObject = null;
  el('camera-video').hidden = true;
  el('btn-snap').hidden = true;
}

function takePhoto() {
  let v = el('camera-video');
  if (!stream) return;
  if (!v.videoWidth) {
    el('camera-status').textContent = 'Camera is still loading, try clicking "Take Photo" again.';
    return;
  }
  makePhoto(v, v.videoWidth, v.videoHeight);
  stopCamera();
}

// fallback --  attach a photo from device files
el('photo-file').onchange = (e) => {
  let file = e.target.files[0];
  if (!file) return;
  let img = new Image();
  img.onload = () => {
    makePhoto(img, img.width, img.height);
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
};

// native feature 2 -- Geolocation API + OpenStreetMap auto adress lookup
function getLocation() {
  if (!navigator.geolocation) {
    el('location-status').textContent = 'Geolocation not supported.';
    return;
  }
  el('location-status').textContent = 'Getting location...';
  navigator.geolocation.getCurrentPosition(async (pos) => {
    let lat = pos.coords.latitude.toFixed(5);
    let lng = pos.coords.longitude.toFixed(5);
    loc = lat + ', ' + lng;
    try {
      let res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      let data = await res.json();
      if (data.display_name) loc = data.display_name;
    } catch (e) {}
    el('location-status').textContent = 'Location: ' + loc;
  }, () => {
    el('location-status').textContent = 'Could not get location.';
  });
}

// save a new note from the form
el('note-form').onsubmit = (e) => {
  e.preventDefault();
  if (!photo && stream) takePhoto();
  notes.unshift({
    id: String(Date.now()),
    title: el('note-title').value.trim(),
    body: el('note-body').value.trim(),
    photo: photo,
    location: loc,
    createdAt: Date.now()
  });
  saveAll();
  stopCamera();
  el('note-form').reset();
  photo = '';
  loc = '';
  el('photo-preview').hidden = true;
  el('photo-preview').removeAttribute('src');
  el('camera-status').textContent = '';
  el('location-status').textContent = 'No location attached.';
  location.hash = '#notes';
};

// cleaning all saved notes
el('btn-clear').onclick = () => {
  if (confirm('Delete all notes?')) {
    notes = [];
    saveAll();
    showView();
  }
};

el('btn-camera').onclick = openCamera;
el('btn-snap').onclick = takePhoto;
el('btn-location').onclick = getLocation;

// show or hide the offline banner when connection changes
function checkOnline() {
  el('offline-banner').hidden = navigator.onLine;
  if (!el('view-info').hidden) showView();
}

window.ononline = checkOnline;
window.onoffline = checkOnline;
window.onhashchange = showView;

// REGISTER SERVICE WORKER FOR OFFLINE SUPPORT
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
}

checkOnline();
showView();
