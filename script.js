
const API_KEY = '94f3589c3587e61e227df0900768ee2f';

const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const geoBtn = document.getElementById('geoBtn');
const loadingEl = document.getElementById('loading');
const errorEl = document.getElementById('error');
const contentEl = document.getElementById('content');
const tempEl = document.getElementById('temp');
const descEl = document.getElementById('desc');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');
const pressureEl = document.getElementById('pressure');
const locationEl = document.getElementById('location');
const updatedEl = document.getElementById('updated');
const wIcon = document.getElementById('wIcon');
const appEl = document.getElementById('app');

let lastRequestAbort = null;

function showLoading(show){
  loadingEl.style.display = show ? 'flex' : 'none';
  contentEl.style.display = show ? 'none' : contentEl.style.display;
  errorEl.style.display = 'none';
}
function showError(msg){
  errorEl.style.display = 'block';
  errorEl.textContent = msg;
  loadingEl.style.display = 'none';
  contentEl.style.display = 'none';
}
function showContent(){
  loadingEl.style.display = 'none';
  errorEl.style.display = 'none';
  contentEl.style.display = 'block';
}

async function fetchWeatherByCity(city){
  if(!API_KEY){ showError('Please set your API key.'); return; }
  city = city.trim();
  if(!city){ showError('Please enter a city name.'); return; }

  if(lastRequestAbort){ lastRequestAbort.abort(); }
  const controller = new AbortController();
  lastRequestAbort = controller;

  showLoading(true);
  try{
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const res = await fetch(url, {signal: controller.signal});
    if(!res.ok){
      if(res.status === 404) throw new Error('City not found.');
      throw new Error('Network or API error: ' + res.status);
    }
    const data = await res.json();
    renderWeather(data);
  }catch(err){
    if(err.name === 'AbortError') return;
    showError(err.message || 'Failed to fetch weather.');
  }
}

async function fetchWeatherByCoords(lat, lon){
  if(!API_KEY){ showError('Please set your API key.'); return; }
  if(lastRequestAbort){ lastRequestAbort.abort(); }
  const controller = new AbortController();
  lastRequestAbort = controller;

  showLoading(true);
  try{
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
    const res = await fetch(url, {signal: controller.signal});
    if(!res.ok) throw new Error('Failed to fetch weather for your location.');
    const data = await res.json();
    renderWeather(data);
  }catch(err){
    if(err.name === 'AbortError') return;
    showError(err.message || 'Failed to fetch weather.');
  }
}

function renderWeather(data){
  try{
    const { main, weather, wind, sys, name } = data;
    const w = weather && weather[0] ? weather[0] : {};
    tempEl.textContent = Math.round(main.temp) + '°C';
    descEl.textContent = (w.main || '') + (w.description ? ' — ' + w.description : '');
    humidityEl.textContent = (main.humidity ?? '--') + '%';
    windEl.textContent = (wind.speed ?? '--') + ' m/s';
    pressureEl.textContent = (main.pressure ?? '--') + ' hPa';
    locationEl.textContent = name + (sys && sys.country ? ', ' + sys.country : '');
    updatedEl.textContent = new Date().toLocaleString();

    if(w.icon){
      wIcon.src = `https://openweathermap.org/img/wn/${w.icon}@2x.png`;
      wIcon.alt = w.description || w.main || '';
    } else {
      wIcon.src = '';
      wIcon.alt = '';
    }

    const code = w.id || 800;
    appEl.classList.remove('bg-clear','bg-clouds','bg-rain','bg-snow','bg-storm');
    if(code === 800) appEl.classList.add('bg-clear');
    else if(code >= 200 && code < 600) appEl.classList.add('bg-rain');
    else if(code >= 600 && code < 700) appEl.classList.add('bg-snow');
    else if(code >= 700 && code < 800) appEl.classList.add('bg-storm');
    else appEl.classList.add('bg-clouds');

    showContent();
  }catch(e){
    showError('Error rendering weather data');
  }
}

searchBtn.addEventListener('click', ()=> fetchWeatherByCity(cityInput.value));
cityInput.addEventListener('keydown', (e)=>{ if(e.key === 'Enter') fetchWeatherByCity(cityInput.value); });
geoBtn.addEventListener('click', ()=>{
  if(!navigator.geolocation){ showError('Geolocation is not supported by this browser.'); return; }
  showLoading(true);
  navigator.geolocation.getCurrentPosition(pos=>{
    fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
  }, err=>{
    showError('Unable to get location: ' + (err.message || err.code));
  }, {timeout:10000});
});

(function init(){
  const defaultCity = 'New Delhi';
  cityInput.value = defaultCity;
})();
