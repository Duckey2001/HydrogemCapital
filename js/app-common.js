/**
 * Hydrogem Capitals — shared app utilities
 */
(function () {
  'use strict';

  window.openNav = function () {
    var panel = document.getElementById('mySidepanel');
    if (panel) panel.style.width = '280px';
  };

  window.closeNav = function () {
    var panel = document.getElementById('mySidepanel');
    if (panel) panel.style.width = '0';
  };

  window.handleLogoutClick = function (event) {
    if (event) event.preventDefault();
    fetch('/api/logout', { method: 'POST', credentials: 'include' })
      .catch(function () {})
      .finally(function () {
        localStorage.removeItem('currentUser');
        window.location.href = 'login.html';
      });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var loader = document.querySelector('.loader_bg');
    if (loader) {
      setTimeout(function () {
        loader.style.display = 'none';
      }, 600);
    }

    var path = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.sidepanel a, .sidebar-menu a').forEach(function (link) {
      var href = link.getAttribute('href');
      if (href && (href === path || href.endsWith('/' + path))) {
        link.classList.add('active');
      }
    });
  });
})();
