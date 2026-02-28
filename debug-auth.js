// Debug script to check authentication status
// Run this in browser console when the app is loaded

function debugAuth() {
    console.log('=== Authentication Debug ===');
    
    // Check tokens
    const token = sessionStorage.getItem('auth-token');
    const refreshToken = sessionStorage.getItem('refresh-token');
    const user = sessionStorage.getItem('auth-user');
    
    console.log('Token exists:', !!token);
    console.log('Refresh token exists:', !!refreshToken);
    console.log('User data exists:', !!user);
    
    if (token) {
        try {
            // Decode JWT payload
            const payload = JSON.parse(atob(token.split('.')[1]));
            console.log('Token payload:', payload);
            console.log('Token expires:', new Date(payload.exp * 1000));
            console.log('Token expired:', Date.now() > payload.exp * 1000);
        } catch (e) {
            console.error('Error decoding token:', e);
        }
    }
    
    if (user) {
        try {
            const userData = JSON.parse(user);
            console.log('User data:', userData);
            console.log('User roles:', userData.roles);
        } catch (e) {
            console.error('Error parsing user data:', e);
        }
    }
    
    // Test API call
    if (token) {
        fetch('http://localhost:8080/api/events/52/banner-image', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => {
            console.log('API Response Status:', response.status);
            console.log('API Response Headers:', [...response.headers.entries()]);
            return response.text();
        })
        .then(body => {
            console.log('API Response Body:', body);
        })
        .catch(error => {
            console.error('API Error:', error);
        });
    }
}

debugAuth();
