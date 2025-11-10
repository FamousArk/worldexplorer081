const STORAGE_KEY = 'globalItineraryItems';

// --- Global DOM References ---
let itineraryList, noItemsMessage, noteModal, noteForm, closeNoteModalBtn, 
    noteIdInput, noteCountryName, noteContent, addButton, backButton, 
    searchForm, countryInput, resultsContainer, clearAllBtn;

// --- State Management ---
let itineraryItems = [];
let editingId = null;

const API_URL = "https://restcountries.com/v3.1/name/";

// =========================================================
//                  Page Navigation
// =========================================================

function showMainPage() {
    document.getElementById('main-page').classList.add('active');
    document.getElementById('discovery-page').classList.remove('active');
}

function showDiscoveryPage() {
    document.getElementById('main-page').classList.remove('active');
    document.getElementById('discovery-page').classList.add('active');
    // Clear previous search results when entering discovery page
    if (resultsContainer) {
        resultsContainer.innerHTML = '<p>Search results will appear here.</p>';
    }
    if (countryInput) {
        countryInput.value = '';
    }
}

// =========================================================
//                  Enhanced Search Functionality
// =========================================================

function showMessage(text, isError = false) {
    if (resultsContainer) {
        resultsContainer.innerHTML = `<p class="${isError ? 'text-danger' : 'text-success'} text-center">${text}</p>`;
    }
}

function showLoading() {
    if (resultsContainer) {
        resultsContainer.innerHTML = `<p class="loading">Searching...</p>`;
    }
}

function formatLanguages(languages) {
    if (!languages) return 'N/A';
    return Object.values(languages).join(', ');
}

function formatCurrencies(currencies) {
    if (!currencies) return 'N/A';
    return Object.values(currencies).map(currency => `${currency.name} (${currency.symbol || 'N/A'})`).join(', ');
}

function formatTimezones(timezones) {
    if (!timezones || timezones.length === 0) return 'N/A';
    return timezones.slice(0, 3).join(', ') + (timezones.length > 3 ? '...' : '');
}

function formatArea(area) {
    if (!area) return 'N/A';
    return `${area.toLocaleString()} km²`;
}

function renderResult(country) {
    if (!resultsContainer) return;

    const name = country.name?.common || "Unknown Country";
    const officialName = country.name?.official || name;
    const capital = country.capital?.[0] || "N/A";
    const region = country.region || "N/A";
    const subregion = country.subregion || "N/A";
    const population = country.population || 0;
    const area = country.area;
    const continents = country.continents?.[0] || "N/A";
    const languages = country.languages;
    const currencies = country.currencies;
    const timezones = country.timezones;
    const flag = country.flags?.png || country.flags?.svg;
    const coatOfArms = country.coatOfArms?.png || country.coatOfArms?.svg;
    const maps = country.maps;
    const latlng = country.latlng;

    resultsContainer.innerHTML = `
        <div class="result-card">
            <div class="country-header">
                <div class="flag-section">
                    ${flag ? `<img src="${flag}" alt="Flag of ${name}" class="country-flag">` : ''}
                    ${coatOfArms ? `<img src="${coatOfArms}" alt="Coat of Arms of ${name}" class="coat-of-arms">` : ''}
                </div>
                <div class="country-title">
                    <h2>${name}</h2>
                    <p class="official-name">${officialName}</p>
                </div>
            </div>

            <div class="country-grid">
                <div class="info-section">
                    <h3>Geographic Information</h3>
                    <div class="info-grid">
                        <div class="info-item">
                            <strong>Continent:</strong> ${continents}
                        </div>
                        <div class="info-item">
                            <strong>Region:</strong> ${region}
                        </div>
                        <div class="info-item">
                            <strong>Subregion:</strong> ${subregion}
                        </div>
                        <div class="info-item">
                            <strong>Area:</strong> ${formatArea(area)}
                        </div>
                        ${latlng ? `
                        <div class="info-item">
                            <strong>Coordinates:</strong> ${latlng[0].toFixed(2)}°N, ${latlng[1].toFixed(2)}°E
                        </div>
                        ` : ''}
                    </div>
                </div>

                <div class="info-section">
                    <h3>Political Information</h3>
                    <div class="info-grid">
                        <div class="info-item">
                            <strong>Capital:</strong> ${capital}
                        </div>
                        <div class="info-item">
                            <strong>Population:</strong> ${population.toLocaleString()}
                        </div>
                        <div class="info-item">
                            <strong>Languages:</strong> ${formatLanguages(languages)}
                        </div>
                        <div class="info-item">
                            <strong>Currencies:</strong> ${formatCurrencies(currencies)}
                        </div>
                    </div>
                </div>

                <div class="info-section">
                    <h3>⏰ Time & Location</h3>
                    <div class="info-grid">
                        <div class="info-item">
                            <strong>Time Zones:</strong> ${formatTimezones(timezones)}
                        </div>
                        ${maps?.googleMaps ? `
                        <div class="info-item">
                            <strong>Maps:</strong> 
                            <a href="${maps.googleMaps}" target="_blank" class="map-link">Google Maps</a>
                            ${maps.openStreetMaps ? ` | <a href="${maps.openStreetMaps}" target="_blank" class="map-link">OpenStreetMap</a>` : ''}
                        </div>
                        ` : ''}
                    </div>
                </div>
            </div>

            <div class="action-section">
                <button id="add-btn" class="btn btn-success">Add to Itinerary</button>
            </div>
        </div>
    `;

    document.getElementById('add-btn').addEventListener('click', () => {
        const itemData = {
            name,
            capital,
            region,
            subregion,
            population,
            area,
            continents,
            languages: formatLanguages(languages),
            currencies: formatCurrencies(currencies),
            timezones: formatTimezones(timezones),
            flag,
            officialName,
            maps: maps?.googleMaps || '',
            note: '' // Initialize with empty note
        };
        addItem(itemData);
        showMessage(`${name} added successfully! Returning to itinerary...`, false);
        
        // Auto-return to main page after adding
        setTimeout(() => {
            showMainPage();
        }, 1500);
    });
}

async function searchCountry(e) {
    e.preventDefault();
    const query = countryInput.value.trim();
    if (!query) return;

    showLoading();

    try {
        const response = await fetch(`${API_URL}${query}?fullText=true`);
        
        if (!response.ok) {
            if (response.status === 404) {
                // Try partial match if full text fails
                const partialResponse = await fetch(`${API_URL}${query}`);
                if (!partialResponse.ok) {
                    showMessage(`Could not find a country matching "${query}". Try a different name.`, true);
                    return;
                }
                const partialData = await partialResponse.json();
                if (partialData.length > 0) {
                    renderResult(partialData[0]);
                } else {
                    showMessage(`No results found for "${query}".`, true);
                }
                return;
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.length > 0) {
            renderResult(data[0]);
        } else {
            showMessage(`No results found for "${query}".`, true);
        }

    } catch (error) {
        console.error("Fetch error:", error);
        showMessage("An error occurred while fetching data. Check your network connection.", true);
    }
}

// =========================================================
//                  Data Persistence (LocalStorage)
// =========================================================

function loadItems() {
    try {
        const storedItems = localStorage.getItem(STORAGE_KEY);
        itineraryItems = storedItems ? JSON.parse(storedItems) : [];
        renderItems();
        updateClearButtonVisibility();
    } catch (error) {
        console.error('Error loading items from localStorage:', error);
        itineraryItems = [];
        renderItems();
        updateClearButtonVisibility();
    }
}

function saveItems() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(itineraryItems));
    } catch (error) {
        console.error('Error saving items to localStorage:', error);
    }
}

// =========================================================
//                  CRUD Operations
// =========================================================

function addItem(item) {
    const newItem = {
        id: crypto.randomUUID(),
        name: item.name,
        capital: item.capital || 'N/A',
        region: item.region || 'N/A',
        subregion: item.subregion || 'N/A',
        population: item.population || 0,
        area: item.area || 0,
        continents: item.continents || 'N/A',
        languages: item.languages || 'N/A',
        currencies: item.currencies || 'N/A',
        timezones: item.timezones || 'N/A',
        flag: item.flag || '',
        officialName: item.officialName || item.name,
        maps: item.maps || '',
        note: item.note || '',
        timestamp: new Date().toISOString()
    };
    itineraryItems.push(newItem);
    saveItems();
    renderItems();
    updateClearButtonVisibility();
}

function updateNote(id, note) {
    const index = itineraryItems.findIndex(item => item.id === id);
    if (index !== -1) {
        itineraryItems[index].note = note;
        itineraryItems[index].lastUpdated = new Date().toISOString();
        saveItems();
        renderItems();
    }
}

function deleteItem(id) {
    itineraryItems = itineraryItems.filter(item => item.id !== id);
    saveItems();
    renderItems();
    updateClearButtonVisibility();
}

function clearAllItems() {
    if (itineraryItems.length === 0) {
        alert('Your itinerary is already empty!');
        return;
    }
    
    if (confirm(`Are you sure you want to clear all ${itineraryItems.length} items? This cannot be undone.`)) {
        itineraryItems = [];
        saveItems();
        renderItems();
        updateClearButtonVisibility();
        alert('All items have been cleared from your itinerary.');
    }
}

// =========================================================
//                  Enhanced Rendering & UI
// =========================================================

function createListItem(item) {
    const listItem = document.createElement('li');
    listItem.className = 'itinerary-item';
    
    const details = document.createElement('div');
    details.style.flexGrow = 1;

    const hasNote = item.note && item.note.trim() !== '';
    
    details.innerHTML = `
        <div class="item-header">
            <div class="item-title-section">
                ${item.flag ? `<img src="${item.flag}" alt="Flag of ${item.name}" class="item-flag">` : ''}
                <div>
                    <h3>${item.name}</h3>
                    <p class="official-name-small">${item.officialName}</p>
                </div>
            </div>
            <div class="item-stats">
                <span class="population">👥 ${item.population ? item.population.toLocaleString() : 'N/A'}</span>
                <span class="area"> ${item.area ? formatArea(item.area) : 'N/A'}</span>
            </div>
        </div>
        
        <div class="item-details-grid">
            <div class="detail-item">
                <strong>Capital:</strong> ${item.capital}
            </div>
            <div class="detail-item">
                <strong>Continent:</strong> ${item.continents}
            </div>
            <div class="detail-item">
                <strong>Region:</strong> ${item.region}
            </div>
            <div class="detail-item">
                <strong>Languages:</strong> ${item.languages}
            </div>
            <div class="detail-item">
                <strong>Time Zones:</strong> ${item.timezones}
            </div>
            <div class="detail-item">
                <strong>Currencies:</strong> ${item.currencies}
            </div>
        </div>
        
        ${hasNote ? `
        <div class="note-section">
            <div class="note-header">
                <strong>Your Notes:</strong>
            </div>
            <div class="note-content">${item.note}</div>
        </div>
        ` : ''}
        
        ${item.maps ? `
        <div class="map-link-container">
            <a href="${item.maps}" target="_blank" class="map-link">🗺️ View on Google Maps</a>
        </div>
        ` : ''}
    `;
    
    const actions = document.createElement('div');
    actions.className = 'item-actions';
    
    const noteBtn = document.createElement('button');
    noteBtn.className = `btn ${hasNote ? 'btn-edit' : 'btn-primary'}`;
    noteBtn.textContent = hasNote ? 'Edit Note' : 'Add Note';
    noteBtn.addEventListener('click', () => openNoteModal(item));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-delete';
    deleteBtn.textContent = 'Delete';
    
    deleteBtn.addEventListener('click', () => {
        if (confirm(`Are you sure you want to delete ${item.name}?`)) {
             deleteItem(item.id); 
        }
    });

    actions.appendChild(noteBtn);
    actions.appendChild(deleteBtn);
    
    listItem.appendChild(details);
    listItem.appendChild(actions);

    return listItem;
}

function renderItems() {
    if (!itineraryList || !noItemsMessage) return; 

    itineraryList.innerHTML = '';
    
    if (itineraryItems.length === 0) {
        noItemsMessage.style.display = 'block';
        return;
    }
    
    noItemsMessage.style.display = 'none';

    itineraryItems.forEach(item => {
        itineraryList.appendChild(createListItem(item));
    });
}

// =========================================================
//                  Note Modal Handlers
// =========================================================

function openNoteModal(item) {
    if (!noteModal) return;
    editingId = item.id;
    noteIdInput.value = item.id;
    noteCountryName.textContent = item.name;
    noteContent.value = item.note || '';
    noteModal.style.display = 'flex';
    noteContent.focus();
}

function closeNoteModal() {
    if (!noteModal) return;
    editingId = null;
    noteModal.style.display = 'none';
    noteForm.reset();
}

// =========================================================
//                  Utility Functions
// =========================================================

function updateClearButtonVisibility() {
    if (clearAllBtn) {
        clearAllBtn.style.display = itineraryItems.length > 0 ? 'inline-block' : 'none';
    }
}

// =========================================================
//                  Initialization
// =========================================================

document.addEventListener('DOMContentLoaded', () => {
    // Assign DOM elements
    itineraryList = document.getElementById('itinerary-list');
    noItemsMessage = document.getElementById('no-items');
    noteModal = document.getElementById('note-modal');
    noteForm = document.getElementById('note-form');
    closeNoteModalBtn = document.getElementById('close-note-modal-btn');
    noteIdInput = document.getElementById('note-id');
    noteCountryName = document.getElementById('note-country-name');
    noteContent = document.getElementById('note-content');
    addButton = document.getElementById('add-destination-btn');
    backButton = document.getElementById('back-btn');
    searchForm = document.getElementById('search-form');
    countryInput = document.getElementById('country-input');
    resultsContainer = document.getElementById('results-container');
    clearAllBtn = document.getElementById('clear-all-btn');

    // Setup event listeners
    if (addButton) {
        addButton.addEventListener('click', showDiscoveryPage);
    }

    if (backButton) {
        backButton.addEventListener('click', showMainPage);
    }

    if (searchForm) {
        searchForm.addEventListener('submit', searchCountry);
    }

    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', clearAllItems);
    }

    if (closeNoteModalBtn) {
        closeNoteModalBtn.addEventListener('click', (e) => {
            e.preventDefault();
            closeNoteModal();
        });
    }

    if (noteForm) {
        noteForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const note = noteContent.value.trim();
            
            if (editingId) {
                updateNote(editingId, note);
                closeNoteModal();
            }
        });
    }

    // Close modal when clicking outside
    if (noteModal) {
        noteModal.addEventListener('click', (e) => {
            if (e.target === noteModal) {
                closeNoteModal();
            }
        });
    }

    // Add keyboard shortcut for clearing all items (Ctrl+Shift+D)
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'D') {
            e.preventDefault();
            clearAllItems();
        }
    });

    // Load initial data
    loadItems();
});