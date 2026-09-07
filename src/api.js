// CRA loads .env.development for localhost and .env.production for deployed builds.
const configuredBaseUrl = process.env.REACT_APP_BACKEND_URL;

export const API_BASE_URL = (configuredBaseUrl || 'http://localhost:5000').replace(/\/$/, '');
