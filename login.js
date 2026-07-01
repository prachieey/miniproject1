/**
 * CryptoVerse - Login Page Controller
 * Handles authentication by fetching users.json, performing validation,
 * managing session localStorage state, toggling themes, and controlling loading feedback.
 */

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const errorMsg = document.getElementById('error-msg');
  const loginBtn = document.getElementById('login-btn');
  const btnText = loginBtn.querySelector('.btn-text');
  const spinner = loginBtn.querySelector('.spinner-btn');
  const themeToggle = document.getElementById('theme-toggle');

  // 1. Theme Configuration & Persistence
  const initializeTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
  };

  initializeTheme();

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', newTheme);
      localStorage.setItem('theme', newTheme);
    });
  }

  // 2. Authentication Logic
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Reset UI error feedback
    hideError();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    // Front-end sanity check
    if (!username || !password) {
      showError('Please fill in all fields.');
      return;
    }

    // Toggle loading states
    setLoading(true);

    try {
      // Fetch users from local database
      const response = await fetch('users.json');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const users = await response.json();

      // Validate matching credentials
      const matchedUser = users.find(
        (user) => user.username.toLowerCase() === username.toLowerCase() && user.password === password
      );

      if (matchedUser) {
        // Save authenticated user's details and redirect
        localStorage.setItem('currentUser', matchedUser.username);
        window.location.href = 'dashboard.html';
      } else {
        showError('Invalid Username or Password');
        setLoading(false);
      }
    } catch (error) {
      console.error('Authentication error:', error);
      showError('Could not connect to authentication database. Please check your network.');
      setLoading(false);
    }
  });

  // Helper: Display error feedback
  function showError(message) {
    if (errorMsg) {
      errorMsg.textContent = message;
      errorMsg.hidden = false;
      // Triggers focus for accessibility
      errorMsg.focus();
    }
  }

  // Helper: Hide error feedback
  function hideError() {
    if (errorMsg) {
      errorMsg.textContent = '';
      errorMsg.hidden = true;
    }
  }

  // Helper: Manage buttons/fields during async operation
  function setLoading(isLoading) {
    if (isLoading) {
      loginBtn.disabled = true;
      usernameInput.disabled = true;
      passwordInput.disabled = true;
      if (btnText) btnText.hidden = true;
      if (spinner) spinner.hidden = false;
    } else {
      loginBtn.disabled = false;
      usernameInput.disabled = false;
      passwordInput.disabled = false;
      if (btnText) btnText.hidden = false;
      if (spinner) spinner.hidden = true;
    }
  }
});
