const API_BASE = "https://api.coingecko.com/api/v3";
let chart = null;

// DOM Elements
const assetContainer = document.getElementById('asset-container');
const marketTableBody = document.getElementById('market-table-body');
const globalStats = document.getElementById('global-stats');
const lastUpdateEl = document.getElementById('last-update');

// Initialize App
async function init() {
    await fetchGlobalData();
    await fetchMarketData();
}

// Fetch Global Market Stats
async function fetchGlobalData() {
    try {
        const res = await fetch(`${API_BASE}/global`);
        const { data } = await res.json();

        const mcap = document.querySelector('#global-stats .summary-item:nth-child(1) .val');
        const vol = document.querySelector('#global-stats .summary-item:nth-child(2) .val');
        const dom = document.querySelector('#global-stats .summary-item:nth-child(3) .val');

        mcap.textContent = `$${(data.total_market_cap.usd / 1e12).toFixed(2)}T`;
        vol.textContent = `$${(data.total_volume.usd / 1e9).toFixed(2)}B`;
        dom.textContent = `${data.market_cap_percentage.btc.toFixed(1)}%`;

        [mcap, vol, dom].forEach(el => el.classList.remove('loading'));
    } catch (err) {
        console.error("Global Data Error:", err);
    }
}

// Fetch Market Data (Top 10)
async function fetchMarketData() {
    try {
        const res = await fetch(`${API_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=10&page=1&sparkline=true&price_change_percentage=24h`);
        const data = await res.json();

        renderAssets(data);
        renderTable(data);

        // Load first asset into chart by default
        if (data.length > 0) {
            updateAssetDetail(data[0]);
        }

        lastUpdateEl.textContent = `LAST SYNC: ${new Date().toLocaleTimeString()}`;
    } catch (err) {
        console.error("Market Data Error:", err);
    }
}

// Render Asset Cards (Leftbar)
function renderAssets(assets) {
    assetContainer.innerHTML = '';
    assets.forEach(asset => {
        const card = document.createElement('div');
        card.className = 'asset-card';
        card.innerHTML = `
            <div class="asset-info">
                <img src="${asset.image}" alt="">
                <div>
                    <div class="asset-name">${asset.name}</div>
                    <div class="asset-symbol">${asset.symbol}</div>
                </div>
            </div>
            <div class="asset-price-mini">
                <div class="mini-price">$${asset.current_price.toLocaleString()}</div>
                <div class="mini-change ${asset.price_change_percentage_24h >= 0 ? 'up' : 'down'}">
                    ${asset.price_change_percentage_24h.toFixed(2)}%
                </div>
            </div>
        `;
        card.onclick = () => {
            document.querySelectorAll('.asset-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            updateAssetDetail(asset);
        };
        assetContainer.appendChild(card);
    });
}

// Render Table Rows
function renderTable(assets) {
    marketTableBody.innerHTML = '';
    assets.forEach((asset, i) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${i + 1}</td>
            <td>
                <div style="display:flex; align-items:center; gap:8px">
                    <img src="${asset.image}" width="20" height="20">
                    ${asset.name}
                </div>
            </td>
            <td class="mini-price">$${asset.current_price.toLocaleString()}</td>
            <td class="${asset.price_change_percentage_24h >= 0 ? 'up' : 'down'}">${asset.price_change_percentage_24h.toFixed(2)}%</td>
            <td>$${(asset.market_cap / 1e9).toFixed(2)}B</td>
        `;
        marketTableBody.appendChild(row);
    });
}

// Update Detail View & Chart
function updateAssetDetail(asset) {
    document.getElementById('detail-icon').src = asset.image;
    document.getElementById('detail-name').textContent = asset.name;
    document.getElementById('detail-price').textContent = `$${asset.current_price.toLocaleString()}`;

    const changeEl = document.getElementById('detail-change');
    changeEl.textContent = `${asset.price_change_percentage_24h.toFixed(2)}%`;
    changeEl.className = asset.price_change_percentage_24h >= 0 ? 'up' : 'down';

    renderChart(asset.sparkline_in_7d.price, asset.price_change_percentage_24h >= 0 ? '#22c55e' : '#ef4444');
}

// Render Chart using Chart.js
function renderChart(data, color) {
    const ctx = document.getElementById('marketChart').getContext('2d');

    if (chart) {
        chart.destroy();
    }

    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.map((_, i) => i),
            datasets: [{
                data: data,
                borderColor: color,
                borderWidth: 2,
                pointRadius: 0,
                fill: true,
                backgroundColor: (context) => {
                    const chart = context.chart;
                    const { ctx, canvas } = chart;
                    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
                    gradient.addColorStop(0, `${color}44`);
                    gradient.addColorStop(1, 'transparent');
                    return gradient;
                },
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { display: false },
                y: { display: false }
            }
        }
    });
}

// Event Listeners
document.getElementById('refresh-data').onclick = fetchMarketData;

// Start App
init();
// Auto-refresh every 60s
setInterval(fetchMarketData, 60000);
