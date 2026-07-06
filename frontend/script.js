// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// DOM Elements
const noteInput = document.getElementById('noteInput');
const addNoteBtn = document.getElementById('addNoteBtn');
const noteList = document.getElementById('noteList');
const noteCounter = document.getElementById('noteCounter');
const footerNoteCount = document.getElementById('footerNoteCount');
const lastUpdated = document.getElementById('lastUpdated');

// State
let notes = [];
let editingNoteId = null;

// Fetch all notes
async function fetchNotes() {
    try {
        const response = await fetch(`${API_BASE_URL}/notes`);
        if (!response.ok) throw new Error('Failed to fetch notes');
        notes = await response.json();
        renderNotes();
        updateCounters();
        updateLastUpdated();
    } catch (error) {
        console.error('Error fetching notes:', error);
        showError('Failed to load notes. Please check if the server is running.');
    }
}

// Add a new note
async function addNote() {
    const text = noteInput.value.trim();
    if (!text) {
        showError('Please enter some text for your note.');
        noteInput.focus();
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/notes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to create note');
        }

        const newNote = await response.json();
        notes.unshift(newNote); // Add to beginning for newest first
        renderNotes();
        updateCounters();
        updateLastUpdated();
        noteInput.value = '';
        noteInput.focus();
    } catch (error) {
        console.error('Error adding note:', error);
        showError(error.message || 'Failed to save note. Please try again.');
    }
}

// Delete a note
async function deleteNote(id) {
    if (!confirm('Are you sure you want to delete this note?')) return;

    try {
        const response = await fetch(`${API_BASE_URL}/notes/${id}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to delete note');
        }

        notes = notes.filter(note => note.id !== id);
        renderNotes();
        updateCounters();
        updateLastUpdated();
    } catch (error) {
        console.error('Error deleting note:', error);
        showError('Failed to delete note. Please try again.');
    }
}

// Update a note
async function updateNote(id, text) {
    try {
        const response = await fetch(`${API_BASE_URL}/notes/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to update note');
        }

        const updatedNote = await response.json();
        const index = notes.findIndex(n => n.id === id);
        if (index !== -1) {
            notes[index] = updatedNote;
        }
        renderNotes();
        updateCounters();
        updateLastUpdated();
    } catch (error) {
        console.error('Error updating note:', error);
        showError('Failed to update note. Please try again.');
    }
}

// Render notes
function renderNotes() {
    if (notes.length === 0) {
        noteList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-sticky-note"></i>
                <p>No notes yet. Start writing your first note above!</p>
            </div>
        `;
        return;
    }

    let html = '';
    notes.forEach(note => {
        const isEditing = editingNoteId === note.id;
        html += `
            <div class="note-item" data-id="${note.id}">
                <div class="note-content">
                    <div class="note-timestamp">
                        <i class="far fa-clock"></i> ${note.timestamp}
                    </div>
                    ${isEditing ? `
                        <textarea class="edit-textarea" rows="2">${escapeHtml(note.text)}</textarea>
                        <div class="edit-actions">
                            <button class="btn-save-edit" onclick="saveEdit(${note.id})">
                                <i class="fas fa-check"></i> Save
                            </button>
                            <button class="btn-cancel-edit" onclick="cancelEdit()">
                                Cancel
                            </button>
                        </div>
                    ` : `
                        <div class="note-text">${escapeHtml(note.text)}</div>
                    `}
                </div>
                ${!isEditing ? `
                    <div class="note-actions">
                        <button class="btn-edit" onclick="startEdit(${note.id})" title="Edit note">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-delete" onclick="deleteNote(${note.id})" title="Delete note">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    });
    noteList.innerHTML = html;
}

// Start editing a note
function startEdit(id) {
    editingNoteId = id;
    renderNotes();
    // Focus the textarea after render
    const textarea = document.querySelector('.edit-textarea');
    if (textarea) {
        textarea.focus();
        textarea.select();
    }
}

// Cancel editing
function cancelEdit() {
    editingNoteId = null;
    renderNotes();
}

// Save edited note
async function saveEdit(id) {
    const textarea = document.querySelector('.edit-textarea');
    if (!textarea) return;
    
    const text = textarea.value.trim();
    if (!text) {
        showError('Note text cannot be empty.');
        textarea.focus();
        return;
    }

    await updateNote(id, text);
    editingNoteId = null;
}

// Update counters
function updateCounters() {
    const count = notes.length;
    const text = `${count} Note${count !== 1 ? 's' : ''}`;
    noteCounter.textContent = text;
    footerNoteCount.textContent = count;
}

// Update last updated timestamp
function updateLastUpdated() {
    const now = new Date();
    const options = { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric',
        hour: '2-digit', 
        minute: '2-digit'
    };
    lastUpdated.textContent = `Last updated: ${now.toLocaleDateString('en-US', options)}`;
}

// Show error message
function showError(message) {
    // Simple error toast
    const existing = document.querySelector('.error-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'error-toast';
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #ef4444;
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
        max-width: 400px;
        z-index: 1000;
        animation: slideIn 0.3s ease;
        font-weight: 500;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add styles for animations
const styleSheet = document.createElement('style');
styleSheet.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(styleSheet);

// Event Listeners
addNoteBtn.addEventListener('click', addNote);

noteInput.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        addNote();
    }
});

// Load notes on page load
document.addEventListener('DOMContentLoaded', fetchNotes);

// Auto-refresh notes every 30 seconds
setInterval(fetchNotes, 30000);

// Keyboard shortcut for focusing the note input
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        noteInput.focus();
    }
});