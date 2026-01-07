import React, { useState, useEffect } from 'react'
import './Weather.css';

const api = {
  baseUrl:"https://api.openweathermap.org/data/2.5/",
  key:"951119fb5625c0e6d4bdf4315fe0b5ed"
}

const WeatherSearch = () => {
  const [data, setData] = useState('');
  const [weatherData, setWeatherData] = useState({});
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unit, setUnit] = useState('metric'); // 'metric' for Celsius, 'imperial' for Fahrenheit
  const [currentTime, setCurrentTime] = useState(new Date());
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshType, setRefreshType] = useState(null); // 'city' or 'location'

  // Update time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Auto-refresh weather data every 10 minutes
  useEffect(() => {
    if (!weatherData.name || !refreshType) return;

    const refreshInterval = setInterval(() => {
      if (refreshType === 'city' && weatherData.name) {
        const cityName = weatherData.name;
        fetchWeather(cityName, true); // silent refresh
      } else if (refreshType === 'location') {
        getCurrentLocation(true); // silent refresh
      }
    }, 600000); // 10 minutes = 600000ms

    return () => clearInterval(refreshInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weatherData.name, refreshType, unit]);

  const getWeatherIcon = (weatherMain) => {
    const icons = {
      'Clear': '☀️',
      'Clouds': '☁️',
      'Rain': '🌧️',
      'Drizzle': '🌦️',
      'Thunderstorm': '⛈️',
      'Snow': '❄️',
      'Mist': '🌫️',
      'Fog': '🌫️',
      'Haze': '🌫️'
    };
    return icons[weatherMain] || '🌤️';
  };

  const getBackgroundClass = (weatherMain) => {
    const backgrounds = {
      'Clear': 'weather-clear',
      'Clouds': 'weather-clouds',
      'Rain': 'weather-rain',
      'Drizzle': 'weather-rain',
      'Thunderstorm': 'weather-storm',
      'Snow': 'weather-snow',
      'Mist': 'weather-fog',
      'Fog': 'weather-fog',
      'Haze': 'weather-fog'
    };
    return backgrounds[weatherMain] || 'weather-default';
  };

  const fetchWeather = (city, silent = false) => {
    if (!city || !city.trim()) return;
    
    if (!silent) {
      setLoading(true);
      setError('');
    }
    
    Promise.all([
      fetch(`${api.baseUrl}weather?q=${city}&units=${unit}&appid=${api.key}`)
        .then(response => {
          return response.json().then(data => {
            // Check if the response contains an error (OpenWeatherMap returns 200 with error in body)
            if (data.cod && data.cod !== 200) {
              throw new Error(data.message || 'City not found');
            }
            if (!response.ok) {
              throw new Error(data.message || 'City not found');
            }
            return data;
          });
        }),
      fetch(`${api.baseUrl}forecast?q=${city}&units=${unit}&appid=${api.key}`)
        .then(response => {
          return response.json().then(data => {
            // Check if the response contains an error
            if (data.cod && data.cod !== '200' && data.cod !== 200) {
              throw new Error(data.message || 'Forecast not available');
            }
            if (!response.ok) {
              throw new Error(data.message || 'Forecast not available');
            }
            return data;
          });
        })
    ])
      .then(([weather, forecast]) => {
        console.log('Weather data received:', weather);
        console.log('Forecast data received:', forecast);
        setWeatherData(weather);
        setForecastData(forecast);
        setLastUpdated(new Date());
        setRefreshType('city');
        setData('');
        setLoading(false);
        setError('');
      })
      .catch(err => {
        console.error('Error fetching weather:', err);
        if (!silent) {
          setError(err.message || 'Unable to fetch weather data. Please check your internet connection or try again.');
          setLoading(false);
          setWeatherData({});
          setForecastData(null);
        }
      });
  };

  const handleSearch = () => {
    fetchWeather(data);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      fetchWeather(data);
    }
  };

  const getCurrentLocation = (silent = false) => {
    if (!navigator.geolocation) {
      if (!silent) {
        setError('Geolocation is not supported by your browser');
      }
      return;
    }

    if (!silent) {
      setLoading(true);
      setError('');
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        Promise.all([
          fetch(`${api.baseUrl}weather?lat=${latitude}&lon=${longitude}&units=${unit}&appid=${api.key}`)
            .then(response => {
              return response.json().then(data => {
                if (data.cod && data.cod !== 200) {
                  throw new Error(data.message || 'Weather data not available');
                }
                return data;
              });
            }),
          fetch(`${api.baseUrl}forecast?lat=${latitude}&lon=${longitude}&units=${unit}&appid=${api.key}`)
            .then(response => {
              return response.json().then(data => {
                if (data.cod && data.cod !== '200' && data.cod !== 200) {
                  throw new Error(data.message || 'Forecast not available');
                }
                return data;
              });
            })
        ])
          .then(([weather, forecast]) => {
            console.log('Location weather data received:', weather);
            setWeatherData(weather);
            setForecastData(forecast);
            setLastUpdated(new Date());
            setRefreshType('location');
            setLoading(false);
            setError('');
          })
          .catch(err => {
            console.error('Error fetching location weather:', err);
            if (!silent) {
              setError(err.message || 'Unable to fetch weather data');
              setLoading(false);
            }
          });
      },
      (error) => {
        if (!silent) {
          setError('Unable to retrieve your location');
          setLoading(false);
        }
      }
    );
  };

  const handleRefresh = () => {
    if (refreshType === 'city' && weatherData.name) {
      fetchWeather(weatherData.name);
    } else if (refreshType === 'location') {
      getCurrentLocation();
    }
  };

  const toggleUnit = () => {
    const newUnit = unit === 'metric' ? 'imperial' : 'metric';
    setUnit(newUnit);
    if (weatherData.name) {
      fetchWeather(weatherData.name);
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getDayForecast = () => {
    if (!forecastData) return [];
    const dailyData = {};
    
    forecastData.list.forEach(item => {
      const date = new Date(item.dt * 1000).toDateString();
      if (!dailyData[date]) {
        dailyData[date] = {
          date: item.dt * 1000,
          temp: item.main.temp,
          weather: item.weather[0],
          description: item.weather[0].description
        };
      }
    });
    
    return Object.values(dailyData).slice(0, 5);
  };

  const weatherClass = weatherData.weather ? getBackgroundClass(weatherData.weather[0].main) : 'weather-default';
  const tempUnit = unit === 'metric' ? '°C' : '°F';
  const speedUnit = unit === 'metric' ? 'm/s' : 'mph';

  return (
    <div id='outer' className={weatherClass}> 
      <div id='inner'>
        <div id='innermost'>
          <div className='header-controls'>
            {weatherData.name && (
              <button className='refresh-btn' onClick={handleRefresh} title="Refresh weather data">
                🔄
              </button>
            )}
            <button className='location-btn' onClick={getCurrentLocation} title="Get current location">
              📍
            </button>
            <button className='unit-toggle' onClick={toggleUnit} title="Toggle temperature unit">
              {unit === 'metric' ? '°F' : '°C'}
            </button>
          </div>

          {!weatherData.name && (
            <div className='welcome-message'>
              <h2 className='welcome-title'>🌤️ Weather Forecast</h2>
              <p className='welcome-text'>Search for any city to get current weather and 5-day forecast</p>
            </div>
          )}

          <div id='input'>
            <input 
              type="text" 
              id='input1' 
              placeholder='Search for a city...'
              value={data}
              onChange={(e) => setData(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <button className='search-btn' onClick={handleSearch}>🔍</button>
          </div>

          {loading && (
            <div className='loading'>Loading weather data...</div>
          )}

          {error && !loading && (
            <div className='error-message'>{error}</div>
          )}

          {weatherData && weatherData.name && !loading && !error && (
            <>
              <div className='location-box'>
                <div className='location'>
                  {weatherData.name}{weatherData.sys && weatherData.sys.country ? `, ${weatherData.sys.country}` : ''}
                </div>
                <div className='date-time'>
                  {formatDate(currentTime)} • {formatTime(currentTime)}
                </div>
                {lastUpdated && (
                  <div className='last-updated'>
                    Last updated: {formatTime(lastUpdated)}
                  </div>
                )}
              </div>

              <div className='main-weather'>
                {weatherData.weather && weatherData.weather[0] && (
                  <>
                    <div className='weather-icon'>
                      {getWeatherIcon(weatherData.weather[0].main)}
                    </div>
                    <div className='temperature'>
                      {weatherData.main && Math.round(weatherData.main.temp)}{tempUnit}
                    </div>
                    <div className='weather-main'>
                      {weatherData.weather[0].main}
                    </div>
                    <div className='weather-description'>
                      {weatherData.weather[0].description ? 
                        weatherData.weather[0].description.charAt(0).toUpperCase() + 
                        weatherData.weather[0].description.slice(1) : ''}
                    </div>
                    {weatherData.main && (
                      <div className='feels-like'>
                        Feels like {Math.round(weatherData.main.feels_like)}{tempUnit}
                      </div>
                    )}
                  </>
                )}
              </div>

              {weatherData.main && weatherData.wind && (
                <div className='weather-details'>
                  <div className='detail-item'>
                    <span className='detail-label'>💧 Humidity</span>
                    <span className='detail-value'>{weatherData.main.humidity}%</span>
                  </div>
                  <div className='detail-item'>
                    <span className='detail-label'>💨 Wind</span>
                    <span className='detail-value'>{weatherData.wind.speed} {speedUnit}</span>
                  </div>
                  <div className='detail-item'>
                    <span className='detail-label'>📊 Pressure</span>
                    <span className='detail-value'>{weatherData.main.pressure} hPa</span>
                  </div>
                  <div className='detail-item'>
                    <span className='detail-label'>👁️ Visibility</span>
                    <span className='detail-value'>
                      {weatherData.visibility ? (weatherData.visibility / 1000).toFixed(1) + ' km' : 'N/A'}
                    </span>
                  </div>
                  <div className='detail-item'>
                    <span className='detail-label'>🌡️ Min/Max</span>
                    <span className='detail-value'>
                      {Math.round(weatherData.main.temp_min)}{tempUnit} / {Math.round(weatherData.main.temp_max)}{tempUnit}
                    </span>
                  </div>
                </div>
              )}

              {forecastData && (
                <div className='forecast-section'>
                  <h3 className='forecast-title'>5-Day Forecast</h3>
                  <div className='forecast-list'>
                    {getDayForecast().map((day, index) => (
                      <div key={index} className='forecast-item'>
                        <div className='forecast-date'>{formatDate(day.date)}</div>
                        <div className='forecast-icon'>{getWeatherIcon(day.weather.main)}</div>
                        <div className='forecast-temp'>{Math.round(day.temp)}{tempUnit}</div>
                        <div className='forecast-desc'>{day.description}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default WeatherSearch