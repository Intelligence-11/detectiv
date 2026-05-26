// ---- Firebase imports ----
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, doc, getDocs, addDoc, updateDoc, deleteDoc, query, where } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Firebase конфигурация
const firebaseConfig = {
    apiKey: "AIzaSyCPFC1HEtAXblZ1RxUg0BGp6x8X2LsuIuw",
    authDomain: "detectiveboard-d45f3.firebaseapp.com",
    projectId: "detectiveboard-d45f3",
    storageBucket: "detectiveboard-d45f3.firebasestorage.app",
    messagingSenderId: "925906572020",
    appId: "1:925906572020:web:3d95e33b6de0f36ba984a1"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ---- Card colors ----
const CARD_COLORS = [
    { value: '',        bg: '#fffef0', dark: false, label: 'Bianco' },
    { value: '#f5e6c8', bg: '#f5e6c8', dark: false, label: 'Manila' },
    { value: '#f5d0c8', bg: '#f5d0c8', dark: false, label: 'Rosa'   },
    { value: '#d5e8d0', bg: '#d5e8d0', dark: false, label: 'Verde'  },
    { value: '#2a1e14', bg: '#2a1e14', dark: true,  label: 'Scuro'  },
];

function getColorEntry(color) {
    return CARD_COLORS.find(c => c.value === (color || '')) || CARD_COLORS[0];
}

const MAX_IMAGE_BYTES = 1024 * 1024;
const MAX_IMAGE_ERROR = 'File too large. Maximum image size is 1 MB.';

function setFormError(elementId, message) {
    const el = document.getElementById(elementId);
    if (el) el.textContent = message || '';
}

function clearCreateCardError() { setFormError('card-form-error', ''); }
function clearEditCardError() { setFormError('edit-card-form-error', ''); }

function validateImageSize(inputId, errorId) {
    const file = document.getElementById(inputId).files[0];
    if (!file || file.size <= MAX_IMAGE_BYTES) return true;
    setFormError(errorId, MAX_IMAGE_ERROR);
    return false;
}

// ---- Auth state ----
const TOKEN_KEY = 'db_token';
let currentUser = null;

function getToken() { return localStorage.getItem(TOKEN_KEY); }
function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
function clearToken() { localStorage.removeItem(TOKEN_KEY); }

async function checkAuth() {
    const token = getToken();
    const username = localStorage.getItem('db_username');
    
    console.log('checkAuth - token:', !!token, 'username:', username);
    
    if (token && username) {
        currentUser = { username: username };
        onLoggedIn();
    } else {
        onLoggedOut();
    }
}

function onLoggedIn() {
    const username = localStorage.getItem('db_username');
    console.log('onLoggedIn - showing UI for:', username);
    
    if (!username) return;
    
    const authUsernameSpan = document.getElementById('auth-username');
    if (authUsernameSpan) authUsernameSpan.textContent = username;
    
    const loggedOutDiv = document.getElementById('auth-logged-out');
    const loggedInDiv = document.getElementById('auth-logged-in');
    const menuToggle = document.getElementById('menu-toggle');
    const toolbar = document.getElementById('toolbar');
    const noBoardMsg = document.getElementById('no-board-msg');
    const noBoardText = document.getElementById('no-board-text');
    const authLogo = document.getElementById('auth-logo');
    
    if (loggedOutDiv) loggedOutDiv.style.display = 'none';
    if (loggedInDiv) loggedInDiv.style.display = 'flex';
    if (menuToggle) {
        menuToggle.style.display = 'block';
        console.log('menu-toggle shown');
    }
    if (toolbar) toolbar.style.display = 'flex';
    if (noBoardText) noBoardText.textContent = 'Open the menu to load or create a board';
    if (authLogo) authLogo.setAttribute('href', 'board.html');
    if (noBoardMsg) noBoardMsg.style.display = '';
    
    loadBoards();
}

function onLoggedOut() {
    console.log('onLoggedOut - hiding UI');
    currentUser = null;
    
    const loggedOutDiv = document.getElementById('auth-logged-out');
    const loggedInDiv = document.getElementById('auth-logged-in');
    const menuToggle = document.getElementById('menu-toggle');
    const toolbar = document.getElementById('toolbar');
    const noBoardMsg = document.getElementById('no-board-msg');
    const noBoardText = document.getElementById('no-board-text');
    const authLogo = document.getElementById('auth-logo');
    
    if (loggedOutDiv) loggedOutDiv.style.display = 'flex';
    if (loggedInDiv) loggedInDiv.style.display = 'none';
    if (menuToggle) menuToggle.style.display = 'none';
    if (toolbar) toolbar.style.display = 'none';
    if (noBoardMsg) noBoardMsg.style.display = '';
    if (noBoardText) noBoardText.textContent = 'Log in to use DetectiveBoard';
    if (authLogo) authLogo.setAttribute('href', 'index.html');
    
    closeMenu();
    currentBoardId = null;
    clearBoard();
}

// Firebase Auth handlers
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');
    if (errorEl) errorEl.textContent = '';
    
    try {
        const email = `${username}@detectiveboard.local`;
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const token = await userCredential.user.getIdToken();
        setToken(token);
        localStorage.setItem('db_username', username);
        currentUser = { username: username };
        closeLoginModal();
        onLoggedIn();
    } catch (error) {
        console.error('Login error:', error.message);
        if (errorEl) errorEl.textContent = 'Invalid username or password';
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const username = document.getElementById('register-username').value.trim();
    const password = document.getElementById('register-password').value;
    const errorEl = document.getElementById('register-error');
    if (errorEl) errorEl.textContent = '';
    
    try {
        const email = `${username}@detectiveboard.local`;
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const token = await userCredential.user.getIdToken();
        setToken(token);
        localStorage.setItem('db_username', username);
        currentUser = { username: username };
        closeRegisterModal();
        onLoggedIn();
    } catch (error) {
        console.error('Register error:', error.message);
        if (errorEl) {
            if (error.code === 'auth/email-already-in-use') {
                errorEl.textContent = 'Username already exists';
            } else if (error.code === 'auth/weak-password') {
                errorEl.textContent = 'Password should be at least 6 characters';
            } else {
                errorEl.textContent = error.message;
            }
        }
    }
}

async function logout() {
    await signOut(auth);
    clearToken();
    localStorage.removeItem('db_username');
    window.location.href = 'index.html';
}

function openLoginModal() {
    const modal = document.getElementById('login-modal-overlay');
    if (modal) modal.classList.add('open');
    const form = document.getElementById('login-form');
    if (form) form.reset();
    const errorEl = document.getElementById('login-error');
    if (errorEl) errorEl.textContent = '';
    setTimeout(() => {
        const usernameInput = document.getElementById('login-username');
        if (usernameInput) usernameInput.focus();
    }, 50);
}

function closeLoginModal() {
    const modal = document.getElementById('login-modal-overlay');
    if (modal) modal.classList.remove('open');
}

function openRegisterModal() {
    const modal = document.getElementById('register-modal-overlay');
    if (modal) modal.classList.add('open');
    const form = document.getElementById('register-form');
    if (form) form.reset();
    const errorEl = document.getElementById('register-error');
    if (errorEl) errorEl.textContent = '';
    setTimeout(() => {
        const usernameInput = document.getElementById('register-username');
        if (usernameInput) usernameInput.focus();
    }, 50);
}

function closeRegisterModal() {
    const modal = document.getElementById('register-modal-overlay');
    if (modal) modal.classList.remove('open');
}

// ---- Board state ----
let currentBoardId = null;
let currentBoardShareToken = null;
let cards = [];
let notes = [];
let connections = [];
let selectedCardIds = new Set();
let selectedNoteIds = new Set();
let editingCardId = null;
let pendingCreatePos = null;
let pendingNoteCreatePos = null;

// ---- Pan / Zoom state ----
let panX = 0;
let panY = 0;
let zoom = 1;
const MIN_ZOOM = 0.15;
const MAX_ZOOM = 4;

// ---- Firebase Firestore helpers ----
async function getBoards() {
    if (!currentUser) return [];
    const boardsRef = collection(db, 'users', currentUser.username, 'boards');
    const snapshot = await getDocs(boardsRef);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

async function createBoard(name) {
    const boardsRef = collection(db, 'users', currentUser.username, 'boards');
    const docRef = await addDoc(boardsRef, { name, createdAt: new Date().toISOString() });
    return { id: docRef.id, name };
}

async function updateBoard(boardId, name) {
    const boardRef = doc(db, 'users', currentUser.username, 'boards', boardId);
    await updateDoc(boardRef, { name });
}

async function deleteBoardById(boardId) {
    const cardsRef = collection(db, 'users', currentUser.username, 'boards', boardId, 'cards');
    const cardsSnapshot = await getDocs(cardsRef);
    for (const cardDoc of cardsSnapshot.docs) {
        await deleteDoc(doc(db, 'users', currentUser.username, 'boards', boardId, 'cards', cardDoc.id));
    }
    
    const notesRef = collection(db, 'users', currentUser.username, 'boards', boardId, 'notes');
    const notesSnapshot = await getDocs(notesRef);
    for (const noteDoc of notesSnapshot.docs) {
        await deleteDoc(doc(db, 'users', currentUser.username, 'boards', boardId, 'notes', noteDoc.id));
    }
    
    const connectionsRef = collection(db, 'users', currentUser.username, 'boards', boardId, 'connections');
    const connectionsSnapshot = await getDocs(connectionsRef);
    for (const connDoc of connectionsSnapshot.docs) {
        await deleteDoc(doc(db, 'users', currentUser.username, 'boards', boardId, 'connections', connDoc.id));
    }
    
    const boardRef = doc(db, 'users', currentUser.username, 'boards', boardId);
    await deleteDoc(boardRef);
}

async function loadBoardData(boardId) {
    const cardsRef = collection(db, 'users', currentUser.username, 'boards', boardId, 'cards');
    const cardsSnapshot = await getDocs(cardsRef);
    const cardsData = cardsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    const notesRef = collection(db, 'users', currentUser.username, 'boards', boardId, 'notes');
    const notesSnapshot = await getDocs(notesRef);
    const notesData = notesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    const connectionsRef = collection(db, 'users', currentUser.username, 'boards', boardId, 'connections');
    const connectionsSnapshot = await getDocs(connectionsRef);
    const connectionsData = connectionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    return { cards: cardsData, notes: notesData, connections: connectionsData };
}

async function createCard(boardId, cardData) {
    const cardsRef = collection(db, 'users', currentUser.username, 'boards', boardId, 'cards');
    const docRef = await addDoc(cardsRef, cardData);
    return { id: docRef.id, ...cardData };
}

async function updateCard(cardId, cardData) {
    const cardRef = doc(db, 'users', currentUser.username, 'boards', currentBoardId, 'cards', cardId);
    await updateDoc(cardRef, cardData);
}

async function deleteCard(cardId) {
    const cardRef = doc(db, 'users', currentUser.username, 'boards', currentBoardId, 'cards', cardId);
    await deleteDoc(cardRef);
}

async function createNote(boardId, noteData) {
    const notesRef = collection(db, 'users', currentUser.username, 'boards', boardId, 'notes');
    const docRef = await addDoc(notesRef, noteData);
    return { id: docRef.id, ...noteData };
}

async function updateNote(noteId, noteData) {
    const noteRef = doc(db, 'users', currentUser.username, 'boards', currentBoardId, 'notes', noteId);
    await updateDoc(noteRef, noteData);
}

async function deleteNote(noteId) {
    const noteRef = doc(db, 'users', currentUser.username, 'boards', currentBoardId, 'notes', noteId);
    await deleteDoc(noteRef);
}

async function createConnection(card_id_1, card_id_2) {
    const connectionsRef = collection(db, 'users', currentUser.username, 'boards', currentBoardId, 'connections');
    const docRef = await addDoc(connectionsRef, { card_id_1, card_id_2 });
    return { id: docRef.id, card_id_1, card_id_2 };
}

async function deleteConnection(card_id_1, card_id_2) {
    const connectionsRef = collection(db, 'users', currentUser.username, 'boards', currentBoardId, 'connections');
    const q = query(connectionsRef, where('card_id_1', 'in', [card_id_1, card_id_2]));
    const snapshot = await getDocs(q);
    for (const doc of snapshot.docs) {
        const data = doc.data();
        if ((data.card_id_1 === card_id_1 && data.card_id_2 === card_id_2) ||
            (data.card_id_1 === card_id_2 && data.card_id_2 === card_id_1)) {
            await deleteDoc(doc.ref);
        }
    }
}

// ---- Board loading ----
async function loadBoards() {
    try {
        const boards = await getBoards();
        renderBoardsList(boards);
    } catch (error) {
        console.error('Error loading boards:', error);
    }
}

function renderBoardsList(boardsData) {
    const list = document.getElementById('boards-list');
    if (!list) return;
    list.innerHTML = '';
    if (boardsData.length === 0) {
        list.innerHTML = '<p style="font-size:12px;opacity:0.5;padding:6px 0">No boards yet.</p>';
        return;
    }
    boardsData.forEach(b => {
        const item = document.createElement('div');
        item.className = 'board-item' + (b.id === currentBoardId ? ' active' : '');
        item.innerHTML = `
            <span class="board-item-name">${escHtml(b.name)}</span>
            <button class="board-rename-btn" title="Rename board">✎</button>
            <button class="board-delete-btn" title="Delete board">&times;</button>
        `;
        const nameSpan = item.querySelector('.board-item-name');
        if (nameSpan) {
            nameSpan.addEventListener('click', () => {
                const menu = document.getElementById('menu');
                if (menu) menu.classList.remove('open');
                loadBoard(b.id);
            });
        }
        const renameBtn = item.querySelector('.board-rename-btn');
        if (renameBtn) {
            renameBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                startRenameBoard(item, b);
            });
        }
        const deleteBtn = item.querySelector('.board-delete-btn');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteBoardById(b.id, b.name);
            });
        }
        list.appendChild(item);
    });
}

async function onCreateBoard(e) {
    e.preventDefault();
    const input = document.getElementById('new-board-name');
    const name = input ? input.value.trim() : '';
    if (!name) return;
    
    try {
        const board = await createBoard(name);
        if (input) input.value = '';
        await loadBoards();
        loadBoard(board.id);
    } catch (error) {
        console.error('Error creating board:', error);
    }
}

function startRenameBoard(item, b) {
    const nameSpan = item.querySelector('.board-item-name');
    const renameBtn = item.querySelector('.board-rename-btn');
    const deleteBtn = item.querySelector('.board-delete-btn');

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'board-rename-input';
    input.value = b.name;

    if (nameSpan) nameSpan.replaceWith(input);
    if (renameBtn) renameBtn.style.display = 'none';
    if (deleteBtn) deleteBtn.style.display = 'none';
    input.focus();
    input.select();

    let done = false;

    const commit = async () => {
        if (done) return;
        done = true;
        const newName = input.value.trim();
        if (newName && newName !== b.name) {
            try {
                await updateBoard(b.id, newName);
            } catch (error) {
                console.error('Error renaming board:', error);
            }
        }
        loadBoards();
    };

    const cancel = () => {
        if (done) return;
        done = true;
        loadBoards();
    };

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); commit(); }
        if (e.key === 'Escape') { e.preventDefault(); cancel(); }
    });
    input.addEventListener('blur', commit);
}

async function loadBoard(boardId) {
    try {
        const data = await loadBoardData(boardId);
        currentBoardId = boardId;
        clearBoard();
        
        connections = data.connections;
        data.cards.forEach(card => addCard(card));
        data.notes.forEach(note => addNote(note));
        renderConnections();

        const noBoardMsg = document.getElementById('no-board-msg');
        const toolbar = document.getElementById('toolbar');
        if (noBoardMsg) noBoardMsg.style.display = 'none';
        if (toolbar) toolbar.style.display = '';
        updateShareButton();
        loadBoards();
    } catch (error) {
        console.error('Error loading board:', error);
    }
}

function clearBoard() {
    document.querySelectorAll('.card').forEach(el => el.remove());
    document.querySelectorAll('.note').forEach(el => el.remove());
    const svg = document.getElementById('connections-svg');
    if (svg) svg.innerHTML = '';
    selectedCardIds.clear();
    selectedNoteIds.clear();
    cards = [];
    notes = [];
    connections = [];
    currentBoardShareToken = null;
    updateToolbar();
    const shareBtn = document.getElementById('share-btn');
    if (shareBtn) shareBtn.style.display = 'none';
    updateShareBanner();
}

// ---- Card creation ----
function addCard(cardData) {
    const card = { ...cardData };
    card.el = createCardElement(card);
    const canvas = document.getElementById('canvas');
    if (canvas) canvas.appendChild(card.el);
    cards.push(card);
    return card;
}

function createCardElement(card) {
    const el = document.createElement('div');
    el.className = 'card';
    if (card.inactive) el.classList.add('card-inactive');
    el.style.left = card.pos_x + 'px';
    el.style.top = card.pos_y + 'px';
    el.dataset.id = card.id;

    const colorEntry = getColorEntry(card.color);
    el.style.background = colorEntry.bg;
    if (colorEntry.dark) el.classList.add('card-dark');

    const pinPos = card.pin_position || 'center';
    const colorDotsHtml = CARD_COLORS.map(c => {
        const isActive = (card.color || '') === c.value;
        const extraStyle = c.value === '' ? 'box-shadow:inset 0 0 0 1px #c0a888;' : '';
        return `<span class="card-color-dot${isActive ? ' active' : ''}" data-color="${c.value}" style="background:${c.bg};${extraStyle}" title="${c.label}"></span>`;
    }).join('');

    el.innerHTML = `
        <div class="card-pin pin-${pinPos}"></div>
        <div class="card-colors">${colorDotsHtml}</div>
        <div class="card-content">
            <div class="card-title">${escHtml(card.title)}</div>
            ${card.description ? `<div class="card-description">${escHtml(card.description)}</div>` : ''}
            ${card.image_path ? `<img src="${card.image_path}" class="card-image" alt="">` : ''}
        </div>
    `;

    el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        openEditPanel(card);
    });

    el.querySelectorAll('.card-color-dot').forEach(dot => {
        dot.addEventListener('mousedown', e => e.stopPropagation());
        dot.addEventListener('click', async (e) => {
            e.stopPropagation();
            const newColor = dot.dataset.color;
            if ((card.color || '') === newColor) return;
            card.color = newColor || null;
            applyCardColor(card);
            await updateCard(card.id, { color: card.color });
        });
    });

    makeDraggable(el, card);
    return el;
}

function applyCardColor(card) {
    const colorEntry = getColorEntry(card.color);
    card.el.style.background = colorEntry.bg;
    card.el.classList.toggle('card-dark', colorEntry.dark);
    card.el.querySelectorAll('.card-color-dot').forEach(dot => {
        dot.classList.toggle('active', dot.dataset.color === (card.color || ''));
    });
}

async function onCreateCard(e) {
    e.preventDefault();
    if (!currentBoardId) return;

    clearCreateCardError();
    if (!validateImageSize('card-image', 'card-form-error')) return;

    let x, y;
    if (pendingCreatePos) {
        x = pendingCreatePos.x;
        y = pendingCreatePos.y;
    } else {
        const viewW = window.innerWidth / zoom;
        const viewH = window.innerHeight / zoom;
        const originX = -panX / zoom;
        const originY = -panY / zoom;
        x = originX + Math.max(20, viewW * 0.1) + Math.random() * Math.max(100, viewW * 0.7);
        y = originY + Math.max(20, viewH * 0.1) + Math.random() * Math.max(100, viewH * 0.6);
    }

    const titleInput = document.getElementById('card-title');
    const descInput = document.getElementById('card-description');
    const colorInput = document.getElementById('modal-card-color');
    
    const title = titleInput ? titleInput.value : '';
    const description = descInput ? descInput.value : '';
    const color = colorInput ? colorInput.value : null;
    
    const cardData = {
        title,
        description: description || null,
        color,
        inactive: false,
        pin_position: 'center',
        pos_x: Math.round(x),
        pos_y: Math.round(y),
        created_at: new Date().toISOString()
    };

    try {
        const newCard = await createCard(currentBoardId, cardData);
        closeModal();
        addCard(newCard);
    } catch (error) {
        console.error('Error creating card:', error);
        setFormError('card-form-error', 'Unable to create card.');
    }
}

// ---- Drag & drop ----
function makeDraggable(el, card) {
    el.addEventListener('mousedown', (downEvent) => {
        if (downEvent.button !== 0) return;
        downEvent.preventDefault();
        downEvent.stopPropagation();

        const startX = downEvent.clientX;
        const startY = downEvent.clientY;
        const startPosX = card.pos_x;
        const startPosY = card.pos_y;
        let isDragging = false;

        function onMouseMove(e) {
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (!isDragging && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
                isDragging = true;
            }
            if (isDragging) {
                card.pos_x = startPosX + dx / zoom;
                card.pos_y = startPosY + dy / zoom;
                el.style.left = card.pos_x + 'px';
                el.style.top = card.pos_y + 'px';
                renderConnections();
            }
        }

        async function onMouseUp(upEvent) {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);

            if (!isDragging) {
                toggleSelection(card.id, upEvent.shiftKey);
            } else {
                await updateCard(card.id, { pos_x: card.pos_x, pos_y: card.pos_y });
            }
        }

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    });
}

// ---- Selection ----
function toggleSelection(cardId, additive) {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;

    if (!additive) {
        selectedCardIds.forEach(id => {
            const c = cards.find(x => x.id === id);
            if (c) c.el.classList.remove('selected');
        });
        selectedNoteIds.forEach(id => {
            const n = notes.find(x => x.id === id);
            if (n) n.el.classList.remove('selected');
        });
        selectedNoteIds.clear();
        const wasSelected = selectedCardIds.has(cardId);
        selectedCardIds.clear();
        if (!wasSelected) {
            selectedCardIds.add(cardId);
            card.el.classList.add('selected');
        }
    } else {
        if (selectedCardIds.has(cardId)) {
            selectedCardIds.delete(cardId);
            card.el.classList.remove('selected');
        } else {
            selectedCardIds.add(cardId);
            card.el.classList.add('selected');
        }
    }

    updateToolbar();
}

function toggleNoteSelection(noteId, additive) {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;

    if (!additive) {
        selectedCardIds.forEach(id => {
            const c = cards.find(x => x.id === id);
            if (c) c.el.classList.remove('selected');
        });
        selectedCardIds.clear();
        selectedNoteIds.forEach(id => {
            const n = notes.find(x => x.id === id);
            if (n) n.el.classList.remove('selected');
        });
        const wasSelected = selectedNoteIds.has(noteId);
        selectedNoteIds.clear();
        if (!wasSelected) {
            selectedNoteIds.add(noteId);
            note.el.classList.add('selected');
        }
    } else {
        if (selectedNoteIds.has(noteId)) {
            selectedNoteIds.delete(noteId);
            note.el.classList.remove('selected');
        } else {
            selectedNoteIds.add(noteId);
            note.el.classList.add('selected');
        }
    }

    updateToolbar();
}

function deselectAll() {
    selectedCardIds.forEach(id => {
        const c = cards.find(x => x.id === id);
        if (c) c.el.classList.remove('selected');
    });
    selectedCardIds.clear();
    selectedNoteIds.forEach(id => {
        const n = notes.find(x => x.id === id);
        if (n) n.el.classList.remove('selected');
    });
    selectedNoteIds.clear();
    updateToolbar();
}

// ---- Toolbar ----
function updateToolbar() {
    const connectBtn = document.getElementById('connect-btn');
    const disconnectBtn = document.getElementById('disconnect-btn');
    const deleteBtn = document.getElementById('delete-selected-btn');
    const editBtn = document.getElementById('edit-selected-btn');

    const hasSelection = selectedCardIds.size > 0 || selectedNoteIds.size > 0;
    if (deleteBtn) deleteBtn.style.display = hasSelection ? 'inline-block' : 'none';
    if (editBtn) editBtn.style.display = (selectedCardIds.size === 1 && selectedNoteIds.size === 0) ? 'inline-block' : 'none';

    if (selectedCardIds.size === 2 && selectedNoteIds.size === 0) {
        const [id1, id2] = [...selectedCardIds];
        if (areConnected(id1, id2)) {
            if (connectBtn) connectBtn.style.display = 'none';
            if (disconnectBtn) disconnectBtn.style.display = 'inline-block';
        } else {
            if (connectBtn) connectBtn.style.display = 'inline-block';
            if (disconnectBtn) disconnectBtn.style.display = 'none';
        }
    } else {
        if (connectBtn) connectBtn.style.display = 'none';
        if (disconnectBtn) disconnectBtn.style.display = 'none';
    }
}

function editSelectedCard() {
    if (selectedCardIds.size !== 1 || selectedNoteIds.size !== 0) return;
    const [id] = [...selectedCardIds];
    const card = cards.find(c => c.id === id);
    if (card) openEditPanel(card);
}

// ---- Connections ----
function areConnected(id1, id2) {
    return connections.some(c =>
        (c.card_id_1 === id1 && c.card_id_2 === id2) ||
        (c.card_id_1 === id2 && c.card_id_2 === id1)
    );
}

async function connectCards() {
    const [id1, id2] = [...selectedCardIds];
    try {
        const conn = await createConnection(id1, id2);
        connections.push(conn);
        renderConnections();
        updateToolbar();
    } catch (error) {
        console.error('Error creating connection:', error);
    }
}

async function disconnectCards() {
    const [id1, id2] = [...selectedCardIds];
    try {
        await deleteConnection(id1, id2);
        connections = connections.filter(c =>
            !((c.card_id_1 === id1 && c.card_id_2 === id2) ||
              (c.card_id_1 === id2 && c.card_id_2 === id1))
        );
        renderConnections();
        updateToolbar();
    } catch (error) {
        console.error('Error deleting connection:', error);
    }
}

// ---- SVG yarn rendering ----
function renderConnections() {
    const svg = document.getElementById('connections-svg');
    if (!svg) return;
    svg.innerHTML = '';
    const canvas = document.getElementById('canvas');
    if (canvas) canvas.appendChild(svg);

    const CARD_WIDTH = 210;
    const PIN_Y_OFFSET = 4;

    function pinCenterX(card) {
        const pos = card.pin_position || 'center';
        if (pos === 'left') return card.pos_x + 32;
        if (pos === 'right') return card.pos_x + CARD_WIDTH - 32;
        return card.pos_x + CARD_WIDTH / 2;
    }

    connections.forEach(conn => {
        const card1 = cards.find(c => c.id === conn.card_id_1);
        const card2 = cards.find(c => c.id === conn.card_id_2);
        if (!card1 || !card2) return;

        const x1 = pinCenterX(card1);
        const y1 = card1.pos_y + PIN_Y_OFFSET;
        const x2 = pinCenterX(card2);
        const y2 = card2.pos_y + PIN_Y_OFFSET;

        const dist = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
        const sag = Math.max(40, dist * 0.22);

        const cp1x = x1 + (x2 - x1) * 0.25;
        const cp1y = y1 + sag;
        const cp2x = x1 + (x2 - x1) * 0.75;
        const cp2y = y2 + sag;

        const shadow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        shadow.setAttribute('d', `M ${x1} ${y1} C ${cp1x} ${cp1y} ${cp2x} ${cp2y} ${x2} ${y2}`);
        shadow.setAttribute('stroke', 'rgba(0,0,0,0.25)');
        shadow.setAttribute('stroke-width', '4');
        shadow.setAttribute('fill', 'none');
        shadow.setAttribute('stroke-linecap', 'round');
        svg.appendChild(shadow);

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M ${x1} ${y1} C ${cp1x} ${cp1y} ${cp2x} ${cp2y} ${x2} ${y2}`);
        path.setAttribute('stroke', '#cc1a00');
        path.setAttribute('stroke-width', '2.5');
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('opacity', '0.88');
        svg.appendChild(path);
    });
}

// ---- Delete selected items ----
async function deleteSelected() {
    const cardCount = selectedCardIds.size;
    const noteCount = selectedNoteIds.size;
    const total = cardCount + noteCount;
    let msg;
    if (total === 1) {
        msg = cardCount === 1 ? 'Delete this card?' : 'Delete this note?';
    } else {
        msg = `Delete these ${total} items?`;
    }
    if (!confirm(msg)) return;

    const cardIdsToDelete = [...selectedCardIds];
    for (const id of cardIdsToDelete) {
        try {
            await deleteCard(id);
            const card = cards.find(c => c.id === id);
            if (card) card.el.remove();
            cards = cards.filter(c => c.id !== id);
            connections = connections.filter(c => c.card_id_1 !== id && c.card_id_2 !== id);
            selectedCardIds.delete(id);
        } catch (error) {
            console.error('Error deleting card:', error);
        }
    }

    const noteIdsToDelete = [...selectedNoteIds];
    for (const id of noteIdsToDelete) {
        try {
            await deleteNote(id);
            const note = notes.find(n => n.id === id);
            if (note) note.el.remove();
            notes = notes.filter(n => n.id !== id);
            selectedNoteIds.delete(id);
        } catch (error) {
            console.error('Error deleting note:', error);
        }
    }

    renderConnections();
    updateToolbar();
    closeEditPanel();
}

async function deleteEditingCard() {
    if (!editingCardId) return;
    selectedCardIds.clear();
    selectedCardIds.add(editingCardId);
    selectedNoteIds.clear();
    await deleteSelected();
}

// ---- Notes ----
function addNote(noteData) {
    const note = { ...noteData };
    note.el = createNoteElement(note);
    const canvas = document.getElementById('canvas');
    if (canvas) canvas.appendChild(note.el);
    notes.push(note);
    return note;
}

function createNoteElement(note) {
    const el = document.createElement('div');
    el.className = 'note';
    el.style.left = note.pos_x + 'px';
    el.style.top = note.pos_y + 'px';
    el.dataset.id = note.id;

    const textEl = document.createElement('div');
    textEl.className = 'note-text';
    textEl.textContent = note.content;
    el.appendChild(textEl);

    el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        startNoteEdit(note, el);
    });

    makeNoteDraggable(el, note);
    return el;
}

function startNoteEdit(note, el) {
    const textEl = el.querySelector('.note-text');
    if (!textEl) return;

    const originalContent = note.content;

    const textarea = document.createElement('textarea');
    textarea.className = 'note-edit-area';
    textarea.value = note.content;
    el.replaceChild(textarea, textEl);
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);

    let saved = false;

    async function save() {
        if (saved) return;
        saved = true;
        const newContent = textarea.value;
        const newTextEl = document.createElement('div');
        newTextEl.className = 'note-text';
        newTextEl.textContent = newContent;
        if (textarea.parentNode === el) {
            el.replaceChild(newTextEl, textarea);
        }
        if (newContent !== originalContent) {
            note.content = newContent;
            await updateNote(note.id, { content: newContent });
        }
    }

    function cancel() {
        if (saved) return;
        saved = true;
        const newTextEl = document.createElement('div');
        newTextEl.className = 'note-text';
        newTextEl.textContent = originalContent;
        if (textarea.parentNode === el) {
            el.replaceChild(newTextEl, textarea);
        }
    }

    textarea.addEventListener('blur', save);
    textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            textarea.removeEventListener('blur', save);
            cancel();
        }
    });
}

function makeNoteDraggable(el, note) {
    el.addEventListener('mousedown', (downEvent) => {
        if (downEvent.button !== 0) return;
        if (downEvent.target.tagName === 'TEXTAREA') return;
        downEvent.preventDefault();
        downEvent.stopPropagation();

        const startX = downEvent.clientX;
        const startY = downEvent.clientY;
        const startPosX = note.pos_x;
        const startPosY = note.pos_y;
        let isDragging = false;

        function onMouseMove(e) {
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (!isDragging && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
                isDragging = true;
            }
            if (isDragging) {
                note.pos_x = startPosX + dx / zoom;
                note.pos_y = startPosY + dy / zoom;
                el.style.left = note.pos_x + 'px';
                el.style.top = note.pos_y + 'px';
            }
        }

        async function onMouseUp(upEvent) {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            if (!isDragging) {
                toggleNoteSelection(note.id, upEvent.shiftKey);
            } else {
                await updateNote(note.id, { pos_x: note.pos_x, pos_y: note.pos_y });
            }
        }

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    });
}

// ---- Note Modal ----
function openNoteModal() {
    if (!currentBoardId) return;
    const modal = document.getElementById('note-modal-overlay');
    if (modal) modal.classList.add('open');
    setTimeout(() => {
        const content = document.getElementById('note-content');
        if (content) content.focus();
    }, 50);
}

function closeNoteModal() {
    const modal = document.getElementById('note-modal-overlay');
    if (modal) modal.classList.remove('open');
    const form = document.getElementById('note-form');
    if (form) form.reset();
    pendingNoteCreatePos = null;
}

async function onCreateNote(e) {
    e.preventDefault();
    if (!currentBoardId) return;

    const contentInput = document.getElementById('note-content');
    const content = contentInput ? contentInput.value : '';

    let x, y;
    if (pendingNoteCreatePos) {
        x = pendingNoteCreatePos.x;
        y = pendingNoteCreatePos.y;
    } else {
        const viewW = window.innerWidth / zoom;
        const viewH = window.innerHeight / zoom;
        const originX = -panX / zoom;
        const originY = -panY / zoom;
        x = originX + Math.max(20, viewW * 0.1) + Math.random() * Math.max(100, viewW * 0.7);
        y = originY + Math.max(20, viewH * 0.1) + Math.random() * Math.max(100, viewH * 0.6);
    }

    try {
        const noteData = await createNote(currentBoardId, {
            content,
            pos_x: Math.round(x),
            pos_y: Math.round(y),
            created_at: new Date().toISOString()
        });
        closeNoteModal();
        addNote(noteData);
    } catch (error) {
        console.error('Error creating note:', error);
    }
}

// ---- Modal ----
function openModal() {
    if (!currentBoardId) return;
    clearCreateCardError();
    const modal = document.getElementById('modal-overlay');
    if (modal) modal.classList.add('open');
    setTimeout(() => {
        const title = document.getElementById('card-title');
        if (title) title.focus();
    }, 50);
}

function closeModal() {
    const modal = document.getElementById('modal-overlay');
    if (modal) modal.classList.remove('open');
    const form = document.getElementById('card-form');
    if (form) form.reset();
    clearCreateCardError();
    const colorDots = document.querySelectorAll('#modal-color-picker .color-dot');
    colorDots.forEach(d => d.classList.remove('color-dot-selected'));
    const firstDot = document.querySelector('#modal-color-picker .color-dot[data-color=""]');
    if (firstDot) firstDot.classList.add('color-dot-selected');
    const colorInput = document.getElementById('modal-card-color');
    if (colorInput) colorInput.value = '';
    pendingCreatePos = null;
}

// ---- Edit Panel ----
function openEditPanel(card) {
    editingCardId = card.id;
    clearEditCardError();
    
    const titleInput = document.getElementById('edit-card-title');
    const descInput = document.getElementById('edit-card-description');
    const imageInput = document.getElementById('edit-card-image');
    const inactiveCheckbox = document.getElementById('edit-card-inactive');
    const colorInput = document.getElementById('edit-card-color');
    
    if (titleInput) titleInput.value = card.title || '';
    if (descInput) descInput.value = card.description || '';
    if (imageInput) imageInput.value = '';

    const imgWrap = document.getElementById('edit-current-image-wrap');
    const img = document.getElementById('edit-current-image');
    if (card.image_path && imgWrap && img) {
        img.src = card.image_path;
        imgWrap.style.display = '';
    } else if (imgWrap) {
        imgWrap.style.display = 'none';
        if (img) img.src = '';
    }

    const pinPos = card.pin_position || 'center';
    const radioButtons = document.querySelectorAll('input[name="pin_position"]');
    radioButtons.forEach(r => {
        r.checked = r.value === pinPos;
    });

    if (inactiveCheckbox) inactiveCheckbox.checked = !!card.inactive;

    const cardColor = card.color || '';
    const colorDots = document.querySelectorAll('#edit-color-picker .color-dot');
    colorDots.forEach(dot => {
        dot.classList.toggle('color-dot-selected', dot.dataset.color === cardColor);
    });
    if (colorInput) colorInput.value = cardColor;

    const panel = document.getElementById('edit-panel');
    if (panel) panel.classList.add('open');
    setTimeout(() => {
        if (titleInput) titleInput.focus();
    }, 50);
}

function closeEditPanel() {
    const panel = document.getElementById('edit-panel');
    if (panel) panel.classList.remove('open');
    editingCardId = null;
    const form = document.getElementById('edit-card-form');
    if (form) form.reset();
    clearEditCardError();
    const imgWrap = document.getElementById('edit-current-image-wrap');
    if (imgWrap) imgWrap.style.display = 'none';
}

async function onSaveEditCard(e) {
    e.preventDefault();
    if (!editingCardId) return;

    clearEditCardError();

    const titleInput = document.getElementById('edit-card-title');
    const descInput = document.getElementById('edit-card-description');
    const inactiveCheckbox = document.getElementById('edit-card-inactive');
    const colorInput = document.getElementById('edit-card-color');
    const selectedPin = document.querySelector('input[name="pin_position"]:checked');
    
    const title = titleInput ? titleInput.value : '';
    const description = descInput ? descInput.value : '';
    const inactive = inactiveCheckbox ? inactiveCheckbox.checked : false;
    const pin_position = selectedPin ? selectedPin.value : 'center';
    const color = colorInput ? colorInput.value : null;

    const updateData = {
        title,
        description: description || null,
        inactive,
        pin_position,
        color
    };

    try {
        await updateCard(editingCardId, updateData);
        
        const card = cards.find(c => c.id === editingCardId);
        if (card) {
            card.title = updateData.title;
            card.description = updateData.description;
            card.pin_position = updateData.pin_position;
            card.inactive = updateData.inactive;
            card.color = updateData.color;
            updateCardElement(card);
            renderConnections();
        }
        closeEditPanel();
    } catch (error) {
        console.error('Error saving card:', error);
        setFormError('edit-card-form-error', 'Unable to save card changes.');
    }
}

function updateCardElement(card) {
    const pinEl = card.el.querySelector('.card-pin');
    if (pinEl) pinEl.className = `card-pin pin-${card.pin_position || 'center'}`;
    card.el.classList.toggle('card-inactive', !!card.inactive);
    applyCardColor(card);

    const content = card.el.querySelector('.card-content');
    if (content) {
        content.innerHTML = `
            <div class="card-title">${escHtml(card.title)}</div>
            ${card.description ? `<div class="card-description">${escHtml(card.description)}</div>` : ''}
            ${card.image_path ? `<img src="${card.image_path}" class="card-image" alt="">` : ''}
        `;
    }
}

// ---- Share (placeholder) ----
function updateShareButton() {
    const btn = document.getElementById('share-btn');
    if (btn) {
        btn.style.display = currentBoardId ? 'inline-block' : 'none';
        btn.textContent = '🔗 Share';
        btn.classList.remove('share-btn-active');
    }
    updateShareBanner();
}

function updateShareBanner() {
    const banner = document.getElementById('share-url-banner');
    if (banner) banner.style.display = 'none';
    document.body.classList.remove('has-share-banner');
}

async function onShareToggle() {
    alert('Share functionality coming soon!');
}

function openShareModal(shareUrl) {}
function closeShareModal() {}
async function copyShareUrl() {}
async function copyShareBannerUrl() {}

// ---- Help Modal ----
function openHelpModal() {
    const modal = document.getElementById('help-modal-overlay');
    if (modal) modal.classList.add('open');
}

function closeHelpModal() {
    const modal = document.getElementById('help-modal-overlay');
    if (modal) modal.classList.remove('open');
}

// ---- Pan/Zoom functions ----
function updateTransform() {
    const canvas = document.getElementById('canvas');
    if (canvas) canvas.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
    const resetBtn = document.getElementById('reset-pan-btn');
    if (resetBtn) resetBtn.style.display = (panX !== 0 || panY !== 0) ? 'inline-block' : 'none';
}

function resetPan() {
    panX = 0;
    panY = 0;
    updateTransform();
}

function toggleMenu() {
    const menu = document.getElementById('menu');
    if (menu) menu.classList.toggle('open');
}

function closeMenu() {
    const menu = document.getElementById('menu');
    if (menu) menu.classList.remove('open');
}

// ---- Utilities ----
function escHtml(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str || ''));
    return div.innerHTML;
}

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();

    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const newBoardForm = document.getElementById('new-board-form');
    const cardForm = document.getElementById('card-form');
    const noteForm = document.getElementById('note-form');
    const editCardForm = document.getElementById('edit-card-form');
    
    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    if (registerForm) registerForm.addEventListener('submit', handleRegister);
    if (newBoardForm) newBoardForm.addEventListener('submit', onCreateBoard);
    if (cardForm) cardForm.addEventListener('submit', onCreateCard);
    if (noteForm) noteForm.addEventListener('submit', onCreateNote);
    if (editCardForm) editCardForm.addEventListener('submit', onSaveEditCard);

    // Color pickers
    const modalColorDots = document.querySelectorAll('#modal-color-picker .color-dot');
    modalColorDots.forEach(dot => {
        dot.addEventListener('click', () => {
            modalColorDots.forEach(d => d.classList.remove('color-dot-selected'));
            dot.classList.add('color-dot-selected');
            const colorInput = document.getElementById('modal-card-color');
            if (colorInput) colorInput.value = dot.dataset.color;
        });
    });

    const editColorDots = document.querySelectorAll('#edit-color-picker .color-dot');
    editColorDots.forEach(dot => {
        dot.addEventListener('click', () => {
            editColorDots.forEach(d => d.classList.remove('color-dot-selected'));
            dot.classList.add('color-dot-selected');
            const colorInput = document.getElementById('edit-card-color');
            if (colorInput) colorInput.value = dot.dataset.color;
        });
    });

    // Modal backdrop clicks
    const modalOverlay = document.getElementById('modal-overlay');
    if (modalOverlay) modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) closeModal(); });
    
    const noteModalOverlay = document.getElementById('note-modal-overlay');
    if (noteModalOverlay) noteModalOverlay.addEventListener('click', (e) => { if (e.target === noteModalOverlay) closeNoteModal(); });
    
    const loginModalOverlay = document.getElementById('login-modal-overlay');
    if (loginModalOverlay) loginModalOverlay.addEventListener('click', (e) => { if (e.target === loginModalOverlay) closeLoginModal(); });
    
    const registerModalOverlay = document.getElementById('register-modal-overlay');
    if (registerModalOverlay) registerModalOverlay.addEventListener('click', (e) => { if (e.target === registerModalOverlay) closeRegisterModal(); });
    
    const helpModalOverlay = document.getElementById('help-modal-overlay');
    if (helpModalOverlay) helpModalOverlay.addEventListener('click', (e) => { if (e.target === helpModalOverlay) closeHelpModal(); });
    
    const shareModalOverlay = document.getElementById('share-modal-overlay');
    if (shareModalOverlay) shareModalOverlay.addEventListener('click', (e) => { if (e.target === shareModalOverlay) closeShareModal(); });

    const boardElement = document.getElementById('board');
    if (boardElement) {
        boardElement.addEventListener('click', () => closeMenu());
        boardElement.addEventListener('click', (e) => {
            const board = document.getElementById('board');
            const canvas = document.getElementById('canvas');
            const svg = document.getElementById('connections-svg');
            if (e.target === board || e.target === canvas || e.target === svg) deselectAll();
        });

        boardElement.addEventListener('dblclick', (e) => {
            if (!currentBoardId) return;
            const board = document.getElementById('board');
            const canvas = document.getElementById('canvas');
            const svg = document.getElementById('connections-svg');
            if (e.target !== board && e.target !== canvas && e.target !== svg) return;
            const rect = board.getBoundingClientRect();
            pendingCreatePos = { x: (e.clientX - rect.left - panX) / zoom, y: (e.clientY - rect.top - panY) / zoom };
            openModal();
        });

        boardElement.addEventListener('mousedown', (e) => {
            if (e.button !== 1) return;
            e.preventDefault();
            const startX = e.clientX, startY = e.clientY;
            const startPanX = panX, startPanY = panY;
            boardElement.classList.add('panning');
            function onMouseMove(e) { panX = startPanX + (e.clientX - startX); panY = startPanY + (e.clientY - startY); updateTransform(); }
            function onMouseUp() { boardElement.classList.remove('panning'); document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp); }
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });

        boardElement.addEventListener('wheel', (e) => {
            e.preventDefault();
            if (e.ctrlKey) {
                const rect = boardElement.getBoundingClientRect();
                const mouseX = e.clientX - rect.left, mouseY = e.clientY - rect.top;
                const factor = e.deltaY < 0 ? 1.1 : 0.9;
                const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * factor));
                panX = mouseX - (mouseX - panX) * (newZoom / zoom);
                panY = mouseY - (mouseY - panY) * (newZoom / zoom);
                zoom = newZoom;
            } else {
                panX -= e.deltaX;
                panY -= e.deltaY;
            }
            updateTransform();
        }, { passive: false });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Delete' || e.key === 'Del') {
            if (selectedCardIds.size > 0 || selectedNoteIds.size > 0) deleteSelected();
        }
        if (e.key === 'Escape') {
            closeMenu(); closeModal(); closeNoteModal(); closeEditPanel();
            closeLoginModal(); closeRegisterModal(); closeHelpModal(); closeShareModal();
        }
    });

    // Делаем функции глобальными для HTML onclick
window.toggleMenu = toggleMenu;
window.openModal = openModal;
window.openNoteModal = openNoteModal;
window.editSelectedCard = editSelectedCard;
window.deleteSelected = deleteSelected;
window.connectCards = connectCards;
window.disconnectCards = disconnectCards;
window.onShareToggle = onShareToggle;
window.openHelpModal = openHelpModal;
window.closeHelpModal = closeHelpModal;
window.resetPan = resetPan;
window.openLoginModal = openLoginModal;
window.closeLoginModal = closeLoginModal;
window.openRegisterModal = openRegisterModal;
window.closeRegisterModal = closeRegisterModal;
window.copyShareUrl = copyShareUrl;
window.copyShareBannerUrl = copyShareBannerUrl;
window.logout = logout;
});