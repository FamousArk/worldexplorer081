const { ipcRenderer } = require('electron'); 

const searchForm = document.getElementById('search-form');
const countryInput = document.getElementById('country-input');
const resultsContainer = document.getElementById('results-container');

const API_URL = "https://restcountries.com/v3.1/name/";

function showMessage(text, isError = false) {
    resultsContainer.innerHTML = `<p class="${isError ? 'text-danger' : 'text-subtle'} text-center">${text}</p>`;
}

function showLoading() {
    resultsContainer.innerHTML = `<p class="loading">Searching...</p>`;
}

function renderResult(country) {
    const name = country.name?.common || "Unknown Country";
    const capital = country.capital?.[0] || "N/A";
    const region = country.region || "N/A";
    const population = country.population || 0;

    const itemData = {
        name,
        capital,
        region,
        population,
    };

    resultsContainer.innerHTML = `
        <div class="result-card">
            <h4>${name}</h4>
            <p><strong>Capital:</strong> ${capital}</p>
            <p><strong>Region:</strong> ${region}</p>
            <p><strong>Population:</strong> ${population.toLocaleString()}</p>
            <button id="add-btn" class="btn btn-success">Add to Itinerary</button>
        </div>
    `;

    document.getElementById('add-btn').addEventListener('click', () => {
        // Send item data back to the main process
        ipcRenderer.send('item:add', itemData);
        // Display confirmation, window will be closed by index.js after IPC send
        showMessage(`${name} added successfully! This window will close shortly.`, false);
    });
}

async function searchCountry(e) {
    e.preventDefault();
    const query = countryInput.value.trim();
    if (!query) return;

    showLoading();

    try {
        const response = await fetch(`${API_URL}${query}`);
        
        if (!response.ok) {
            if (response.status === 404) {
                showMessage(`Could not find a country matching "${query}". Try a simpler query (e.g., "France").`, true);
                return;
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.length > 0) {
            // Use the first (most relevant) result
            renderResult(data[0]);
        } else {
            showMessage(`No results found for "${query}".`, true);
        }

    } catch (error) {
        console.error("Fetch error:", error);
        showMessage("An error occurred while fetching data. Check your network connection.", true);
    }
}

window.onload = () => {
    searchForm.addEventListener('submit', searchCountry);
};