/**
 * CryptoVerse - Dashboard Page Controller
 * Manages currency conversions (fiat/crypto), Chart.js rendering,
 * favorites, conversion history, theme changes, and authentication states.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- 1. Authentication & Initialization ---
  const currentUser = localStorage.getItem('currentUser');
  if (!currentUser) {
    window.location.href = 'index.html';
    return;
  }

  // Set Username Display
  const usernameDisplay = document.getElementById('username-display');
  if (usernameDisplay) {
    usernameDisplay.textContent = currentUser;
  }

  // --- 2. Element Selectors ---
  // Theme & Session
  const logoutBtn = document.getElementById('logout-btn');
  const themeToggle = document.getElementById('theme-toggle');

  // Fiat Converter
  const fiatAmount = document.getElementById('fiat-amount');
  const fiatFrom = document.getElementById('fiat-from');
  const fiatTo = document.getElementById('fiat-to');
  const fiatSwapBtn = document.getElementById('fiat-swap-btn');
  const fiatConvertBtn = document.getElementById('fiat-convert-btn');
  const fiatFavBtn = document.getElementById('fiat-fav-btn');
  const fiatResultCard = document.getElementById('fiat-result-card');
  const fiatLoader = document.getElementById('fiat-loader');
  const fiatResultContent = document.getElementById('fiat-result-content');
  const fiatResInput = document.getElementById('fiat-res-input');
  const fiatResValue = document.getElementById('fiat-res-value');
  const fiatResTime = document.getElementById('fiat-res-time');

  // Crypto Converter
  const cryptoAmount = document.getElementById('crypto-amount');
  const cryptoFrom = document.getElementById('crypto-from');
  const cryptoTo = document.getElementById('crypto-to');
  const cryptoConvertBtn = document.getElementById('crypto-convert-btn');
  const cryptoFavBtn = document.getElementById('crypto-fav-btn');
  const cryptoResultCard = document.getElementById('crypto-result-card');
  const cryptoLoader = document.getElementById('crypto-loader');
  const cryptoResultContent = document.getElementById('crypto-result-content');
  const cryptoUnitPrice = document.getElementById('crypto-unit-price');
  const cryptoResInput = document.getElementById('crypto-res-input');
  const cryptoResValue = document.getElementById('crypto-res-value');
  const cryptoResTime = document.getElementById('crypto-res-time');

  // Historical Chart
  const chartCryptoSelect = document.getElementById('chart-crypto-select');
  const chartFiatSelect = document.getElementById('chart-fiat-select');
  const chartLoader = document.getElementById('chart-loader');
  const chartCanvas = document.getElementById('crypto-chart');

  // Favorites & History Panels
  const favoritesList = document.getElementById('favorites-list');
  const favsEmptyMsg = document.getElementById('favs-empty-msg');
  const historyList = document.getElementById('history-list');
  const historyEmptyMsg = document.getElementById('history-empty-msg');
  const clearHistoryBtn = document.getElementById('clear-history-btn');

  // --- 3. Memory Cache for APIs (Reduces Rate Limits) ---
  const cache = {
    fiat: {},
    crypto: {},
    chart: {}
  };
  const CACHE_DURATION_MS = 60000; // 1 minute cache

  // --- 4. Global Variables ---
  let chartInstance = null;

  // --- 5. Theme Control ---
  const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    // Redraw historical chart to adapt grids/text colors
    if (chartInstance) {
      updateChartThemeColors();
    }
  };

  const initTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    applyTheme(savedTheme);
  };

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', newTheme);
      applyTheme(newTheme);
    });
  }

  // --- 6. Session Control ---
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('currentUser');
      window.location.href = 'index.html';
    });
  }

  // --- 7. Toast Notifications System ---
  const showToast = (message, type = 'success') => {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : 'toast-success'}`;
    toast.innerHTML = `
      <span>${message}</span>
      <button class="toast-close" aria-label="Close message">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    `;

    container.appendChild(toast);

    // Auto-remove after 4 seconds
    const timer = setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(50px)';
      setTimeout(() => toast.remove(), 300);
    }, 4000);

    // Manual close
    toast.querySelector('.toast-close').addEventListener('click', () => {
      clearTimeout(timer);
      toast.remove();
    });
  };

  // --- 8. API Fetch Helper with Caching & Rate-limit Handling ---
  const fetchWithCache = async (url, type, cacheKey, duration = CACHE_DURATION_MS) => {
    const now = Date.now();
    if (cache[type][cacheKey] && (now - cache[type][cacheKey].timestamp < duration)) {
      return cache[type][cacheKey].data;
    }

    const response = await fetch(url);
    if (response.status === 429) {
      throw new Error('Too many requests. Please wait a moment.');
    }
    if (!response.ok) {
      throw new Error(`API error (Status: ${response.status})`);
    }

    const data = await response.json();
    cache[type][cacheKey] = {
      data,
      timestamp: now
    };
    return data;
  };

  // --- 9. Fiat Exchange Controller ---
  const convertFiat = async () => {
    const amountVal = parseFloat(fiatAmount.value);
    if (isNaN(amountVal) || amountVal <= 0) {
      showToast('Please enter a valid amount.', 'error');
      return;
    }

    const fromVal = fiatFrom.value;
    const toVal = fiatTo.value;

    fiatResultCard.hidden = false;
    fiatLoader.hidden = false;
    fiatResultContent.style.opacity = '0.3';

    try {
      const url = `https://open.er-api.com/v6/latest/${fromVal}`;
      const data = await fetchWithCache(url, 'fiat', fromVal, 300000); // Cache fiat for 5 mins

      const rate = data.rates[toVal];
      if (!rate) throw new Error('Target currency rate not found.');

      const result = amountVal * rate;

      // Update UI elements
      fiatResInput.textContent = `${amountVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ${fromVal}`;
      fiatResValue.textContent = `${result.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ${toVal}`;
      
      const updateDate = new Date(data.time_last_update_unix * 1000);
      fiatResTime.textContent = updateDate.toLocaleTimeString() + ' ' + updateDate.toLocaleDateString();

      // Save to history
      saveToHistory({
        type: 'fiat',
        from: fromVal,
        to: toVal,
        amount: amountVal,
        result: result,
        label: `${fromVal} ➔ ${toVal}`
      });

    } catch (err) {
      console.error(err);
      showToast(err.message || 'Fiat conversion failed.', 'error');
    } finally {
      fiatLoader.hidden = true;
      fiatResultContent.style.opacity = '1';
    }
  };

  fiatConvertBtn.addEventListener('click', convertFiat);

  fiatSwapBtn.addEventListener('click', () => {
    const temp = fiatFrom.value;
    fiatFrom.value = fiatTo.value;
    fiatTo.value = temp;
    updateFavButtonState('fiat');
    convertFiat();
  });

  // --- 10. Crypto Exchange Controller ---
  const convertCrypto = async () => {
    const amountVal = parseFloat(cryptoAmount.value);
    if (isNaN(amountVal) || amountVal <= 0) {
      showToast('Please enter a valid crypto amount.', 'error');
      return;
    }

    const fromCoin = cryptoFrom.value; // e.g. bitcoin
    const fromSymbol = cryptoFrom.options[cryptoFrom.selectedIndex].getAttribute('data-symbol');
    const toFiat = cryptoTo.value; // e.g. usd

    cryptoResultCard.hidden = false;
    cryptoLoader.hidden = false;
    cryptoResultContent.style.opacity = '0.3';

    try {
      const url = `https://api.coingecko.com/api/v3/simple/price?ids=${fromCoin}&vs_currencies=${toFiat}`;
      const cacheKey = `${fromCoin}_${toFiat}`;
      const data = await fetchWithCache(url, 'crypto', cacheKey, 30000); // 30 sec cache for live prices

      if (!data[fromCoin] || data[fromCoin][toFiat] === undefined) {
        throw new Error('Crypto price data unavailable.');
      }

      const unitPrice = data[fromCoin][toFiat];
      const result = amountVal * unitPrice;

      // Update UI elements
      cryptoUnitPrice.textContent = `1 ${fromSymbol} = ${unitPrice.toLocaleString()} ${toFiat.toUpperCase()}`;
      cryptoResInput.textContent = `${amountVal.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${fromSymbol}`;
      cryptoResValue.textContent = `${result.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ${toFiat.toUpperCase()}`;
      cryptoResTime.textContent = new Date().toLocaleTimeString();

      // Save to history
      saveToHistory({
        type: 'crypto',
        from: fromCoin,
        fromSymbol: fromSymbol,
        to: toFiat,
        amount: amountVal,
        result: result,
        label: `${fromSymbol} ➔ ${toFiat.toUpperCase()}`
      });

    } catch (err) {
      console.error(err);
      showToast(err.message || 'Crypto price fetch failed.', 'error');
    } finally {
      cryptoLoader.hidden = true;
      cryptoResultContent.style.opacity = '1';
    }
  };

  cryptoConvertBtn.addEventListener('click', convertCrypto);

  // --- 11. Historical Chart Controller (Chart.js) ---
  const loadChartData = async () => {
    const coinId = chartCryptoSelect.value;
    const fiatId = chartFiatSelect.value;

    chartLoader.hidden = false;

    try {
      const url = `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=${fiatId}&days=7`;
      const cacheKey = `${coinId}_${fiatId}`;
      const data = await fetchWithCache(url, 'chart', cacheKey, 300000); // Cache chart for 5 mins

      if (!data.prices || data.prices.length === 0) {
        throw new Error('No historical data found.');
      }

      // Filter prices to have around 1 point per day/half-day to prevent visual clutter
      const sampleInterval = Math.max(1, Math.floor(data.prices.length / 14));
      const chartLabels = [];
      const chartDataPoints = [];

      for (let i = 0; i < data.prices.length; i += sampleInterval) {
        const item = data.prices[i];
        const date = new Date(item[0]);
        // Label formatting: e.g. "Jun 24, 08:00"
        chartLabels.push(date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
        chartDataPoints.push(item[1]);
      }

      // Draw Chart
      drawChart(chartLabels, chartDataPoints, coinId.toUpperCase(), fiatId.toUpperCase());

    } catch (err) {
      console.error(err);
      showToast('Chart update failed: ' + err.message, 'error');
    } finally {
      chartLoader.hidden = true;
    }
  };

  const drawChart = (labels, dataPoints, coinSymbol, fiatSymbol) => {
    if (chartInstance) {
      chartInstance.destroy();
    }

    const ctx = chartCanvas.getContext('2d');
    
    // Create modern gradients for line highlight
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(139, 92, 246, 0.4)');
    gradient.addColorStop(1, 'rgba(139, 92, 246, 0.0)');

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const gridColor = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.06)';
    const textColor = isLight ? '#475569' : '#94a3b8';

    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: `${coinSymbol} price (${fiatSymbol})`,
          data: dataPoints,
          borderColor: '#8b5cf6',
          borderWidth: 3,
          backgroundColor: gradient,
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: '#8b5cf6',
          pointBorderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            padding: 10,
            cornerRadius: 8,
            backgroundColor: isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(15, 23, 42, 0.9)',
            titleColor: isLight ? '#0f172a' : '#ffffff',
            bodyColor: isLight ? '#475569' : '#e2e8f0',
            borderColor: '#8b5cf6',
            borderWidth: 1,
            displayColors: false
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: textColor,
              font: {
                family: 'Inter',
                size: 10
              }
            }
          },
          y: {
            grid: {
              color: gridColor
            },
            ticks: {
              color: textColor,
              font: {
                family: 'Inter',
                size: 10
              },
              callback: function(value) {
                return value.toLocaleString();
              }
            }
          }
        }
      }
    });
  };

  const updateChartThemeColors = () => {
    if (!chartInstance) return;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const gridColor = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.06)';
    const textColor = isLight ? '#475569' : '#94a3b8';

    chartInstance.options.scales.x.ticks.color = textColor;
    chartInstance.options.scales.y.ticks.color = textColor;
    chartInstance.options.scales.y.grid.color = gridColor;
    
    // Tooltip update
    chartInstance.options.plugins.tooltip.backgroundColor = isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(15, 23, 42, 0.9)';
    chartInstance.options.plugins.tooltip.titleColor = isLight ? '#0f172a' : '#ffffff';
    chartInstance.options.plugins.tooltip.bodyColor = isLight ? '#475569' : '#e2e8f0';

    chartInstance.update();
  };

  chartCryptoSelect.addEventListener('change', loadChartData);
  chartFiatSelect.addEventListener('change', loadChartData);


  // --- 12. Saved Favorites Logic (localStorage) ---
  const getFavorites = () => {
    return JSON.parse(localStorage.getItem('favorites')) || [];
  };

  const saveFavorites = (favs) => {
    localStorage.setItem('favorites', JSON.stringify(favs));
    renderFavorites();
  };

  const renderFavorites = () => {
    const favs = getFavorites();
    favoritesList.innerHTML = '';

    if (favs.length === 0) {
      favsEmptyMsg.hidden = false;
      return;
    }

    favsEmptyMsg.hidden = true;

    favs.forEach((fav, index) => {
      const li = document.createElement('li');
      li.className = 'fav-item';
      
      const isFiat = fav.type === 'fiat';
      const labelText = isFiat 
        ? `${fav.from} ➔ ${fav.to}` 
        : `${fav.fromSymbol} ➔ ${fav.to.toUpperCase()}`;

      li.innerHTML = `
        <div class="fav-click-area">
          <span class="fav-pair">${labelText}</span>
          <span class="fav-tag ${fav.type}">${fav.type}</span>
        </div>
        <button class="delete-fav-btn" data-index="${index}" aria-label="Remove favorite">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      `;

      // Click favorite to fill form and trigger conversion
      li.querySelector('.fav-click-area').addEventListener('click', () => {
        if (isFiat) {
          fiatFrom.value = fav.from;
          fiatTo.value = fav.to;
          updateFavButtonState('fiat');
          convertFiat();
        } else {
          cryptoFrom.value = fav.from;
          cryptoTo.value = fav.to;
          updateFavButtonState('crypto');
          convertCrypto();
        }
        showToast(`Loaded saved pair: ${labelText}`, 'success');
      });

      // Click to delete
      li.querySelector('.delete-fav-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        removeFavoriteAtIndex(index);
      });

      favoritesList.appendChild(li);
    });

    updateFavButtonState('fiat');
    updateFavButtonState('crypto');
  };

  const removeFavoriteAtIndex = (index) => {
    const favs = getFavorites();
    const removed = favs.splice(index, 1)[0];
    saveFavorites(favs);
    
    const label = removed.type === 'fiat' 
      ? `${removed.from} ➔ ${removed.to}` 
      : `${removed.fromSymbol} ➔ ${removed.to.toUpperCase()}`;
    showToast(`Removed favorite: ${label}`);
  };

  const toggleFavorite = (type) => {
    const favs = getFavorites();
    let currentPair = null;

    if (type === 'fiat') {
      currentPair = {
        type: 'fiat',
        from: fiatFrom.value,
        to: fiatTo.value
      };
    } else {
      currentPair = {
        type: 'crypto',
        from: cryptoFrom.value,
        fromSymbol: cryptoFrom.options[cryptoFrom.selectedIndex].getAttribute('data-symbol'),
        to: cryptoTo.value
      };
    }

    const existingIndex = favs.findIndex(f => 
      f.type === currentPair.type && 
      f.from === currentPair.from && 
      f.to === currentPair.to
    );

    if (existingIndex > -1) {
      // Remove
      favs.splice(existingIndex, 1);
      showToast(`Removed pair from favorites.`);
    } else {
      // Add
      favs.push(currentPair);
      showToast(`Added pair to favorites!`);
    }

    saveFavorites(favs);
  };

  const updateFavButtonState = (type) => {
    const favs = getFavorites();
    const btn = type === 'fiat' ? fiatFavBtn : cryptoFavBtn;
    if (!btn) return;

    let currentPair = null;
    if (type === 'fiat') {
      currentPair = {
        type: 'fiat',
        from: fiatFrom.value,
        to: fiatTo.value
      };
    } else {
      currentPair = {
        type: 'crypto',
        from: cryptoFrom.value,
        to: cryptoTo.value
      };
    }

    const isFav = favs.some(f => 
      f.type === currentPair.type && 
      f.from === currentPair.from && 
      f.to === currentPair.to
    );

    if (isFav) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  };

  fiatFavBtn.addEventListener('click', () => toggleFavorite('fiat'));
  cryptoFavBtn.addEventListener('click', () => toggleFavorite('crypto'));

  [fiatFrom, fiatTo].forEach(select => select.addEventListener('change', () => updateFavButtonState('fiat')));
  [cryptoFrom, cryptoTo].forEach(select => select.addEventListener('change', () => updateFavButtonState('crypto')));


  // --- 13. Conversion History Logic (localStorage) ---
  const getHistory = () => {
    return JSON.parse(localStorage.getItem('conversionHistory')) || [];
  };

  const saveToHistory = (item) => {
    const history = getHistory();
    // Add date/ID
    item.id = Date.now() + Math.random().toString(36).substr(2, 4);
    item.timestamp = new Date().toLocaleTimeString(undefined, {hour: '2-digit', minute:'2-digit', second:'2-digit'});
    
    // Insert at front
    history.unshift(item);
    
    // Limit to 10 entries
    if (history.length > 10) {
      history.pop();
    }

    localStorage.setItem('conversionHistory', JSON.stringify(history));
    renderHistory();
  };

  const renderHistory = () => {
    const history = getHistory();
    historyList.innerHTML = '';

    if (history.length === 0) {
      historyEmptyMsg.hidden = false;
      return;
    }

    historyEmptyMsg.hidden = true;

    history.forEach(item => {
      const li = document.createElement('li');
      // Style class based on type
      li.className = `history-item ${item.type === 'crypto' ? 'crypto-type' : ''}`;
      
      const inputFmt = item.type === 'fiat' 
        ? `${item.amount} ${item.from}` 
        : `${item.amount} ${item.fromSymbol}`;
      
      const resultFmt = item.type === 'fiat'
        ? `${item.result.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 4})} ${item.to}`
        : `${item.result.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 4})} ${item.to.toUpperCase()}`;

      li.innerHTML = `
        <div class="history-details">
          <span class="history-value">${resultFmt}</span>
          <span class="history-label">Converted ${inputFmt}</span>
        </div>
        <span class="history-time">${item.timestamp}</span>
      `;
      historyList.appendChild(li);
    });
  };

  clearHistoryBtn.addEventListener('click', () => {
    localStorage.removeItem('conversionHistory');
    renderHistory();
    showToast('Conversion history cleared.', 'success');
  });


  // --- 14. Initial Page Load Execution ---
  initTheme();
  renderFavorites();
  renderHistory();
  loadChartData(); // Kickoff historical chart

  // Trigger initial converts to give immediate visuals
  convertFiat();
  convertCrypto();
});
